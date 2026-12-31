import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SCENE_IMAGES } from '../../assets/images';
import { ChunkyButton } from '../../components/ChunkyButton';
import { Confetti } from '../../components/Confetti';
import { SparkleBurst } from '../../components/Sparkles';
import { GameShell } from '../../components/GameShell';
import { ScenePicker } from '../../components/ScenePicker';
import { Lang, useLangEpoch } from '../../lang';
import { t } from '../../i18n';
import { SCENE_AR, manifest, StoryChoice, StoryNode, StoryScare , StoryFx} from '../../manifest';
import { say, saySequence, sfx, stopNarration, useSay } from '../../sound';
import { colors, darken, fonts, shadows } from '../../theme';
import { computeStoryImageDimensions, filterStoriesByLang, normalizeStoryNode } from './logic';

interface Props {
  onHome: () => void;
  sceneId?: string; // story id
  onPickScene: (id: string) => void;
  onBackToPicker: () => void;
  lang?: Lang;
}


// Keep the illustrated page underneath. A stalled request, missing event or
// blocked autoplay must never leave a child trapped between two pages.
// Keep the final pose. Some authored endings have different first and
// last frames, so a continuous loop would jump at the page boundary.
function EndingClip({src, lang}: {src:string;lang:Lang}) {
  const video = useRef<HTMLVideoElement>(null);
  const [ended, setEnded] = useState(false);
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none" testID="story-end-clip">
      {React.createElement('video', {
        ref: video, src, autoPlay: true, muted: true, playsInline: true,
        onEnded: () => setEnded(true), onError: () => setFailed(true),
        style: { width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' },
      })}
      {ended && (
        <Pressable testID="story-end-replay" accessibilityRole="button"
          accessibilityLabel={t(lang, 'music.replay')}
          style={{position:'absolute',bottom:8,right:8,backgroundColor:colors.paper,
            width:48,height:48,borderRadius:24,alignItems:'center',justifyContent:'center'}}
          onPress={()=>{
            if (!video.current) return;
            video.current.currentTime=0;
            setEnded(false);
            void video.current.play().catch(()=>setEnded(true));
          }}>
          <Text style={{fontSize:26,color:colors.ink}}>↻</Text>
        </Pressable>
      )}
    </View>
  );
}

function ActionClip({ src, finish, lang, still }: { still: boolean; src: string; finish: () => void; lang: Lang }) {
  const done = useRef(false);
  const latest = useRef(finish);
  latest.current = finish;
  const position = useRef(0);
  const complete = React.useCallback(() => {
    if (done.current) return;
    done.current = true;
    latest.current();
  }, []);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const watch = React.useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(complete, 3500);
  }, [complete]);
  useEffect(() => {
    if (still) complete();
    else watch();
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [watch, still, complete]);
  return (
    <View style={StyleSheet.absoluteFill} testID="story-clip">
      {React.createElement('video', {
        src, autoPlay: true, muted: true, playsInline: true,
        onTimeUpdate: (event: React.SyntheticEvent<HTMLVideoElement>) => {
          const time = event.currentTarget.currentTime;
          if (time > position.current) watch();
          position.current = time;
        },
        onEnded: complete, onError: complete,
        style: { width: '100%', height: '100%', objectFit: 'cover' },
      })}
      <Pressable testID="story-skip" accessibilityRole="button"
        accessibilityLabel={t(lang, 'activity.skip')} onPress={complete}
        style={{ position: 'absolute', right: 8, bottom: 8, padding: 12, borderRadius: 24, backgroundColor: colors.card }}>
        <Text style={{ fontSize: 24 }}>⏭️</Text>
      </Pressable>
    </View>
  );
}

