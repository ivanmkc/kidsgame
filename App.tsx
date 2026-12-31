import { BookMotion } from "./src/components/BookMotion";
import { Learning, useBook } from './src/curriculum/learning';
import { CURRICULUM_PATH } from './src/curriculum/path';
import { Baloo2_600SemiBold, Baloo2_800ExtraBold } from '@expo-google-fonts/baloo-2';
import { Nunito_600SemiBold, Nunito_700Bold } from '@expo-google-fonts/nunito';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { Mark, Scenery, Masthead, ShelfTabs, type Shelf, s as book } from './src/components/Storybook';
import { Guide } from './src/components/Example';
import { track } from './src/analytics';
import { Lang, LANGS, loadLang, nextLang, saveLang } from './src/lang';
import { t } from './src/i18n';
import { PhonicsDoorsGame } from './src/games/phonicsdoors/PhonicsDoorsGame';
import { MissingLetterGame } from './src/games/missingletter/MissingLetterGame';
import { ReadingLengthPicker } from './src/games/reading/ReadingLengthPicker';
import { loadReadingLetterCount, saveReadingLetterCount } from './src/games/reading/settings';
import type { LetterCount } from './src/games/reading/types';
import { LettersGame } from './src/games/letters/LettersGame';
import { NumbersGame } from './src/games/numbers/NumbersGame';
import { SoundsGame } from './src/games/sounds/SoundsGame';
import { RhymeGame } from './src/games/rhymegame/RhymeGame';
import { CountGame } from './src/games/count/CountGame';
import { CompareGame } from './src/games/compare/CompareGame';
import { BalanceGame } from './src/games/balance/BalanceGame';
import { SumsGame } from './src/games/sums/SumsGame';
import { SpellGame } from './src/games/spell/SpellGame';
import { ListenChooseGame } from './src/games/listenchoose/ListenChooseGame';
import { FeedbackChip } from './src/components/Feedback';
import { MenuCard } from "./src/components/MenuCard";
import { LangContext } from './src/components/GameShell';
import { DiffGame } from './src/games/diff/DiffGame';
import { HiddenGame } from './src/games/hidden/HiddenGame';
import { MemoryGame } from './src/games/memory/MemoryGame';
import { OddOneGame } from './src/games/oddone/OddOneGame';
import { ShadowGame } from './src/games/shadow/ShadowGame';
import { PuzzleGame } from './src/games/puzzle/PuzzleGame';
import { StickerGame } from './src/games/sticker/StickerGame';
import { StoryGame } from './src/games/story/StoryGame';
import { MusicBoxGame } from './src/games/musicbox/MusicBoxGame';
import { BingoGame } from './src/games/bingo/BingoGame';
import { CarModeGame } from './src/games/carmode/CarModeGame';
import { EscapeGame } from './src/games/escape/EscapeGame';
import { HighLowGame } from './src/games/highlow/HighLowGame';
import { BellsGame } from './src/games/bells/BellsGame';
import { EchoBeatGame } from './src/games/echobeat/EchoBeatGame';
import { SteadyBeatGame } from './src/games/steadybeat/SteadyBeatGame';
import { FastSlowGame } from './src/games/fastslow/FastSlowGame';
import { SameDiffGame } from './src/games/samediff/SameDiffGame';
import { RulesGame } from './src/games/rules/RulesGame';
import { SpotItGame } from './src/games/spotit/SpotItGame';
import { ConceptMatchGame } from './src/games/conceptmatch/ConceptMatchGame';
import { KGB_BUILD } from './src/assets/build';
import { DifficultyFilter, loadFilter, nextFilter, saveFilter } from './src/difficulty';
import { useTwoPlayer } from './src/multiplayer';
import { isMuted, say, setMuted, sfx, setSpeechLang, stopNarration } from './src/sound';
import { routeParts, useRoute } from './src/nav';
import { colors, fonts, shadows } from './src/theme';
import { useLockdown, effectiveLang, visibleCards } from './src/lockdown';
import { AdultGate } from './src/components/AdultGate';
import { LockdownSettings } from './src/components/LockdownSettings';
import {
  ESCAPE_SHIPPED,
  type CardDef,
  READING_ENABLED,
  GAME_CARDS,
  MUSIC_CARDS,
  NUMBER_CARDS,
  WORD_CARDS,
} from './src/menuCards';

