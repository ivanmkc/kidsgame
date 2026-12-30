// Verify the actual exported media over HTTP. Run from the repository root.
// Pass the web export folder, compiled curriculum folder and an output JSON path.
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright-core");
const [root, compiled, dest] = process.argv.slice(2);
if (!root || !compiled || !dest || !process.env.KGB_BASE)
  throw Error("See docs/personas.md for setup");
const { WORDS, RHYME_WORDS } = require(
  path.resolve(compiled, "curriculum/words.js"),
);
const { voiceClip } = require(path.resolve(compiled, "voiceLookup.js"));
const levels = require("../src/curriculum/wordLevels.json");
const all = new Map([...WORDS, ...RHYME_WORDS].map((w) => [w.icon, w]));
const icons = new Set(Object.values(levels).flat());
const inventory = [...icons].map((icon) => {
  const word = all.get(icon);
  const label = word.en;
  const audio = voiceClip(label, "en");
  if (!audio) throw Error("No English voice for " + label);
  for (const folder of ["spotit", "rhyme", "listenchoose"]) {
    const dir = "assets/assets/game/" + folder;
    const name = fs
      .readdirSync(path.join(root, dir))
      .find((n) => n.startsWith(icon + ".") && n.endsWith(".png"));
    if (name)
      return {
        icon,
        label,
        picture: dir + "/" + name,
        audio: "voice/" + audio,
      };
  }
  throw Error("No exported image for " + icon);
});
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  });
  try {
    const p = await browser.newPage();
    // A same-origin static response avoids launching another game or priming the audio output.
    await p.goto(new URL("metadata.json", process.env.KGB_BASE).href, {
      timeout: 60000,
    });
    const result = await p.evaluate(
      async ({ base, inventory }) => {
        const decoded = [];
        const context = new OfflineAudioContext(1, 1, 24000);
        for (const item of inventory) {
          const picture = new Image();
          picture.src = new URL(item.picture, base).href;
          await picture.decode();
          const c = document.createElement("canvas");
          c.width = c.height = 64;
          const ctx = c.getContext("2d");
          ctx.drawImage(picture, 0, 0, 64, 64);
          const data = ctx.getImageData(0, 0, 64, 64).data;
          let ink = 0;
          for (let i = 0; i < data.length; i += 4)
            if (
              data[i + 3] > 100 &&
              Math.min(data[i], data[i + 1], data[i + 2]) < 210
            )
              ink++;
          const response = await fetch(new URL(item.audio, base));
          if (!response.ok) throw Error(item.icon + " " + response.status);
          const buffer = await context.decodeAudioData(
            await response.arrayBuffer(),
          );
          const pcm = buffer.getChannelData(0);
          let peak = 0;
          for (const v of pcm) peak = Math.max(peak, Math.abs(v));
          decoded.push({
            ...item,
            width: picture.naturalWidth,
            height: picture.naturalHeight,
            ink,
            seconds: buffer.duration,
            peak,
          });
        }
        return decoded;
      },
      { base: process.env.KGB_BASE, inventory },
    );
    fs.writeFileSync(dest, JSON.stringify(result, null, 2));
    const failed = result.filter(
      (x) => x.ink < 50 || x.seconds < 0.1 || x.peak < 0.01,
    );
    console.log(
      result.length,
      "decoded pairs",
      failed.length,
      "empty or silent",
      failed.map((x) => x.icon),
    );
    if (failed.length) process.exitCode = 1;
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