function prefersStill(): boolean {
  return Platform.OS === 'web' && typeof window !== 'undefined' &&
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

// A narrated picture story where the kid steers: every node is spoken
// aloud (pre-readers), two big choices branch the tale, four endings per
// story make replays genuinely different.
export function StoryGame({ onHome, sceneId, onPickScene, onBackToPicker, lang = 'en' }: Props) {
  const [still, setStill] = useState(prefersStill);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const update = () => setStill(!!query?.matches);
    query?.addEventListener?.('change', update);
    return () => query?.removeEventListener?.('change', update);
  }, []);
  const stories = manifest.stories ?? [];
  const story = stories.find((s) => s.id === sceneId) ?? null;
  const [nodeId, setNodeId] = useState('start');

  useEffect(() => {
    return () => {
      stopNarration();
    };
  }, []);

  // Tap-to-dive: choices with in-scene hotspots zoom the camera INTO the
  // tapped spot (door, slide, boat...) before the story advances.
  const zoom = useRef(new Animated.Value(0)).current;
  const [zoomTarget, setZoomTarget] = useState<{ cx: number; cy: number } | null>(null);
  // Veo action clip playing over the scene (the hero DOES the tapped action)
  const [clip, setClip] = useState<{ src: string; next: string } | null>(null);
  const animating = useRef(false);
  const pickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // breadcrumb trail for Go back / Try another way (+ redo for arrow keys)
  const hist = useRef<string[]>([]);
  const redo = useRef<string[]>([]);

  useEffect(() => {
    if (pickTimer.current) {
      clearTimeout(pickTimer.current);
      pickTimer.current = null;
    }
    setNodeId('start');
    zoom.setValue(0);
    setZoomTarget(null);
    setClip(null);
    hist.current = [];
    redo.current = [];
    animating.current = false;
  }, [sceneId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      if (pickTimer.current) {
        clearTimeout(pickTimer.current);
        pickTimer.current = null;
      }
    };
  }, []);

  const rawNode: StoryNode | null = story ? story.nodes[nodeId] ?? story.nodes.start : null;
  const node: StoryNode | null = useMemo(() => normalizeStoryNode(rawNode), [rawNode]);

  // Precache what each choice leads to while the current page is read
  // aloud: warm the browser HTTP cache for the next scenes' images and
  // this node's action clips, so a tap cuts straight to the new page
  // instead of a loading beat. Web only; RNW resolves require() refs to
  // {uri} objects at runtime.
  useEffect(() => {
    if (Platform.OS !== 'web' || !story || !node) return;
    const urls: string[] = [];
    const push = (src: unknown) => {
      const uri = typeof src === 'string' ? src : (src as { uri?: string })?.uri;
      if (uri) urls.push(uri);
    };
    for (const c of node.choices ?? []) {
      const next = story.nodes[c.next];
      if (next?.image) push(Image.resolveAssetSource ? Image.resolveAssetSource(SCENE_IMAGES[next.image]) : SCENE_IMAGES[next.image]);
      if (!still && c.video) urls.push(c.video);
      if (!still && next && !next.choices?.length && next.video) urls.push(next.video);
    }
    const cleanups: (() => void)[] = [];
    for (const u of urls) {
      if (u.endsWith('.mp4')) {
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.as = 'video';
        link.href = u;
        document.head.appendChild(link);
        cleanups.push(() => link.remove());
      } else {
        const im = new window.Image();
        im.src = u;
      }
    }
    return () => { cleanups.forEach((f) => f()); };
  }, [story, node, still]); // eslint-disable-line react-hooks/exhaustive-deps


  useEffect(() => {
    if (!node) return;
    if (!node.choices?.length && node.bad) sfx.boing();
  }, [node]);

  useEffect(() => {
    if (!node) return;
    const cs = node.choices ?? [];
    const menu = cs.map((c) => (lang !== 'en' ? c.t?.[lang] : undefined) ?? c.label);
    const hots = cs.length > 0 && cs.every((c) => c.hot);
    const lead = hots ? t(lang, 'story.hotLead') : t(lang, 'story.nextLead');
    const nodeText = (lang !== 'en' ? node.t?.[lang] : undefined) ?? node.text;
    saySequence(menu.length ? [nodeText, lead, ...menu] : [nodeText]);
    return () => {
      stopNarration();
    };
  }, [node, lang]);

  useSay(story ? null : t(lang, 'picker.story'));
  const { width, height } = useWindowDimensions();

  // Arrow keys page through the story like a book: left = back, right =
  // forward again (redo). Web only; refs keep the handler stable.
  const nav = useRef({ back: () => {}, fwd: () => {} });
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') nav.current.back();
      if (e.key === 'ArrowRight') nav.current.fwd();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!story) {
    const availableStories = filterStoriesByLang(stories, lang);
    return (
      <GameShell title={t(lang, 'shell.story.title')} subtitle={t(lang, 'shell.story.subPicker')} onBack={onHome} lang={lang}>
        <ScenePicker
          title={t(lang, 'picker.story')}
          lang={lang}
          options={availableStories.map((s) => ({
            id: s.id,
            name: (lang !== 'en' ? s.titleT?.[lang] : undefined) ?? s.title,
            image: s.nodes.start.image,
          }))}
          onPick={onPickScene}
          onSurprise={() => availableStories.length && onPickScene(availableStories[Math.floor(Math.random() * availableStories.length)].id)}
        />
      </GameShell>
    );
  }
  if (!node) return null;

  const title = (lang !== 'en' ? story.titleT?.[lang] : undefined) ?? story.title;
  const nodeText = (lang !== 'en' ? node.t?.[lang] : undefined) ?? node.text;

  const ar = SCENE_AR;
  const isEnd = !node.choices || node.choices.length === 0;
  const hasHots = !isEnd && node.choices!.every((c) => c.hot);
  // hotspot nodes have no button row below, so the picture gets the room
  const { imgW, imgH } = computeStoryImageDimensions(width, height, hasHots, ar);

  const advance = (next: string) => {
    hist.current.push(nodeId);
    redo.current = [];
    setNodeId(next);
  };
  const goBack = () => {
    if (clip) return;
    if (pickTimer.current) {
      clearTimeout(pickTimer.current);
      pickTimer.current = null;
      animating.current = false;
    }
    const prev = hist.current.pop();
    if (prev) {
      animating.current = false;
      sfx.tap();
      redo.current.push(nodeId);
      setNodeId(prev);
    }
  };
  const goForward = () => {
    if (clip) return;
    if (pickTimer.current) {
      clearTimeout(pickTimer.current);
      pickTimer.current = null;
      animating.current = false;
    }
    const next = redo.current.pop();
    if (next) {
      animating.current = false;
      sfx.tap();
      hist.current.push(nodeId);
      setNodeId(next);
    }
  };

  nav.current = { back: goBack, fwd: goForward };

  const ZOOM = 2.4;
  const diveInto = (c: StoryChoice) => {
    if (animating.current || !c.hot) return;
    animating.current = true;
    sfx.tap();
    const choiceLabel = (lang !== 'en' ? c.t?.[lang] : undefined) ?? c.label;
    say(choiceLabel);
    if (still) {
      advance(c.next);
      animating.current = false;
      return;
    }
    // Veo clip of the hero doing the action, when one exists; zoom otherwise
    if (c.video && Platform.OS === 'web') {
      setClip({ src: c.video, next: c.next });
      return;
    }
    const s = imgW / 1280;
    setZoomTarget({ cx: (c.hot.x + c.hot.w / 2) * s, cy: (c.hot.y + c.hot.h / 2) * s });
    zoom.setValue(0);
    Animated.timing(zoom, { toValue: 1, duration: 600, useNativeDriver: true }).start(() => {
      advance(c.next);
      zoom.setValue(0);
      setZoomTarget(null);
      animating.current = false;
    });
  };
  const onClipDone = () => {
    const p = clip;
    setClip(null);
    animating.current = false;
    if (p) advance(p.next);
  };

  const pickChoice = (c: StoryChoice, choiceLabel: string) => {
    if (animating.current) return;
    animating.current = true;
    sfx.tap();
    say(choiceLabel);
    pickTimer.current = setTimeout(() => {
      advance(c.next);
      animating.current = false;
      pickTimer.current = null;
    }, 400);
  };

  const tx = zoomTarget ? (imgW / 2 - zoomTarget.cx) * ZOOM : 0;
  const ty = zoomTarget ? (imgH / 2 - zoomTarget.cy) * ZOOM : 0;

  return (
    <GameShell title={t(lang, 'shell.story.title')} subtitle={title} onBack={onBackToPicker}
      backKind="picker" lang={lang}>
      <ScrollView contentContainerStyle={styles.wrap}>
        <View testID="story-frame" style={[styles.frame, shadows.sticker]}>
          <Animated.View
            style={{
              width: imgW,
              height: imgH,
              opacity: zoom.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateX: zoom.interpolate({ inputRange: [0, 1], outputRange: [0, tx] }) },
                { translateY: zoom.interpolate({ inputRange: [0, 1], outputRange: [0, ty] }) },
                { scale: zoom.interpolate({ inputRange: [0, 1], outputRange: [1, ZOOM] }) },
              ],
            }}
          >
            <Image source={SCENE_IMAGES[node.image]} style={{ width: imgW, height: imgH }} resizeMode="cover" />
            {!still && isEnd && node.video && Platform.OS === 'web' ? (
              <EndingClip key={nodeId} src={node.video} lang={lang} />
            ) : null}
            {node.scare ? (
              <ScareSpot
                key={nodeId}
                scare={node.scare}
                reveal={(lang !== 'en' ? node.scare.t?.[lang] : undefined) ?? node.scare.reveal}
                scale={imgW / 1280}
                lang={lang}
              />
            ) : null}
            {(node.fx ?? []).map((f, i) => (
              <FxSpot key={`${nodeId}-fx${i}`} fx={f} scale={imgW / 1280} lang={lang} />
            ))}
            {hasHots && !clip
              ? node.choices!.map((c, i) => {
                  const choiceLabel = (lang !== 'en' ? c.t?.[lang] : undefined) ?? c.label;
                  return (
                    <ChoiceSpot key={c.next} choice={c} label={choiceLabel} index={i} scale={imgW / 1280} onPick={() => diveInto(c)} />
                  );
                })
              : null}
          </Animated.View>
          {clip && Platform.OS === 'web' ? (
            <ActionClip still={still} key={clip.src} src={clip.src} finish={onClipDone} lang={lang} />
          ) : null}
          {/* No in-story back button: remembering the path IS the game.
              Arrow keys remain as a desktop/dev affordance. */}
        </View>
        <Text style={styles.text} testID={`story-text-${nodeId}`}>{nodeText}</Text>
        {isEnd ? (
          <View style={styles.choices}>
            {node.bad ? (
              <ChunkyButton
                label={t(lang, 'story.tryAgain')}
                color={colors.gold}
                darkColor={darken(colors.gold)}
                onPress={goBack}
                testID="story-try-again"
                minWidth={230}
              />
            ) : null}
            <ChunkyButton
              label={node.bad ? t(lang, 'story.startOver') : t(lang, 'story.readAgain')}
              color={colors.green}
              darkColor={darken(colors.green)}
              onPress={() => { if (!node.bad) sfx.win(); hist.current = []; redo.current = []; setNodeId('start'); }}
              testID="story-restart"
              minWidth={230}
            />
            <ChunkyButton
              label={t(lang, 'story.allStories')}
              color={colors.purple}
              darkColor={darken(colors.purple)}
              onPress={onBackToPicker}
              testID="story-home"
              minWidth={230}
            />
          </View>
        ) : hasHots ? (
          !clip && <View style={styles.choices}>
            {node.choices!.map((c, i) => {
              const label = (lang !== 'en' ? c.t?.[lang] : undefined) ?? c.label;
              return (
                <Pressable key={c.next} testID={`story-action-${c.next}`}
                  accessibilityRole="button" accessibilityLabel={label}
                  onPress={() => diveInto(c)}
                  style={({ pressed }) => [
                    styles.action,
                    { borderColor: i === 0 ? colors.teal : colors.gold },
                    pressed && { backgroundColor: colors.blush },
                  ]}>
                  <Text style={styles.actionText}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={styles.choices}>
            {node.choices!.map((c, i) => {
              const choiceLabel = (lang !== 'en' ? c.t?.[lang] : undefined) ?? c.label;
              return c.icon ? (
                <Pressable
                  key={c.next}
                  onPress={() => pickChoice(c, choiceLabel)}
                  testID={`story-choice-${c.next}`}
                  accessibilityLabel={choiceLabel}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.pickTile, shadows.sticker,
                    { borderColor: i === 0 ? colors.teal : colors.gold },
                    pressed && { transform: [{ scale: 0.95 }] },
                  ]}
                >
                  <Image source={SCENE_IMAGES[c.icon]} style={styles.pickImg} resizeMode="contain" />
                  <Text style={styles.pickCaption} numberOfLines={2}>{choiceLabel}</Text>
                </Pressable>
              ) : (
                <View key={c.next} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <ChunkyButton
                    label={`${choiceLabel}`}
                    color={i === 0 ? colors.teal : colors.gold}
                    darkColor={darken(i === 0 ? colors.teal : colors.gold)}
                    onPress={() => pickChoice(c, choiceLabel)}
                    testID={`story-choice-${c.next}`}
                    minWidth={230}
                  />
                  <Pressable
                    style={({ pressed }) => [
                      styles.speakerBtn, shadows.sticker,
                      pressed && { transform: [{ scale: 0.95 }] },
                    ]}
                    onPress={() => say(choiceLabel)}
                    testID={`story-choice-say-${c.next}`}
                    accessibilityLabel={t(lang, 'listenchoose.play')}
                    accessibilityRole="button"
                  >
                    <Text style={styles.speakerIcon}>🔊</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
      {isEnd && !node.bad ? <Confetti /> : null}
    </GameShell>
  );
}

// An in-scene choice: the door/slide/boat itself glows gently and the kid
// taps it directly — no buttons off the picture. The glow breathes so
// pre-readers spot both options without any text.
function ChoiceSpot({ choice, label, index, scale, onPick }: {
  choice: StoryChoice; label?: string; index: number; scale: number; onPick: () => void;
}) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (prefersStill()) { pulse.setValue(1); return; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 750, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  const h = choice.hot!;
  const color = index === 0 ? colors.teal : colors.gold;
  return (
    <Pressable
      onPress={onPick}
      testID={`story-choice-${choice.next}`}
      accessibilityLabel={label ?? choice.label}
      accessibilityRole="button"
      style={{ position: 'absolute', left: h.x * scale, top: h.y * scale, width: Math.max(44,h.w * scale), height: Math.max(44,h.h * scale) }}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.hotGlow,
          {
            borderColor: color,
            opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.95] }),
            transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }],
          },
        ]}
      />
    </Pressable>
  );
}