// Stale-cache self-heal: hashed JS is cached as immutable, so an old
// cached index.html pins an outdated bundle forever (invisible-diff bug
// class). Compare the baked build id against version.json (no-store) and
// reload once when they diverge.
if (typeof document !== 'undefined' && typeof fetch !== 'undefined') {
  const baked = KGB_BUILD;
  fetch('version.json', { cache: 'no-store' })
    .then((r) => r.json())
    .then((v) => {
      if (baked && v.build && v.build !== baked && !sessionStorage.getItem('kgb.reloaded')) {
        sessionStorage.setItem('kgb.reloaded', '1');
        location.reload();
      } else if (v.build === baked) {
        sessionStorage.removeItem('kgb.reloaded');
      }
    })
    .catch(() => { /* offline: fine */ });
}

// Asset cache: hashed bundles + scene art + voice clips are immutable, so
// a service worker caches them for instant returns (gh-pages only sends
// max-age=600). index.html/version.json bypass it — self-heal stays live.
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => { /* http dev: fine */ });
  });
}

// Kids drag fingers across the screen constantly — kill text/image
// selection and the long-press callout globally (web only).
if (typeof document !== 'undefined' && !document.getElementById('kgb-noselect')) {
  const st = document.createElement('style');
  st.id = 'kgb-noselect';
  st.textContent = `
    *, *::before, *::after { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
    img { -webkit-user-drag: none; pointer-events: inherit; }
  `;
  document.head.appendChild(st);
}

