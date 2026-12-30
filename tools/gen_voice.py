"""Pre-generate all narration with Gemini 3.1 Flash TTS (Speech Arena #2).

Collects every line the app speaks (story texts, choice labels, scare
reveals, rule/odd-one instructions, recall variants, UI prompts), renders
each once to public/voice/<sha1>.mp3, and writes src/assets/voice.ts
mapping exact text -> filename. say() plays the file when mapped and only
falls back to Web Speech for unmapped strings.

Usage: python3 tools/gen_voice.py   (skips existing clips)
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))


ROOT = Path(__file__).parent.parent
VOICE_DIR = ROOT / "public" / "voice"
MANIFEST = ROOT / "src" / "assets" / "manifest.json"
VOICE_TS = ROOT / "src" / "assets" / "voice.ts"

_client = None


def client() -> genai.Client:
    from google import genai
    global _client
    if _client is None:
        _client = genai.Client(vertexai=True, project="adk-coding-agents", location="us-central1")
    return _client


EMOJI = re.compile(r"[\U0001F000-\U0001FAFF☀-➿⬀-⯿\uFE0E\uFE0F]")


def spoken_form(text: str) -> str:
    return EMOJI.sub("", text).strip()


# per-source delivery styles (Gemini 3.1 TTS audio tags)
STYLES = {
    "whisper_text": "[hushed, suspenseful, slow] ",
    "whisper_reveal": "[gentle, warm, relieved] ",
    "scareschool_text": "[playful, energetic] ",
    "scareschool_reveal": "[giggling, delighted] ",
    "gentle": "[warm, cozy storytelling] ",
    "choice": "[bright, inviting] ",
    "instruction": "[cheerful, encouraging] ",
}

# Per-story narration direction: ONE consistent narrator voice per book and
# named-character quote directions, applied identically to every line of
# that book — narrator and character voicing can't drift between pages.
# (Single prebuilt voice "Leda" everywhere; these tags shape delivery.)
STORY_STYLES = {
    "whisper": STYLES["whisper_text"],
    "scareschool": STYLES["scareschool_text"],
    "luna": "[warm, cozy bedtime storytelling, light wonder] ",
    "doors": "[warm, cozy bedtime storytelling, light wonder] ",
    "pip": "[bouncy, adventurous storytelling] ",
    "trail": "[bouncy, adventurous storytelling] ",
    "night": ("[warm cozy nighttime detective storytelling; voice quoted characters "
              "distinctly and the SAME way every time: the fox spirit sly and velvety, "
              "the mouse chef tiny and quick, the crow raspy and cheerful] "),
    "deep": ("[gentle wonder-filled underwater storytelling; voice quoted characters "
             "distinctly and the SAME way every time: the sea turtle slow and kindly, "
             "the hermit crab gruff then delighted, the coral king deep and royal, "
             "the whale-ghost soft and airy] "),
    "sky": ("[bright breezy balloon-race storytelling; voice quoted characters "
            "distinctly and the SAME way every time: the cloud sheep dreamy and fluffy, "
            "Auntie Toast warm and hearty, snowmen chirpy in chorus] "),
}


def category_lines() -> dict[str, list[str]]:
    """Read the localized Rule Time and Odd One Out prompts from their UI tables."""
    out = {}
    for lang in ("en", "ja", "cmn", "yue"):
        path = "i18n.ts" if lang == "en" else f"i18n/{lang}.ts"
        src = (ROOT / "src" / path).read_text()
        out[lang] = re.findall(r"'(?:oddone\.not|rules\.tap)\.\w+':\s*'([^']+)'", src)
        if len(out[lang]) != 8:
            raise ValueError(f"Expected eight category prompts in {path}")
    return out


READING_STYLE = (
    "Warm English phonics teacher. Speak the requested sound, not the letter name. "
    "Sustain continuants, avoid an added vowel on stop consonants, "
    "and read whole words naturally without spelling them. "
)


def reading_lines() -> list[str]:
    return json.loads((ROOT / "tools/reading_speech_lines.json").read_text())


def duration_ok(text: str, path: Path) -> bool:
    """Reject empty, broken or sung takes before accepting a new clip."""
    try:
        seconds = float(subprocess.check_output([
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "csv=p=0", str(path),
        ]))
    except (subprocess.CalledProcessError, ValueError):
        return False
    implied = len(text) * (0.1163 if text.isascii() else 0.2916)
    return 0.15 < seconds <= max(3 * implied, implied + 8)


def collect_lines() -> list[tuple[str, str]]:
    lines: dict[str, str] = {}
    m = json.loads(MANIFEST.read_text())
    for st in m.get("stories", []):
        spooky = st["id"] == "whisper"
        tstyle = STORY_STYLES.get(st["id"], STYLES["gentle"])
        rstyle = STYLES["whisper_reveal"] if spooky else STYLES["scareschool_reveal"]
        for n in st["nodes"].values():
            lines.setdefault(n["text"], tstyle)
            for c in n.get("choices", []):
                lines.setdefault(c["label"], STYLES["choice"])
            if "scare" in n:
                lines.setdefault(n["scare"]["reveal"], rstyle)
            for f in n.get("fx", []):
                if f.get("line"):
                    lines.setdefault(f["line"], rstyle)
    for room in m.get("escape", []):
        lines.setdefault(room["intro"], STYLES["gentle"])
        lines.setdefault(room["winText"], STYLES["instruction"])
        for i in room.get("items", []):
            lines.setdefault(i["label"], STYLES["choice"])
        for h in room.get("hotspots", []):
            for k in ("sayFound", "saySearch", "sayLocked"):
                if h.get(k):
                    lines.setdefault(h[k], STYLES["gentle"])
    for t in category_lines()["en"]:
        lines.setdefault(t, STYLES["instruction"])
    lines.setdefault("Which one does not belong?", STYLES["instruction"])
    for n in range(1, 11):
        lines.setdefault(f"Memory check! Do rule number {n} again. Do you remember it?", STYLES["instruction"])
    lines.setdefault("What should happen next?", STYLES["choice"])
    lines.setdefault("Tap where you want to go!", STYLES["choice"])
    lines.setdefault("Rule Time! Do what the rule says as fast as you can.", STYLES["instruction"])
    lines.setdefault('Where do you want to play?', STYLES["instruction"])
    lines.setdefault('Where do you want to search?', STYLES["instruction"])
    lines.setdefault('Which picture do you want to solve?', STYLES["instruction"])
    lines.setdefault("Where's the party?", STYLES["instruction"])
    lines.setdefault('Which story shall we read?', STYLES["instruction"])
    lines.setdefault('Find all the sneaky changes!', STYLES["instruction"])
    lines.setdefault('Find all the hidden things!', STYLES["instruction"])
    lines.setdefault('Tap one piece, then tap another to swap them!', STYLES["instruction"])
    lines.setdefault('Tap the picture that is on BOTH cards!', STYLES["instruction"])
    lines.setdefault('Flip the cards and find the pairs!', STYLES["instruction"])
    lines.setdefault('Whose shadow is that? Match it!', STYLES["instruction"])
    lines.setdefault('Eagle eyes! You found every difference!', STYLES["instruction"])
    lines.setdefault('Super detective! You found everything!', STYLES["instruction"])
    lines.setdefault('Puzzle master! Amazing!', STYLES["instruction"])
    lines.setdefault('Sharp eyes! You spotted them all!', STYLES["instruction"])
    lines.setdefault('Amazing memory! You matched them all!', STYLES["instruction"])
    lines.setdefault('Shadow wizard! You matched them all!', STYLES["instruction"])
    sl = ROOT / "tools" / "speech_candidates.json"
    if sl.exists():
        for t in json.loads(sl.read_text()):
            if spoken_form(t).isascii() and spoken_form(t):
                lines.setdefault(t, STYLES["instruction"])
    lines.setdefault("or maybe...", STYLES["choice"])
    lines.setdefault("How many players?", STYLES["instruction"])
    lines.setdefault("Two player mode is on!", STYLES["instruction"])
    for prompt in reading_lines():
        lines[prompt] = READING_STYLE
    return sorted(lines.items())


def fname_for(text: str) -> str:
    return hashlib.sha1(spoken_form(text).encode()).hexdigest()[:16] + ".mp3"


# some lines are too short for the TTS quality filter — speak a richer
# form under the same map key
TTS_OVERRIDES = {
    "or maybe...": "Or, maybe, hmm, maybe something else!",
    "Hug Great-Grandcat 💜": "Give Great-Grandcat a great big hug!",
    "Be Mo, but louder! 📣": "Be Mo... but louder!",
    "Scare the Principal back 😈": "Scare the Principal right back!",
    "Tap a gentle rhythm": "Tap out a gentle rhythm!",
    "Prop with forked twig": "Prop it up with the forked twig!",
    "Sing the lullaby": "Sing the lullaby.",
    "Sing the lullaby together": "Sing the lullaby together.",
    "Squeeze through arch": "Squeeze through the little arch!",
    "Approach the sage": "Walk up to the sage bush.",
    "Hide behind hay bale": "Hide behind the hay bale!",
    "Spy from hay bale": "Spy from behind the hay bale!",
    "Shout through the megaphone": "Give a big shout through the megaphone!",
    "Play the calliope": "Play a tune on the calliope organ!",
    "Scout from the mesa ledge": "Scout around from the mesa ledge!",
    "Roar at full blast": "Give the biggest, loudest roar you can!",
    "Strobe-pulse reveal": "Do the strobe pulse reveal!",
    "Steady-beam illuminate": "Shine the steady beam to light it up!",
    # single-letter exclamations — TTS needs a word, not a bare letter
    "N!": "The letter N!",
    "O!": "The letter O!",
    "T!": "The letter T!",
    "V!": "The letter V!",
    "X!": "The letter X!",
    # short name/word exclamations — pad with context so TTS doesn't choke
    "Bear!": "It's a bear!",
    "CHAIR!": "A chair!",
    "Jar!": "It's a jar!",
    "Koala!": "A koala!",
    "LUNA!": "It's Luna!",
    "MILO!": "It's Milo!",
    "NOVA!": "It's Nova!",
    "PIP!": "It's Pip!",
    "REX!": "It's Rex!",
    "PEARL!": "It's Pearl!",
    "TALE!": "A tale!",
    # animal sound
    "Hoo hoo hoo!": "Hoo hoo hoo! Hoo hoo hoo!",
    # dressup identity lines — period-ending originals need richer phrasing
    "I am a big friendly dinosaur.": "Rawr! I am a big friendly dinosaur.",
    "I am a brave fox knight.": "I am a brave brave fox knight, yes I am!",
    "I am a fluffy mint monster.": "Grr! I am a fluffy mint monster.",
    "I am a sparkly unicorn.": "Ta-da! I am a sparkly unicorn.",
    "I am a wise little owl.": "Whooo! I am a very wise little owl!",
    # compound instruction — lower-case keywords for cleaner TTS
    "Tap once for TRUE! Tap twice for SILLY!": "Tap one time for true, and tap two times for silly!",
}


def synth(job: tuple[str, str]) -> bool:
    text, style = job
    out = VOICE_DIR / fname_for(text)
    if out.exists():
        return True
    from google.genai import types
    say = spoken_form(TTS_OVERRIDES.get(text, text))
    for attempt in range(3):
        # bare short imperatives ("Slip through the vent") make the TTS
        # return EMPTY audio; a trailing period reliably fixes it — use it
        # on retries so first-attempt keys/prosody stay unchanged.
        attempt_say = say if attempt == 0 or (len(say) > 3 and say[-1:] in '.!?。！？') else say + '.'
        try:
            resp = client().models.generate_content(
                model="gemini-3.1-flash-tts-preview",
                contents=style + attempt_say,
                config=types.GenerateContentConfig(
                    response_modalities=["AUDIO"],
                    speech_config=types.SpeechConfig(voice_config=types.VoiceConfig(
                        prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name="Leda")))),
            )
            data = resp.candidates[0].content.parts[0].inline_data.data
            with tempfile.NamedTemporaryFile(suffix=".raw", delete=False) as f:
                f.write(data)
                raw = f.name
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", "24000",
                            "-ac", "1", "-i", raw, "-codec:a", "libmp3lame", "-q:a", "4",
                            str(out)], check=True)
            Path(raw).unlink()
            if not duration_ok(say, out):
                out.unlink(missing_ok=True)
                continue
            print(f"  voiced: {say[:60]!r}")
            return True
        except Exception as e:  # noqa: BLE001
            print(f"  retry {attempt + 1} {say[:40]!r}: {str(e)[:90]}")
    return False



# ---------------------------------------------------------------------------
# Multi-language lines (ja / cmn / yue) — collected from the game suites via
# tools/speech_candidates.json (dumped from each game's speechLines()). Kana lines
# are Japanese; hanzi lines are synthesized for BOTH Mandarin and Cantonese
# (the suites use lang-tagged lookup, an unused twin clip is harmless).
import re as _re

LANG_STYLE = {
    "ja": "Speak in Japanese, warm, playful and slow for a small child: ",
    "cmn": "Speak in Mandarin Chinese, warm, playful and slow for a small child: ",
    "yue": "Speak in Cantonese (Hong Kong 廣東話), warm, playful and slow for a small child: ",
}
LANG_NAME = {"ja": "Japanese", "cmn": "Mandarin", "yue": "Cantonese"}


STORY_LEADS = {
    "ja": ["つぎは どうなる？", "いきたい ほうを タップ！"],
    "cmn": ["接下来会怎样？", "想去哪就点哪！"],
    "yue": ["跟住會點樣呢？", "想去邊就撳邊！"],
}


def collect_lang_lines() -> list[tuple[str, str]]:
    """[(lang, text)] for every non-ASCII line the suites can speak."""
    f = ROOT / "tools" / "speech_candidates.json"
    if not f.exists():
        return []
    texts = set(json.loads(f.read_text()))
    jobs: set[tuple[str, str]] = set()
    # Story localization: node/choice "t" tables are lang-tagged at the
    # source, so feed each line to exactly its own voice (the script
    # detector below cannot split cmn from yue).
    m = json.loads(MANIFEST.read_text())
    for st in m.get("stories", []):
        for n in st["nodes"].values():
            for lang, txt in (n.get("t") or {}).items():
                if spoken_form(txt):
                    jobs.add((lang, spoken_form(txt)))
            for c in n.get("choices", []):
                for lang, txt in (c.get("t") or {}).items():
                    if spoken_form(txt):
                        jobs.add((lang, spoken_form(txt)))
    for st in m.get("stories", []):
        for n in st["nodes"].values():
            for lang, txt in ((n.get("scare") or {}).get("t") or {}).items():
                if spoken_form(txt):
                    jobs.add((lang, spoken_form(txt)))
    # Escape room translations: room-level intro/winText + hotspot says + item labels
    for room in m.get("escape", []):
        for lang, fields in (room.get("t") or {}).items():
            for txt in fields.values():
                if spoken_form(txt):
                    jobs.add((lang, spoken_form(txt)))
        for lang, txt in (room.get("nameT") or {}).items():
            if spoken_form(txt):
                jobs.add((lang, spoken_form(txt)))
        for h in room.get("hotspots", []):
            for lang, fields in (h.get("t") or {}).items():
                for txt in fields.values():
                    if spoken_form(txt):
                        jobs.add((lang, spoken_form(txt)))
        for item in room.get("items", []):
            for lang, txt in (item.get("t") or {}).items():
                if spoken_form(txt):
                    jobs.add((lang, spoken_form(txt)))
    for lang, leads in STORY_LEADS.items():
        for t in leads:
            jobs.add((lang, t))
    # spoken story-picker prompts (i18n picker.story values)
    for lang, t in [("ja", "どの おはなし よもうか？"), ("cmn", "读哪个故事？"), ("yue", "睇邊個故事？")]:
        jobs.add((lang, t))
    # Odd One Out asks its category question in the active UI language.
    for lang, texts_ in category_lines().items():
        if lang == "en":
            continue
        for t in texts_:
            jobs.add((lang, spoken_form(t)))
    # Use the source locale for tagged prompts, especially shared hanzi.
    required = json.loads((ROOT / "tools/learning_speech.json").read_text())
    for lang, prompts in required.items():
        texts.difference_update(prompts)
        if lang != "en":
            jobs.update((lang, spoken_form(t)) for t in prompts)
    for t in texts:
        t = spoken_form(t)
        if not t or t.isascii():
            continue
        if _re.search(r"[\u3040-\u30ff]", t):
            jobs.add(("ja", t))
        elif _re.search(r"[\u4e00-\u9fff]", t):
            jobs.add(("cmn", t))
            jobs.add(("yue", t))
    return sorted(jobs)


def _lang_check(lang: str, mp3: Path) -> bool:
    """Transcribe-back gate: the clip must come back as the right language.
    Single-syllable lines (isolated number words) carry too little signal
    for dialect ID and the judge rejects valid clips — skip those; the
    style prompt is trusted there (probe-verified)."""
    from google.genai import types
    try:
        audio = mp3.read_bytes()
        resp = client().models.generate_content(
            model="gemini-2.5-flash",
            contents=[types.Part(inline_data=types.Blob(mime_type="audio/mp3", data=audio)),
                      types.Part(text="Name the language/dialect spoken (Japanese vs Mandarin vs Cantonese matters). Answer with just the name.")],
        )
        return LANG_NAME[lang].lower() in (resp.text or "").lower()
    except Exception:  # noqa: BLE001
        return False  # quarantine new takes if the dialect judge is unavailable


def synth_lang(job: tuple[str, str]) -> tuple[str, str] | None:
    from google.genai import types
    lang, text = job
    key = f"{lang}|{text}"
    out = VOICE_DIR / (hashlib.sha1(key.encode()).hexdigest()[:16] + ".mp3")
    if out.exists():
        return (key, out.name)
    for attempt in range(3):
        # same empty-audio workaround as synth(): CJK period on retries
        attempt_text = text if attempt == 0 or (len(text) > 3 and text[-1:] in '.!?。！？') else text + '。'
        try:
            resp = client().models.generate_content(
                model="gemini-3.1-flash-tts-preview",
                contents=LANG_STYLE[lang] + attempt_text,
                config=types.GenerateContentConfig(
                    response_modalities=["AUDIO"],
                    speech_config=types.SpeechConfig(voice_config=types.VoiceConfig(
                        prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name="Leda")))),
            )
            data = resp.candidates[0].content.parts[0].inline_data.data
            with tempfile.NamedTemporaryFile(suffix=".raw", delete=False) as f:
                f.write(data)
                raw = f.name
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", "24000",
                            "-ac", "1", "-i", raw, "-codec:a", "libmp3lame", "-q:a", "4",
                            str(out)], check=True)
            Path(raw).unlink()
            if not duration_ok(text, out) or (len(text) > 2 and not _lang_check(lang, out)):
                print(f"  {lang} clip failed language check, retry {attempt + 1}: {text[:30]!r}")
                out.unlink(missing_ok=True)
                continue
            print(f"  voiced [{lang}]: {text[:40]!r}")
            return (key, out.name)
        except Exception as e:  # noqa: BLE001
            print(f"  retry {attempt + 1} [{lang}] {text[:30]!r}: {str(e)[:90]}")
    print(f"  FAILED [{lang}] {text[:40]!r}")
    return None


def merge_entries(entries: dict[str, str]) -> None:
    """Keep unrelated map entries intact during a partial or incremental run."""
    from verify_story_audio import load_voice_map
    existing = load_voice_map()
    if not existing:
        raise ValueError("No existing voice entries parsed")
    existing.update(entries)
    ordered = sorted(existing, key=lambda key: (key.startswith(("ja|", "cmn|", "yue|")), key))
    body = "".join(f"  {json.dumps(key)}: '{existing[key]}',\n" for key in ordered)
    VOICE_TS.write_text(
        "// GENERATED by tools/gen_voice.py — exact spoken text -> pre-rendered clip.\n"
        "export const VOICE: Record<string, string> = {\n" + body + "};\n")


def music_inventory() -> list[dict]:
    """Collect current translations so an outdated dump cannot hide a gap."""
    from verify_story_audio import load_voice_map
    import os
    with tempfile.TemporaryDirectory() as tmp:
        dump = Path(tmp) / "music.json"
        subprocess.run(["node_modules/.bin/vitest", "run", "src/games/__tests__/speechdump.test.ts"],
                       cwd=ROOT, check=True, env={**os.environ, "KGB_MUSIC_DUMP": "1",
                                                 "KGB_MUSIC_FILE": str(dump)})
        rows = json.loads(dump.read_text())
    index = load_voice_map()
    for row in rows:
        lang, text = row["lang"], spoken_form(row["text"])
        row["text"] = text
        row["lookup"] = text if lang == "en" else f"{lang}|{text}"
        name = index.get(row["lookup"])
        row["clip"] = name if name and (VOICE_DIR / name).is_file() else None
    return rows


def music_prompts(check_only: bool) -> None:
    rows = music_inventory()
    missing = {r["lookup"]: (r["lang"], r["text"]) for r in rows if not r["clip"]}
    locales = {r["lang"] for r in rows}
    print(f"{len(missing)} missing music recordings across {len(locales)} locales", flush=True)
    if not missing:
        return
    if check_only:
        raise SystemExit("\n".join(missing))
    import google.auth
    google.auth.default()
    rendered = {}
    for key, (lang, text) in missing.items():
        if lang == "en":
            name = fname_for(text) if synth((text, STYLES["instruction"])) else None
        else:
            result = synth_lang((lang, text))
            name = result[1] if result else None
        if name and duration_ok(text, VOICE_DIR / name):
            rendered[key] = name
    if rendered.keys() != missing.keys():
        raise SystemExit(f"Unverified music clips: {sorted(missing.keys() - rendered.keys())}")
    merge_entries(rendered)


def main() -> None:
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--music-only", action="store_true", help="Generate missing music prompts")
    mode.add_argument("--check-music", action="store_true", help="Check music index coverage without synthesizing")
    mode.add_argument("--reading-only", action="store_true",
                        help="Render missing English reading prompts without changing other clips")
    args = parser.parse_args()
    VOICE_DIR.mkdir(parents=True, exist_ok=True)
    if args.music_only or args.check_music:
        return music_prompts(args.check_music)
    if args.reading_only:
        prompts = reading_lines()
        rendered = {t: fname_for(t) for t in prompts if synth((t, READING_STYLE))
                    and duration_ok(t, VOICE_DIR / fname_for(t))}
        if len(rendered) != len(prompts):
            raise SystemExit(f"Invalid or missing reading clips: {sorted(set(prompts) - rendered.keys())}")
        merge_entries(rendered)
        print(f"Verified {len(rendered)} reading clips")
        return
    lines = collect_lines()
    print(f"{len(lines)} lines to voice")
    with ThreadPoolExecutor(4) as ex:
        results = list(ex.map(synth, lines))
    ok = [t for (t, _), r in zip(lines, results) if r]
    lang_jobs = collect_lang_lines()
    print(f"{len(lang_jobs)} language-tagged lines to voice")
    with ThreadPoolExecutor(3) as ex:
        lang_ok = [r for r in ex.map(synth_lang, lang_jobs) if r]
    merge_entries({**{spoken_form(t): fname_for(t) for t in ok}, **dict(lang_ok)})
    print(f"voiced {len(ok)}/{len(lines)} en + {len(lang_ok)}/{len(lang_jobs)} lang; wrote src/assets/voice.ts")


if __name__ == "__main__":
    main()