// Non-nav surprise: a whisper-subtle shimmer invites a tap; tapping makes
// the region itself bounce with a sparkle burst + sfx (+ optional spoken
// line). Never navigates — a toy inside the page, re-tappable forever.
function FxSpot({ fx, scale, lang = 'en' }: { fx: StoryFx; scale: number; lang?: Lang }) {
  const bounce = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const [burst, setBurst] = useState(0);
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1400, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 1400, useNativeDriver: true }),
      ])
    ).start();
  }, [pulse]);
  const trigger = () => {
    if (fx.sting === 'flip') sfx.flip(); else if (fx.sting === 'tap') sfx.tap(); else sfx.boing();
    const line = (lang !== 'en' ? fx.t?.[lang] : undefined) ?? fx.line;
    if (line) say(line);
    setBurst((b) => b + 1);
    bounce.setValue(0);
    Animated.spring(bounce, { toValue: 1, friction: 3, useNativeDriver: true }).start(() => bounce.setValue(0));
  };
  return (
    <Pressable
      onPress={trigger}
      testID="story-fx"
      accessibilityLabel={t(lang, 'story.a11yFx')}
      accessibilityRole="button"
      style={{ position: 'absolute', left: fx.x * scale, top: fx.y * scale, width: fx.w * scale, height: fx.h * scale }}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.fxShimmer,
          {
            opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.06, 0.28] }),
            transform: [
              { scale: bounce.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.12, 1] }) },
            ],
          },
        ]}
      />
      {burst > 0 ? <SparkleBurst key={burst} trigger="found" /> : null}
    </Pressable>
  );
}