export default function App() {
  useFonts({
    Baloo2_600SemiBold,
    Baloo2_800ExtraBold,
    Nunito_600SemiBold,
    Nunito_700Bold,
  });
  const [shelf, setShelf] = useState<Shelf>('all');
  const [shortListening, setShortListening] = useState(false);
  const [readingCount, setReadingCount] = useState(loadReadingLetterCount);
  const [filter, setFilter] = useState<DifficultyFilter>(() => loadFilter());
  const [lang, setLang] = useState<Lang>(() => loadLang());
  useEffect(() => { setSpeechLang(lang); }, [lang]);
  const lockdown = useLockdown();
  useEffect(() => {
    const eff = effectiveLang(lang, lockdown.state.hiddenLangs);
    if (eff !== lang) { setLang(eff); saveLang(eff); setSpeechLang(eff); }
  }, [lockdown.state.hiddenLangs, lang]);
  const cycleLangLocked = () => {
    let l = nextLang(lang);
    let tries = LANGS.length;
    while (lockdown.state.hiddenLangs.includes(l) && tries-- > 0) l = nextLang(l);
    setLang(l); saveLang(l); setSpeechLang(l); sfx.tap(); track('lang', { mode: l });
  };
  const [twoPlayer, setTwoPlayer] = useTwoPlayer();
  const [route, navigate] = useRoute();
  // nav.navigate/popstate cancel the previous screen's narration synchronously
  // (before React commits) — see src/nav.ts. Doing it here in an after-mount
  // effect races the child's mount-effect say() and silences round 1.
  useEffect(() => { track('view'); }, [route]);
  const parts = routeParts(route);
  const KNOWN = [...(READING_ENABLED ? ['phonicsdoors', 'missingletter'] : []), 'menu', 'spotit', 'diff', 'hidden', 'memory', 'shadow', 'oddone', 'rules', 'puzzle', 'sticker', 'story', 'letters', 'numbers', 'sounds', 'rhyme', 'spell', 'listenchoose', 'count', 'compare', 'balance', 'sums', 'bingo', 'musicbox', 'escape', 'carmode', 'highlow', 'bells', 'echobeat', 'steadybeat', 'fastslow', 'samediff', 'cm-numdots', 'cm-numhan', 'cm-shapes', 'cm-animals', 'cm-picword', 'cm-picspeak', 'cm-colors', 'cm-letters', 'cm-mixed'];
  // A stale/mistyped hash must never strand a kid on a blank page — nor
  // must a link to a game this deploy holds back.
  const knownScreen = KNOWN.includes(parts.screen) && (parts.screen !== 'escape' || ESCAPE_SHIPPED) ? parts.screen : 'menu';
  const screen = (knownScreen !== 'menu' && lockdown.isGameHidden(knownScreen)) ? 'menu' : knownScreen;
  const { learning, key, player, ready, switchPlayer } = useBook(route, screen, lang, filter);
  const difficulty = learning.level;
  const [suggestion, setSuggestion] = useState<string>();
  if (!ready) return null;
  const param = parts.param;
  const goHome = () => {
    const next = screen === 'story' ? 'listenchoose'
      : screen === 'musicbox' || screen === 'sticker' || screen === 'carmode'
        ? CURRICULUM_PATH[screen] : undefined;
    setSuggestion(next);
    navigate('menu');
  };
  const pickFilter = (f: DifficultyFilter) => { setFilter(f); saveFilter(f); sfx.tap(); };

  // fontsLoaded intentionally does NOT gate rendering: on slow networks the
  // gate meant a blank screen for many seconds; a brief system-font flash is
  // the better trade for a kids app.
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <BookMotion/>
      <LangContext.Provider value={{ lang, onCycle: cycleLangLocked, game: screen }}>
      <Learning.Provider key={screen === 'menu' ? 'menu' : key} value={learning}>
      {screen === 'phonicsdoors' && <PhonicsDoorsGame key={`doors-${readingCount}`} onHome={goHome} lang={lang} letterCount={readingCount} />}
      {screen === 'missingletter' && <MissingLetterGame key={`missing-${readingCount}`} onHome={goHome} lang={lang} letterCount={readingCount} />}
      {screen === 'letters' && <LettersGame onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'numbers' && <NumbersGame onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'sounds' && <SoundsGame onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'rhyme' && <RhymeGame onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'spell' && <SpellGame onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'listenchoose' && <ListenChooseGame onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'count' && <CountGame onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'compare' && <CompareGame onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'balance' && <BalanceGame onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'sums' && <SumsGame onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'menu' && (
        <Menu shelf={shelf} setShelf={setShelf} shortListening={shortListening} setShortListening={setShortListening} readingCount={readingCount} onReadingCount={n => { setReadingCount(n); saveReadingLetterCount(n); }}
          suggestion={suggestion} player={player} switchPlayer={() => { setSuggestion(undefined); setShortListening(false); switchPlayer(); }} filter={filter} onPickFilter={pickFilter} onNavigate={navigate} twoPlayer={twoPlayer} onToggleTwoPlayer={setTwoPlayer} lang={lang} onCycleLang={cycleLangLocked} lockdown={lockdown} />
      )}
      {screen === 'spotit' && <SpotItGame onHome={goHome} difficulty={difficulty} twoPlayerEnabled={twoPlayer} lang={lang} />}
      {screen === 'diff' && (
        <DiffGame
          onHome={goHome}
          difficulty={difficulty}
          filter={filter}
          onFilter={pickFilter}
          sceneId={param}
          onPickScene={(id) => navigate(`diff/${id}`)}
          onBackToPicker={() => navigate('diff')}
          lang={lang}
        />
      )}
      {screen === 'hidden' && (
        <HiddenGame
          onHome={goHome}
          difficulty={difficulty}
          filter={filter}
          onFilter={pickFilter}
          twoPlayerEnabled={twoPlayer}
          sceneId={param}
          onPickScene={(id) => navigate(`hidden/${id}`)}
          onBackToPicker={() => navigate('hidden')}
          lang={lang}
        />
      )}
      {screen === 'sticker' && (
        <StickerGame
          onHome={goHome}
          sceneId={param}
          onPickScene={(id) => navigate(`sticker/${id}`)}
          onBackToPicker={() => navigate('sticker')}
          lang={lang}
        />
      )}
      {screen === 'story' && (
        <StoryGame
          onHome={goHome}
          sceneId={param}
          onPickScene={(id) => navigate(`story/${id}`)}
          onBackToPicker={() => navigate('story')}
          lang={lang}
        />
      )}
      {screen === 'musicbox' && (
        <MusicBoxGame
          onHome={goHome}
          difficulty={difficulty}
          sceneId={param}
          onPickScene={(id) => navigate(`musicbox/${id}`)}
          onBackToPicker={() => navigate('musicbox')}
          lang={lang}
        />
      )}
      {screen === 'escape' && (
        <EscapeGame
          onHome={goHome}
          difficulty={difficulty}
          filter={filter}
          onFilter={pickFilter}
          sceneId={param}
          onPickScene={(id) => navigate(`escape/${id}`)}
          onBackToPicker={() => navigate('escape')}
          lang={lang}
        />
      )}
      {screen === 'carmode' && <CarModeGame onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'bingo' && <BingoGame onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'memory' && <MemoryGame onHome={goHome} difficulty={difficulty} twoPlayerEnabled={twoPlayer} lang={lang} />}
      {screen === 'shadow' && <ShadowGame onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'oddone' && <OddOneGame onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'rules' && <RulesGame onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'highlow' && <HighLowGame shortSession={shortListening} onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'bells' && <BellsGame onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'echobeat' && <EchoBeatGame onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'steadybeat' && <SteadyBeatGame onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'fastslow' && <FastSlowGame shortSession={shortListening} onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'samediff' && <SameDiffGame shortSession={shortListening} onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'puzzle' && (
        <PuzzleGame
          onHome={goHome}
          difficulty={difficulty}
          filter={filter}
          onFilter={pickFilter}
          sceneId={param}
          onPickScene={(id) => navigate(`puzzle/${id}`)}
          onBackToPicker={() => navigate('puzzle')}
          lang={lang}
        />
      )}
      {screen === 'cm-numdots' && <ConceptMatchGame deck="numerals-dots" onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'cm-numhan' && <ConceptMatchGame deck="numerals-han" onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'cm-shapes' && <ConceptMatchGame deck="shapes-objects" onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'cm-animals' && <ConceptMatchGame deck="animals-sounds" onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'cm-picword' && <ConceptMatchGame deck="picture-word" onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'cm-picspeak' && <ConceptMatchGame deck="picture-spoken" onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'cm-colors' && <ConceptMatchGame deck="color-word" onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'cm-letters' && <ConceptMatchGame deck="letters" onHome={goHome} difficulty={difficulty} lang={lang} />}
      {screen === 'cm-mixed' && <ConceptMatchGame deck="mixed" onHome={goHome} difficulty={difficulty} lang={lang} />}
      </Learning.Provider>
      </LangContext.Provider>
    </SafeAreaView>
  );
}

function Menu({
  shelf,
  setShelf,
  shortListening,
  setShortListening,
  readingCount,
  onReadingCount,
  suggestion,
  player,
  switchPlayer,
  filter,
  onPickFilter,
  onNavigate,
  twoPlayer,
  onToggleTwoPlayer,
  lang,
  onCycleLang,
  lockdown,
}: {
  lang: Lang;
  shelf: Shelf;
  setShelf: (name: Shelf) => void;
  shortListening: boolean;
  setShortListening: (short: boolean) => void;
  readingCount: LetterCount;
  onReadingCount: (n: LetterCount) => void;
  suggestion?: string;
  player: number;
  switchPlayer: () => void;
  onCycleLang: () => void;
  filter: DifficultyFilter;
  onPickFilter: (f: DifficultyFilter) => void;
  onNavigate: (r: string) => void;
  twoPlayer: boolean;
  onToggleTwoPlayer: (on: boolean) => void;
  lockdown: ReturnType<typeof useLockdown>;
}) {
  const [muted, setMutedState] = React.useState(isMuted());
  const [showGate, setShowGate] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const deckOrder = [
    'memory',
    'cm-shapes',
    'cm-animals',
    'cm-picspeak',
    'cm-colors',
    'cm-letters',
    'cm-picword',
    'cm-numdots',
    'cm-numhan',
    'cm-mixed',
  ];
  const regular = (g: CardDef) => !deckOrder.includes(g.route);
  const games = visibleCards(GAME_CARDS, lockdown.state.hiddenGames);
  const words = visibleCards(WORD_CARDS, lockdown.state.hiddenGames);
  const numbers = visibleCards(NUMBER_CARDS, lockdown.state.hiddenGames);
  const visGames = games.filter(regular);
  const visWords = words.filter(regular);
  const numberOrder = ['count', 'numbers', 'compare', 'sums', 'balance'];
  const visNumbers = numbers
    .filter(regular)
    .sort((a, b) => numberOrder.indexOf(a.route) - numberOrder.indexOf(b.route));
  const matching = [...games, ...words, ...numbers]
    .filter((g) => !regular(g))
    .sort((a, b) => deckOrder.indexOf(a.route) - deckOrder.indexOf(b.route));
  const visMusic = visibleCards(MUSIC_CARDS, lockdown.state.hiddenGames);
  const listening = visMusic.filter((g) => ['highlow', 'fastslow', 'samediff'].includes(g.route));
  const performing = visMusic.filter((g) => !listening.includes(g));
  const next = [...visWords, ...visGames, ...visMusic, ...visNumbers, ...matching].find(
    (g) => g.route === suggestion,
  );
  const toggleMute = () => {
    const m = !muted;
    setMuted(m);
    setMutedState(m);
    if (m) stopNarration(); // 🔇 must silence the CURRENT voice too
    if (!m) sfx.good();
  };
  const { width } = useWindowDimensions();
  const small = width < 760;
  const narrow = width < 480;
  const margin = small ? 10 : 28;
  const span = Math.min(1160, width - 2 * margin);
  const columns = span >= 1010 ? 4 : span >= 660 ? 3 : 2;
  const gap = narrow ? 10 : small ? 14 : 22;
  const cardWidth = Math.floor((span - gap * (columns - 1)) / columns);
  const visible = {
    all: true,
    explore: !!visGames.length,
    words: !!visWords.length,
    numbers: !!visNumbers.length,
    pairs: !!matching.length,
    music: !!visMusic.length,
  };
  const selected = visible[shelf] ? shelf : 'all';
  const show = (name: Shelf) => visible[name] && (selected === 'all' || selected === name);
  const label = LANGS.find((l) => l.id === lang)?.label ?? '';
  const tool = [book.tool, shadows.soft, narrow && { paddingHorizontal: 7 }];
  const grid = (cards: CardDef[], summary?: string) => (
    <View style={[styles.cards, { gap, width: span }]}>
      {cards.map((g) => (
        <MenuCard
          key={g.route}
          g={g}
          lang={lang}
          cardWidth={cardWidth}
          onNavigate={onNavigate}
          summary={summary}
        />
      ))}
    </View>
  );
  const heading = (name: Shelf, text: string) =>
    selected === 'all' && (
      <View style={[styles.sectionHead, shadows.soft]}>
        <Mark name={name} />
        <Text style={styles.activityTitle}>{text}</Text>
      </View>
    );
  return (
    <View style={styles.bg}>
      <Scenery menu />
      <ScrollView contentContainerStyle={[styles.menu, { paddingHorizontal: margin }]}>
        <View style={[styles.headerRow, { maxWidth: 1280 }]}>
          <View style={styles.tools}>
            <Pressable
              testID="player-cycle"
              accessibilityRole="button"
              accessibilityLabel={t(lang, 'menu.player', { n: player + 1 })}
              style={tool}
              onPress={switchPlayer}
            >
              <Guide game={player ? 'spotit' : 'letters'} size={30} />
              <Text style={book.toolText}>{player + 1}</Text>
            </Pressable>
            <Pressable
              testID="difficulty-cycle"
              accessibilityRole="button"
              accessibilityLabel={t(lang, 'a11y.diffCycle', { name: t(lang, `filter.${filter}`) })}
              onPress={() => onPickFilter(nextFilter(filter))}
              style={tool}
            >
              <Mark name="level" size={17} color="#126b65" />
              <Text style={book.toolText}>
                {narrow && filter === 'all'
                  ? { en: 'Auto', ja: '自動', cmn: '自动', yue: '自動' }[lang]
                  : t(lang, narrow ? `filter.${filter}` : `filter.${filter}Levels`)}
              </Text>
            </Pressable>
          </View>
          <View style={styles.tools}>
            <Pressable
              testID="mp-toggle"
              accessibilityRole="button"
              accessibilityLabel={t(lang, 'a11y.twoPlayer')}
              accessibilityState={{ selected: twoPlayer }}
              style={[...tool, twoPlayer && styles.diffChipOn]}
              onPress={() => {
                onToggleTwoPlayer(!twoPlayer);
                sfx.tap();
                if (!twoPlayer) say(lang === 'en' ? 'Two player mode is on!' : t(lang, 'a11y.twoPlayer'));
              }}
            >
              <Mark name="players" />
              {!small && (
                <Text style={book.toolText}>
                  {t(lang, twoPlayer ? 'chip.twoPlayersOn' : 'chip.twoPlayers').replace(/^[^\p{L}\p{N}]+/u, '')}
                </Text>
              )}
            </Pressable>
            <Pressable
              testID="lang-cycle"
              accessibilityRole="button"
              accessibilityLabel={t(lang, 'a11y.langCycle', { name: label })}
              onPress={onCycleLang}
              disabled={lockdown.allowedLangs.length <= 1}
              style={[...tool, lockdown.allowedLangs.length <= 1 && { opacity: 0.65 }]}
            >
              <Mark name="globe" size={20} />
              {!narrow && <Text style={book.toolText}>{label}</Text>}
            </Pressable>
            <Pressable
              testID="sound-toggle"
              accessibilityRole="button"
              onPress={toggleMute}
              style={tool}
              accessibilityLabel={muted ? t(lang, 'a11y.soundOn') : t(lang, 'a11y.soundOff')}
            >
              <Mark name={muted ? 'mute' : 'sound'} />
            </Pressable>
          </View>
        </View>
        <Masthead lang={lang} />
        <ShelfTabs
          lang={lang}
          visible={visible}
          value={selected}
          onChange={(k) => {
            sfx.tap();
            setShelf(k);
          }}
        />
        {next && selected === 'all' && (
          <Pressable
            testID="suggested-game"
            accessibilityRole="button"
            style={[book.tool, shadows.soft, { marginTop: 14 }]}
            onPress={() => onNavigate(next.route)}
          >
            <Mark name="play" size={16} color="#188271" />
            <Text style={book.toolText}>{t(lang, `card.${next.key}.title`)}</Text>
          </Pressable>
        )}
        {show('explore') && grid(visGames)}
        {show('words') && (
          <>
            {heading('words', t(lang, 'menu.section.word'))}
            {visWords.some((g) => g.key === 'phonicsdoors' || g.key === 'missingletter') && (
              <ReadingLengthPicker value={readingCount} onChange={onReadingCount} lang={lang} />
            )}
            {grid(visWords)}
          </>
        )}
        {show('numbers') && (
          <>
            {heading('numbers', t(lang, 'menu.section.number'))}
            {grid(visNumbers)}
          </>
        )}
        {show('pairs') && (
          <>
            {heading('pairs', t(lang, 'activity.match'))}
            {grid(matching)}
          </>
        )}
        {show('music') && (
          <>
            {heading('music', t(lang, 'menu.section.music'))}
            {[listening, performing].map(
              (group, index) =>
                group.length > 0 && (
                  <View key={index} style={{ alignItems: 'center', width: '100%', marginTop: 14 }}>
                    <View style={[styles.musicBar, shadows.soft]}>
                      <Text style={book.toolText}>
                        {t(lang, index === 0 ? 'activity.listen' : 'activity.play')}
                      </Text>
                      {index === 0 && (
                        <View style={{ flexDirection: 'row', gap: 6 }}>
                          {[true, false].map((short) => (
                            <Pressable
                              key={String(short)}
                              testID={short ? 'listen-short' : 'listen-full'}
                              accessibilityRole="button"
                              accessibilityState={{ selected: shortListening === short }}
                              onPress={() => setShortListening(short)}
                              style={[book.tool, shortListening === short && styles.diffChipOn]}
                            >
                              <Text style={book.toolText}>
                                {t(lang, short ? 'activity.quick' : 'activity.full')}
                              </Text>
                            </Pressable>
                          ))}
                        </View>
                      )}
                    </View>
                    {grid(group, index === 0 && shortListening ? t(lang, 'detail.rounds', { n: 3 }) : undefined)}
                  </View>
                ),
            )}
          </>
        )}
        <View style={styles.grownups}>
          <Text style={styles.grownupsHead}>{t(lang, 'menu.grownups')}</Text>
          <View style={styles.grownupsRow}>
            <InstallChip lang={lang} />
            <ShareChip lang={lang} />
            <FeedbackChip lang={lang} />
            <Pressable
              onPress={() => setShowGate(true)}
              testID="parental-controls"
              accessibilityRole="button"
              accessibilityLabel="Parental Controls"
              style={({ pressed }) => [styles.grownupsBtn, pressed && { opacity: 0.8 }]}
            >
              <Text style={styles.grownupsBtnText}>Parental Controls{lockdown.isActive ? ' (active)' : ''}</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
      {showGate && (
        <AdultGate
          onPass={() => {
            setShowGate(false);
            setShowSettings(true);
          }}
          onCancel={() => setShowGate(false)}
        />
      )}
      {showSettings && (
        <LockdownSettings
          hiddenGames={lockdown.state.hiddenGames}
          hiddenLangs={lockdown.state.hiddenLangs}
          onToggleGame={lockdown.toggleGame}
          onToggleLang={lockdown.toggleLang}
          onDone={() => setShowSettings(false)}
        />
      )}
    </View>
  );
}