// The dare-spot: a soft shimmer marks the region; tapping it makes the
// surprise SPRING out with a sting, then (after the story's beat) the
// spoken reveal lands. Re-tappable forever — that's the toy.
function ScareSpot({ scare, reveal, scale, lang = 'en' }: { scare: StoryScare; reveal?: string; scale: number; lang?: Lang }) {
  useLangEpoch(lang);
  const [popped, setPopped] = useState(false);
  const spring = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const revealTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animating = useRef(false);
  const latestReveal = useRef(reveal ?? scare.reveal);
  latestReveal.current = reveal ?? scare.reveal;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 650, useNativeDriver: true }),
      ])
    ).start();
    return () => { if (revealTimer.current) clearTimeout(revealTimer.current); };
  }, [pulse]);

  const trigger = () => {
    if (animating.current || revealTimer.current) return;
    if (scare.sting === 'thunder') sfx.thunder(); else sfx.boing();
    setPopped(true);
    animating.current = true;
    spring.setValue(0);
    Animated.spring(spring, { toValue: 1, friction: 3.2, tension: 160, useNativeDriver: true }).start(() => {
      animating.current = false;
    });
    revealTimer.current = setTimeout(() => {
      say(latestReveal.current);
      revealTimer.current = null;
    }, scare.delay);
  };

  const left = scare.x * scale;
  const top = scare.y * scale;
  const w = scare.w * scale;
  const h = scare.h * scale;
  const popSize = Math.max(w, h) * 1.35;
  return (
    <>
      <Pressable
        onPress={trigger}
        testID="story-scare"
        accessibilityLabel={t(lang, 'story.a11yScare')}
        accessibilityRole="button"
        hitSlop={12}
        style={{ position: 'absolute', left, top, width: w, height: h }}
      >
        {!popped ? (
          <Animated.View
            pointerEvents="none"
            style={[styles.shimmer, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.12, 0.55] }) }]}
          />
        ) : null}
      </Pressable>
      {popped ? (
        <Animated.View
          pointerEvents="none"
          testID="story-scare-pop"
          style={{
            position: 'absolute',
            left: left + w / 2 - popSize / 2,
            top: top + h / 2 - popSize / 2,
            width: popSize,
            height: popSize,
            transform: [
              { scale: spring.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1.25, 1] }) },
              { rotate: spring.interpolate({ inputRange: [0, 1], outputRange: ['-14deg', '0deg'] }) },
            ],
          }}
        >
          <Image source={SCENE_IMAGES[scare.pop]} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
        </Animated.View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  backChip: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderRadius: 999,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backChipText: { fontSize: 20 },
  fxShimmer: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: 'rgba(255,236,160,0.5)',
  },
  hotGlow: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 5,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  shimmer: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 4,
    borderColor: 'rgba(255,235,150,0.9)',
    backgroundColor: 'rgba(255,235,150,0.18)',
  },
  wrap: { alignItems: 'center', gap: 12, paddingBottom: 20, paddingHorizontal: 12 },
  frame: { borderRadius: 22, overflow: 'hidden', borderWidth: 5, borderColor: colors.card, backgroundColor: colors.card },
  text: {
    fontFamily: fonts.display,
    fontSize: 20,
    color: colors.ink,
    textAlign: 'center',
    maxWidth: 640,
  },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  action: {
    minHeight: 56, maxWidth: '100%', paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: 18, borderWidth: 3, justifyContent: 'center', backgroundColor: colors.card,
  },
  actionText: { fontFamily: fonts.display, color: colors.ink, fontSize: 18, textAlign: 'center' },
  pickTile: {
    width: 190,
    height: 178,
    borderRadius: 24,
    borderWidth: 5,
    backgroundColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  pickImg: { width: '100%', height: 118 },
  pickCaption: { fontFamily: fonts.displayMed, fontSize: 13, color: colors.ink, textAlign: 'center', marginTop: 4 },
  speakerBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.paper,
    borderWidth: 4,
    borderColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speakerIcon: {
    fontSize: 28,
  },
});