// "Add to Home Screen": real install prompt on Android/Chrome; on iOS
// Safari there is no API, so show the two-tap recipe instead.
let deferredInstall: { prompt: () => Promise<void> } | null = null;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstall = e as unknown as { prompt: () => Promise<void> };
  });
}

function InstallChip({ lang }: { lang: Lang }) {
  const [showIosHelp, setShowIosHelp] = useState(false);
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches
    || (window.navigator as { standalone?: boolean }).standalone === true;
  if (standalone) return null;
  const isIos = /iPad|iPhone|iPod/.test(window.navigator.userAgent)
    || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  const onPress = async () => {
    sfx.tap();
    track('install_tap', { kind: isIos ? 'ios' : deferredInstall ? 'prompt' : 'none' });
    if (deferredInstall) {
      await deferredInstall.prompt();
      deferredInstall = null;
    } else {
      setShowIosHelp(true);
      setTimeout(() => setShowIosHelp(false), 6000);
    }
  };
  return (
    <>
      <Pressable onPress={onPress} testID="install-app" accessibilityRole="button" accessibilityLabel={t(lang, 'install.iosHint')} style={({ pressed }) => [styles.grownupsBtn, pressed && { opacity: 0.8 }]}>
        <Text style={styles.grownupsBtnText}>{t(lang, 'grownups.install')}</Text>
      </Pressable>
      {showIosHelp ? (
        <View style={styles.iosHelp} testID="install-ios-help">
          <Text style={styles.iosHelpText}>{t(lang, 'install.iosHelp')}</Text>
        </View>
      ) : null}
    </>
  );
}

function ShareChip({ lang }: { lang: Lang }) {
  const [copied, setCopied] = useState(false);
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const onPress = async () => {
    sfx.tap();
    track('share_tap');
    const url = 'https://ivanmkc.github.io/kidsgame/';
    // OS share sheet preview stays English on purpose \u2014 that text goes to
    // the recipient's chat/mail app, not to the current viewer's UI.
    const data = { title: 'Kids Game Box', text: 'Free picture games and talking storybooks for little kids!', url };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch { /* user cancelled */ }
  };
  return (
    <>
      <Pressable onPress={onPress} testID="share-app" accessibilityRole="button" accessibilityLabel={t(lang, 'grownups.share')} style={({ pressed }) => [styles.grownupsBtn, pressed && { opacity: 0.8 }]}>
        <Text style={styles.grownupsBtnText}>{copied ? t(lang, 'grownups.copied') : t(lang, 'grownups.share')}</Text>
      </Pressable>
      {copied ? (
        <View style={styles.iosHelp}><Text style={styles.iosHelpText}>{t(lang, 'share.copied')}</Text></View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  activityTitle: { fontFamily: fonts.display, fontSize: 21, color: colors.ink },
  sectionHead: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    backgroundColor: '#fff9e9',
    paddingHorizontal: 22,
    paddingVertical: 8,
    borderRadius: 28,
    marginTop: 36,
  },
  musicBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    padding: 5,
    paddingHorizontal: 15,
    backgroundColor: colors.paper,
    borderRadius: 28,
    justifyContent: 'center',
  },
  iosHelp: {
    position: 'absolute',
    top: 46,
    right: 0,
    backgroundColor: 'rgba(60,45,70,0.94)',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    zIndex: 60,
    maxWidth: 240,
  },
  iosHelpText: { color: 'white', fontSize: 13, fontFamily: 'System' },
  // overflow hidden clips the rn-web background IMG that otherwise renders
  // at its intrinsic width and forces horizontal scroll on small phones
  safe: { flex: 1, backgroundColor: colors.bg, overflow: 'hidden' },
  bg: { flex: 1, overflow: 'hidden' },
  menu: { alignItems: 'center', paddingTop: 14, paddingBottom: 34 },
  headerRow: {
    flexDirection: 'row',
    width: '100%',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  tools: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  grownups: {
    alignItems: 'center',
    marginTop: 36,
    marginBottom: 10,
    gap: 8,
    backgroundColor: '#fffbedf5',
    borderRadius: 30,
    padding: 16,
  },
  grownupsHead: { fontFamily: fonts.displayMed, fontSize: 15, color: colors.inkSoft },
  grownupsRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', justifyContent: 'center' },
  grownupsBtn: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.blush,
    paddingVertical: 12,
    paddingHorizontal: 18,
    minHeight: 44,
    justifyContent: 'center',
  },
  grownupsBtnText: { fontFamily: fonts.displayMed, fontSize: 14, color: colors.ink },
  diffChipOn: { backgroundColor: colors.gold },
  cards: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 20, justifyContent: 'center' },
});
