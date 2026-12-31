import { PieceMark } from "../../components/PieceMark";
import { prefersReducedMotion } from "../../motion";
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, PanResponder, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { CHARACTER_ICONS, DRESSUP_ICONS, SCENE_IMAGES, SCENE_THUMBS, SPOTIT_ICONS } from '../../assets/images';
import { GameShell } from '../../components/GameShell';
import { ScenePicker } from '../../components/ScenePicker';
import { SparkleBurst } from '../../components/Sparkles';
import { Lang } from '../../lang';
import { t, UIKey } from '../../i18n';
import { manifest, SCENE_AR } from '../../manifest';
import { stickerLabel, stickerLayout, stickerPrompt } from './logic';
import { allSceneOptions } from '../sceneOptions';
import { CURRICULUM } from '../../curriculum/content';
import { Touch2, pinchTransform } from './pinch';
import { sfx, stopNarration, useSay } from '../../sound';
import { colors, fonts, shadows } from '../../theme';
import { cacheKey, callMagic, publicUrlReachable, resolvePublicImageUrl } from './magic';

interface Props {
  onHome: () => void;
  sceneId?: string;
  onPickScene: (id: string) => void;
  onBackToPicker: () => void;
  lang?: Lang;
}

interface Placed {
  key: number;
  icon: string;
  x: number; // scene-relative 0..1
  y: number;
  size: number; // scene-relative width fraction
  rotation: number; // degrees
}

const DRESSUP_SET = new Set(manifest.dressup ?? []);

// Phase of the AI-magic call for a single placed sticker.
type MagicPhase = 'idle' | 'pending' | 'done';

// Sticker drawer categories (Infinity Nikki-style): one tab per bucket so
// nothing ever needs a scroll marathon. Buckets mirror the ones kids
// already know from Rule Time / Odd One Out.
// TRAY_TABS references i18n keys instead of raw labels so each language
// picks up its own translation at render time.
const TRAY_TABS: { id: string; emoji: string; nameKey: UIKey }[] = [
  { id: 'dressup', emoji: '👗', nameKey: 'sticker.tab.dressup' },
  { id: 'characters', emoji: '👸', nameKey: 'sticker.tab.characters' },
  { id: 'animals', emoji: '🐾', nameKey: 'sticker.tab.animals' },
  { id: 'nature', emoji: '🌈', nameKey: 'sticker.tab.nature' },
  { id: 'food', emoji: '🍎', nameKey: 'sticker.tab.food' },
  { id: 'things', emoji: '🚗', nameKey: 'sticker.tab.things' },
];

// Free-play toy mode: no win state, no timer — just decorate a scene with
// stickers. Tap a tray sticker to drop it, drag to move, tap ✕ to delete.
export function StickerGame({ onHome, sceneId, onPickScene, onBackToPicker, lang = 'en' }: Props) {
  const backdrops = useMemo(() => allSceneOptions('all', lang), [lang]);
  const picked = backdrops.find((b) => b.id === sceneId) ?? null;
  const [placed, setPlaced] = useState<Placed[]>([]);
  // One scene-local undo includes the backdrop so clearing a completed
  // magic edit can be reversed without issuing a second network request.
  const [undo, setUndo] = useState<{ placed: Placed[]; backdrop: string | null; done: number[] } | null>(null);
  const [tab, setTab] = useState('dressup');
  const nextKey = useRef(1);

  // AI magic state: current backdrop override (data URL of the magicked
  // photo), per-sticker phase, per-scene cache, one-in-flight guard.
  // All keyed off the scene id so switching scenes wipes cleanly.
  const [magicBackdrop, setMagicBackdrop] = useState<string | null>(null);
  const [magicPhase, setMagicPhase] = useState<Record<number, MagicPhase>>({});
  const [pendingKey, setPendingKey] = useState<number | null>(null);
  const [toast, setToast] = useState<UIKey | null>(null);
  const [magicBurst, setMagicBurst] = useState(0);
  const magicCache = useRef<Map<string, string>>(new Map());
  const magicAborts = useRef<Map<number, AbortController>>(new Map());
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Whether ✨ can even work in this environment. We resolve the public
  // URL of the backdrop and HEAD-check it once per scene; if it 404s
  // (usually because a local dev build's asset hash isn't on the live
  // site yet), we simply hide the ✨ affordance — the sticker still works
  // as a normal overlay. `null` = unknown yet.
  const publicImageUrl = useMemo(() => {
    if (!picked) return null;
    const src = SCENE_IMAGES[picked.image] ?? SCENE_THUMBS[picked.image];
    return resolvePublicImageUrl(src);
  }, [picked]);
  const [magicReachable, setMagicReachable] = useState<boolean | null>(null);
  useEffect(() => {
    setMagicReachable(null);
    if (!publicImageUrl) { setMagicReachable(false); return; }
    const ac = new AbortController();
    void publicUrlReachable(publicImageUrl, ac.signal).then((reachable) => {
      if (!ac.signal.aborted) setMagicReachable(reachable);
    });
    return () => ac.abort();
  }, [publicImageUrl]);

  // Scene change / Clear: cancel everything, wipe caches. Live requests
  // resolve into a no-op because we abort their signals.
  const resetMagic = useCallback(() => {
    if (toastTimer.current) {
      clearTimeout(toastTimer.current);
      toastTimer.current = null;
    }
    magicAborts.current.forEach((c) => c.abort());
    magicAborts.current.clear();
    magicCache.current.clear();
    setMagicBackdrop(null);
    setMagicPhase({});
    setPendingKey(null);
    setToast(null);
  }, []);
  useEffect(() => { resetMagic(); setPlaced([]); setUndo(null); }, [sceneId, resetMagic]);
  const remember = useCallback(() => {
    setUndo({ placed, backdrop: magicBackdrop,
      done: placed.filter(s => magicPhase[s.key] === 'done').map(s => s.key) });
  }, [placed, magicBackdrop, magicPhase]);
  // An asynchronous magic result may arrive after another sticker moved.
  const rememberLatest = useRef(remember);
  rememberLatest.current = remember;
  const restore = () => {
    if (!undo) return;
    resetMagic();
    setPlaced(undo.placed);
    setMagicBackdrop(undo.backdrop);
    setMagicPhase(Object.fromEntries(undo.done.map(key => [key, 'done' as const])));
    setUndo(null);
    sfx.flip();
  };
  useEffect(() => () => {
    stopNarration();
    if (toastTimer.current) clearTimeout(toastTimer.current);
    magicAborts.current.forEach((c) => c.abort());
    magicAborts.current.clear();
  }, []);

  const popSticker = useCallback((key: number) => {
    sfx.flip();
    remember();
    setPlaced((p) => p.filter((s) => s.key !== key));
    // Abandoning a sticker mid-magic — cancel the in-flight call.
    const ac = magicAborts.current.get(key);
    if (ac) { ac.abort(); magicAborts.current.delete(key); }
    setMagicPhase((m) => { const { [key]: _drop, ...rest } = m; return rest; });
    setPendingKey((k) => (k === key ? null : k));
  }, [remember]);

  const moveSticker = useCallback((key: number, x: number, y: number) => {
    setPlaced((p) => p.map((s) => (s.key === key ? { ...s, x, y } : s)));
  }, []);

  const transformSticker = useCallback((key: number, size: number, rotation: number) => {
    setPlaced((p) => p.map((s) => (s.key === key ? { ...s, size, rotation } : s)));
  }, []);

  const flashToast = useCallback((msg: UIKey) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
      toastTimer.current = null;
    }, 3000);
  }, []);

  const runMagic = useCallback((sticker: Placed) => {
    if (!picked || !publicImageUrl) return;
    if (pendingKey !== null && pendingKey !== sticker.key) return; // one at a time
    sfx.tap();
    // Center of the sticker in scene-relative coords — that's where the
    // model should paint the wearable onto whoever's standing there.
    const cx = Math.min(0.99, Math.max(0.01, sticker.x + sticker.size / 2));
    const cy = Math.min(0.99, Math.max(0.01, sticker.y + (sticker.size * SCENE_AR) / 2));
    const key = cacheKey(picked.id, sticker.icon, cx, cy);

    const applySuccess = (dataUrl: string) => {
      rememberLatest.current();
      setMagicBackdrop(dataUrl);
      setMagicPhase((m) => ({ ...m, [sticker.key]: 'done' }));
      setPendingKey(null);
      setMagicBurst((n) => n + 1);
      sfx.win();
    };

    const hit = magicCache.current.get(key);
    if (hit) { applySuccess(hit); return; }

    setMagicPhase((m) => ({ ...m, [sticker.key]: 'pending' }));
    setPendingKey(sticker.key);
    const ac = new AbortController();
    magicAborts.current.set(sticker.key, ac);
    const timeout = setTimeout(() => ac.abort(), 90_000);

    void callMagic({ imageUrl: publicImageUrl, x: cx, y: cy, item: sticker.icon }, { signal: ac.signal })
      .then((res) => {
        clearTimeout(timeout);
        if (magicAborts.current.get(sticker.key) !== ac) return;
        magicAborts.current.delete(sticker.key);
        if (!res.ok || !res.image_b64) {
          setMagicPhase((m) => { const { [sticker.key]: _drop, ...rest } = m; return rest; });
          setPendingKey((k) => (k === sticker.key ? null : k));
          flashToast('sticker.magicFizzled');
          return;
        }
        const dataUrl = `data:image/png;base64,${res.image_b64}`;
        magicCache.current.set(key, dataUrl);
        applySuccess(dataUrl);
      })
      .catch(() => {
        clearTimeout(timeout);
        if (magicAborts.current.get(sticker.key) !== ac) return;
        magicAborts.current.delete(sticker.key);
        setMagicPhase((m) => { const { [sticker.key]: _drop, ...rest } = m; return rest; });
        setPendingKey((k) => (k === sticker.key ? null : k));
        flashToast('sticker.magicFizzled');
      });
  }, [picked, publicImageUrl, pendingKey, magicBackdrop, flashToast]);

  const { width, height } = useWindowDimensions();
  const stageRef = useRef<View | null>(null);
  const stageFrame = useRef({ x: 0, y: 0, w: 1, h: 1 });
  const measureStage = () => {
    stageRef.current?.measureInWindow((x, y, w, h) => { stageFrame.current = { x, y, w, h }; });
  };
  const [ghost, setGhost] = useState<{ icon: string; x: number; y: number } | null>(null);
  useSay(stickerPrompt(lang, !!picked));

  if (!picked) {
    return (
      <GameShell title={t(lang, 'shell.sticker.title')} subtitle={t(lang, 'shell.sticker.subPicker')} onBack={onHome} lang={lang}>
        <ScenePicker
          title={t(lang, 'picker.sticker')}
          lang={lang}
          options={backdrops}
          onPick={(id) => { setPlaced([]); onPickScene(id); }}
          onSurprise={() => { setPlaced([]); onPickScene(backdrops[Math.floor(Math.random() * backdrops.length)].id); }}
        />
      </GameShell>
    );
  }

  const { isLandscape, stageW, stageH } = stickerLayout(width, height);
  const trayItems: string[] =
    tab === 'dressup'
      ? (manifest.dressup ?? [])
      : tab === 'characters'
        ? (manifest.characters ?? [])
        : (CURRICULUM.categories[tab] ?? []);

  const addSticker = (icon: string, at?: { x: number; y: number }) => {
    sfx.tap();
    const size = 0.09 + Math.random() * 0.03;
    const maxX = Math.max(14 / stageW, 1 - size - 14 / stageW);
    const maxY = Math.max(14 / stageH, 1 - size * (stageW / stageH));
    remember();
    setPlaced((p) => [
      ...p,
      {
        key: nextKey.current++,
        icon,
        x: at ? Math.min(maxX, Math.max(14 / stageW, at.x)) : 0.3 + Math.random() * 0.4,
        y: at ? Math.min(maxY, Math.max(14 / stageH, at.y)) : 0.3 + Math.random() * 0.35,
        size,
        rotation: 0,
      },
    ]);
  };


  return (
    <GameShell
      title={t(lang, 'shell.sticker.title')}
      subtitle={t(lang, 'shell.sticker.subPlay', { name: picked.name })}
      onBack={onBackToPicker}
      backKind="picker"
      lang={lang}
      right={
        <View style={{ flexDirection: 'row', gap: 16 }}>
          {undo && <Pressable testID="sticker-undo" hitSlop={4} accessibilityRole="button"
            accessibilityLabel={t(lang, 'activity.undo')} onPress={restore}
            style={[styles.clearBtn, shadows.soft]}>
            <Text style={styles.clearText}>↶ {t(lang, 'activity.undo')}</Text>
          </Pressable>}
          <Pressable
            onPress={() => { sfx.flip(); if (placed.length) remember(); setPlaced([]); resetMagic(); }}
            testID="sticker-clear"
            accessibilityLabel={t(lang, 'sticker.a11yClear')}
            accessibilityRole="button"
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={({ pressed }) => [styles.clearBtn, shadows.soft, pressed && { opacity: 0.8 }]}
          >
            <Text style={styles.clearText}>{t(lang, 'sticker.clear')}</Text>
          </Pressable>
        </View>
      }
    >
      <View style={[styles.wrap, isLandscape && styles.wrapLandscape]}>
        <View
          ref={stageRef}
          style={[styles.stage, shadows.sticker, { width: stageW, height: stageH }]}
          testID="sticker-stage"
          onLayout={measureStage}
        >
          {magicBackdrop ? (
            <Image
              source={{ uri: magicBackdrop }}
              style={{ width: stageW, height: stageH }}
              resizeMode="cover"
              testID="magic-backdrop"
            />
          ) : (
            <Image source={SCENE_IMAGES[picked.image] ?? SCENE_THUMBS[picked.image]} style={{ width: stageW, height: stageH }} resizeMode="cover" />
          )}
          {placed.map((s) => {
            const phase: MagicPhase = magicPhase[s.key] ?? 'idle';
            if (phase === 'done') return null;
            const isDressup = DRESSUP_SET.has(s.icon);
            const magicVisible = isDressup && magicReachable === true;
            const magicEnabled = magicVisible && (pendingKey === null || pendingKey === s.key);
            return (
              <DraggableSticker
                key={s.key}
                placed={s}
                stageW={stageW}
                stageH={stageH}
                onMove={moveSticker}
                onEditStart={remember}
                onTransform={transformSticker}
                pending={phase === 'pending'}
                magicButton={magicVisible ? (
                  <MagicButton
                    stickerKey={s.key}
                    pending={phase === 'pending'}
                    disabled={!magicEnabled}
                    onPress={() => runMagic(s)}
                    lang={lang}
                  />
                ) : null}
                lang={lang}
                deleteButton={
                  <Pressable
                    testID={`sticker-delete-${s.key}`}
                    accessibilityLabel={t(lang, 'sticker.clear')}
                    accessibilityRole="button"
                    onPress={() => popSticker(s.key)}
                    style={({ pressed }) => [
                      styles.deleteBtn,
                      shadows.soft,
                      pressed && { transform: [{ scale: 0.92 }] },
                    ]}
                  >
                    <Text style={styles.deleteBtnText}>✕</Text>
                  </Pressable>
                }
              />
            );
          })}
          {magicBurst > 0 ? (
            <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="magic-burst">
              <SparkleBurst count={12} size={26} trigger={magicBurst} />
            </View>
          ) : null}
          {toast ? (
            <View pointerEvents="none" style={styles.toast} testID="magic-toast">
              <Text style={styles.toastText}>{t(lang, toast)}</Text>
            </View>
          ) : null}
        </View>
        <View style={[styles.trayPanel, isLandscape && [styles.trayPanelLandscape, { height: stageH }]]}>
          <View style={[styles.tabRow, isLandscape && styles.tabRowLandscape]}>
            {TRAY_TABS.map((tt) => {
              const name = t(lang, tt.nameKey);
              return (
                <Pressable
                  key={tt.id}
                  onPress={() => { sfx.tap(); setTab(tt.id); }}
                  aria-pressed={tab === tt.id} accessibilityState={{ selected: tab === tt.id}}
                  testID={`sticker-tab-${tt.id}`}
                  accessibilityLabel={t(lang, 'sticker.a11yTab', { name })}
                  accessibilityRole="button"
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  style={[styles.tabChip, isLandscape && styles.tabChipLandscape, shadows.soft, tab === tt.id && styles.tabChipOn]}
                >
                  <Text style={styles.tabEmoji}>{tt.emoji}</Text>
                  <Text style={[styles.tabLabel, tab === tt.id && styles.tabLabelOn]}>{name}</Text>
                  <PieceMark chosen={tab === tt.id} corner />
                </Pressable>
              );
            })}
          </View>
          <ScrollView
            testID="sticker-tray-scroll"
            style={styles.trayScroll}
            contentContainerStyle={styles.tray}
            showsVerticalScrollIndicator={false}
          >
            {trayItems.map((icon) => (
              <TrayItem
                key={icon}
                icon={icon}
                lang={lang}
                onTap={() => addSticker(icon)}
                onDragMove={(px, py) => setGhost({ icon, x: px, y: py })}
                onDrop={(px, py) => {
                  setGhost(null);
                  if (px < 0 || py < 0) return;
                  const f = stageFrame.current;
                  if (px >= f.x && px <= f.x + f.w && py >= f.y && py <= f.y + f.h) {
                    addSticker(icon, { x: (px - f.x) / f.w - 0.045, y: (py - f.y) / f.h - 0.045 * (f.w / f.h) });
                  }
                }}
              />
            ))}
          </ScrollView>
        </View>
      </View>
      {ghost ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: ghost.x - 36, top: ghost.y - 36, width: 72, height: 72, zIndex: 50 }}>
          <Image source={CHARACTER_ICONS?.[ghost.icon] ?? DRESSUP_ICONS[ghost.icon] ?? SPOTIT_ICONS[ghost.icon]} style={{ width: '100%', height: '100%', opacity: 0.85 }} resizeMode="contain" />
        </View>
      ) : null}
      <View style={{ display: 'none' }}>
      </View>
    </GameShell>
  );
}

function TrayItem({ icon, onTap, onDragMove, onDrop, lang = 'en' }: {
  icon: string;
  onTap: () => void;
  onDragMove: (pageX: number, pageY: number) => void;
  onDrop: (pageX: number, pageY: number) => void;
  lang?: Lang;
}) {
  const live = useRef({ onTap, onDragMove, onDrop });
  live.current = { onTap, onDragMove, onDrop };
  const dragHandled = useRef(false);
  const canDrag = useRef(false);
  const [armed, setArmed] = useState(false);

  const responder = useRef<ReturnType<typeof PanResponder.create> | null>(null);
  if (!responder.current) {
    const shouldClaim = (_e: unknown, g: { dx: number; dy: number }) => {
      if (Math.abs(g.dx) > 15 && Math.abs(g.dx) > Math.abs(g.dy)) {
        dragHandled.current = true;
        return true;
      }
      if (canDrag.current && (Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5)) {
        dragHandled.current = true;
        return true;
      }
      return false;
    };

    responder.current = PanResponder.create({
      onStartShouldSetPanResponderCapture: () => {
        dragHandled.current = false;
        canDrag.current = false;
        setArmed(false);
        return false;
      },
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: shouldClaim,
      onMoveShouldSetPanResponderCapture: shouldClaim,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        dragHandled.current = true;
        live.current.onDragMove(e.nativeEvent.pageX, e.nativeEvent.pageY);
      },
      onPanResponderMove: (e) => {
        live.current.onDragMove(e.nativeEvent.pageX, e.nativeEvent.pageY);
      },
      onPanResponderRelease: (e) => {
        setArmed(false);
        canDrag.current = false;
        live.current.onDrop(e.nativeEvent.pageX, e.nativeEvent.pageY);
        setTimeout(() => {
          dragHandled.current = false;
        }, 50);
      },
      onPanResponderTerminate: () => {
        setArmed(false);
        canDrag.current = false;
        live.current.onDrop(-1, -1);
        setTimeout(() => {
          dragHandled.current = false;
        }, 50);
      },
    });
  }
  return (
    <View
      {...responder.current.panHandlers}
      style={[
        styles.trayItem,
        shadows.soft,
        armed && { transform: [{ scale: 1.1 }], borderColor: colors.gold },
      ]}
    >
      <Pressable
        delayLongPress={150}
        onLongPress={() => {
          canDrag.current = true;
          setArmed(true);
        }}
        onPressOut={() => {
          if (canDrag.current && !dragHandled.current) {
            live.current.onTap();
          }
          if (!dragHandled.current) {
            canDrag.current = false;
            setArmed(false);
          }
        }}
        onPress={() => {
          setArmed(false);
          canDrag.current = false;
          if (dragHandled.current) {
            dragHandled.current = false;
            return;
          }
          live.current.onTap();
        }}
        testID={`sticker-tray-${icon}`}
        accessibilityLabel={t(lang, 'sticker.a11yAdd', { icon: stickerLabel(icon, lang) })}
        accessibilityRole="button"
        style={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}
      >
        <Image source={CHARACTER_ICONS?.[icon] ?? DRESSUP_ICONS[icon] ?? SPOTIT_ICONS[icon]} style={{ width: '80%', height: '80%' }} resizeMode="contain" />
      </Pressable>
    </View>
  );
}

const DraggableSticker = React.memo(function DraggableSticker({
  placed, stageW, stageH, onMove, onEditStart, onTransform, pending, magicButton, deleteButton, lang = 'en',
}: {
  placed: Placed;
  stageW: number;
  stageH: number;
  onMove: (key: number, x: number, y: number) => void;
  onEditStart: () => void;
  onTransform: (key: number, size: number, rotation: number) => void;
  pending?: boolean;
  magicButton?: React.ReactNode;
  deleteButton?: React.ReactNode;
  lang?: Lang;
}) {
  const size = placed.size * stageW;
  // Gentle pulse while the model works — visual reassurance that
  // something IS happening during the ~30s wait.
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!pending || prefersReducedMotion()) { pulse.setValue(1); return; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.55, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pending, pulse]);
  // The PanResponder is created ONCE; everything it needs at release time
  // flows through refs so re-renders never rebuild gesture plumbing.
  const live = useRef({ placed, stageW, stageH, onMove, onEditStart, onTransform });
  live.current = { placed, stageW, stageH, onMove, onEditStart, onTransform };
  const pinchStart = useRef<{ t: Touch2; size: number; rotation: number } | null>(null);
  const pan = useRef<Animated.ValueXY | null>(null);
  if (!pan.current) pan.current = new Animated.ValueXY({ x: 0, y: 0 });
  const responder = useRef<ReturnType<typeof PanResponder.create> | null>(null);
  if (!responder.current) {
    responder.current = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) + Math.abs(g.dy) > 4,
      onPanResponderMove: (e, g) => {
        const touches = e.nativeEvent.touches;
        if (touches && touches.length >= 2) {
          // two fingers: pinch to resize, twist to rotate
          const t: Touch2 = { x0: touches[0].pageX, y0: touches[0].pageY, x1: touches[1].pageX, y1: touches[1].pageY };
          const { placed: pl, onTransform: tf } = live.current;
          if (!pinchStart.current) {
            live.current.onEditStart();
            pinchStart.current = { t, size: pl.size, rotation: pl.rotation };
            return;
          }
          const { size, rotation } = pinchTransform(pinchStart.current.t, t, pinchStart.current.size, pinchStart.current.rotation);
          tf(pl.key, size, rotation);
          return;
        }
        if (pinchStart.current) return;
        Animated.event([null, { dx: pan.current!.x, dy: pan.current!.y }], { useNativeDriver: false })(e, g);
      },
      onPanResponderRelease: (_e, g) => {
        const { placed: pl, stageW: w, stageH: h, onMove: mv } = live.current;
        // A gesture can start with a drag and end with a pinch.
        // Commit the translation too, using one pre-gesture snapshot.
        if (Math.abs(g.dx) + Math.abs(g.dy) >= 6) {
          if (!pinchStart.current) live.current.onEditStart();
          const maxX = Math.max(14 / w, 1 - pl.size - 14 / w);
          const maxY = Math.max(14 / h, 1 - pl.size * (w / h));
          mv(pl.key,
             Math.min(maxX, Math.max(14 / w, pl.x + g.dx / w)),
             Math.min(maxY, Math.max(14 / h, pl.y + g.dy / h)));
        }
        pinchStart.current = null;
        pan.current!.setValue({ x: 0, y: 0 });
      },
    });
  }

  return (
    <Animated.View
      {...responder.current.panHandlers}
      testID={`sticker-placed-${placed.key}`}
      accessible={true}
      accessibilityRole="image"
      accessibilityLabel={stickerLabel(placed.icon, lang)}
      style={{
        position: 'absolute',
        left: placed.x * stageW,
        top: placed.y * stageH,
        width: size,
        height: size,
        transform: [...pan.current.getTranslateTransform(), { rotate: `${placed.rotation}deg` }],
      }}
    >
      <Animated.Image
        source={CHARACTER_ICONS?.[placed.icon] ?? DRESSUP_ICONS[placed.icon] ?? SPOTIT_ICONS[placed.icon]}
        style={{ width: '100%', height: '100%', opacity: pulse }}
        resizeMode="contain"
      />
      {magicButton ? (
        <View pointerEvents="box-none" style={styles.magicSlot}>
          {magicButton}
        </View>
      ) : null}
      {deleteButton ? (
        <View pointerEvents="box-none" style={styles.deleteSlot}>
          {deleteButton}
        </View>
      ) : null}
    </Animated.View>
  );
});

// Small tappable ✨ badge that lives in the top-right corner of a
// placed dressup sticker. While pending it swaps to a rotating label
// so the kid sees the magic in flight; a second "adding the magic
// touches…" label kicks in past 30s so the wait doesn't feel dead.
function MagicButton({ stickerKey, pending, disabled, onPress, lang = 'en' }: {
  stickerKey: number;
  pending: boolean;
  disabled: boolean;
  onPress: () => void;
  lang?: Lang;
}) {
  const [long, setLong] = useState(false);
  useEffect(() => {
    if (!pending) { setLong(false); return; }
    const to = setTimeout(() => setLong(true), 30_000);
    return () => clearTimeout(to);
  }, [pending]);
  if (pending) {
    return (
      <View testID={`magic-pending-${stickerKey}`} style={styles.magicPending}>
        <Text style={styles.magicPendingText}>
          {long ? t(lang, 'sticker.magicLong') : t(lang, 'sticker.magicPending')}
        </Text>
      </View>
    );
  }
  return (
    <Pressable
      testID={`magic-btn-${stickerKey}`}
      accessibilityLabel={t(lang, 'sticker.a11yMagic')}
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.magicBtn,
        shadows.soft,
        disabled && { opacity: 0.4 },
        pressed && !disabled && { transform: [{ scale: 0.92 }] },
      ]}
    >
      <Text style={styles.magicBtnText}>✨</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingBottom: 8 },
  wrapLandscape: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  stage: { borderRadius: 22, overflow: 'hidden', backgroundColor: colors.card, borderWidth: 5, borderColor: colors.card },
  trayPanel: { alignItems: 'center', gap: 8, flex: 1, width: '100%', minHeight: 0 },
  trayPanelLandscape: { flex: 1, minWidth: 160, maxWidth: 360, alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  trayScroll: { flex: 1, width: '100%', minHeight: 0 },
  tray: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', maxWidth: 1100 },
  tabRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  tabRowLandscape: { gap: 6 },
  tabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: colors.paper,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: colors.blush,
    paddingVertical: 5,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  tabChipLandscape: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  tabChipOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  tabEmoji: { fontSize: 18 },
  tabLabel: { fontFamily: fonts.displayMed, fontSize: 13, color: colors.inkSoft },
  tabLabelOn: { color: colors.ink },
  trayItem: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: colors.paper,
    borderWidth: 3,
    borderColor: colors.blush,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtn: {
    backgroundColor: colors.gold,
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 14,
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearText: { fontFamily: fonts.display, fontSize: 14, color: colors.ink },
  // A slot anchored to the top-right corner of the sticker that lives
  // OUTSIDE the sticker's PanResponder-active area: pointerEvents="box-none"
  // means drag/pinch keep working on the sticker itself, but the button
  // inside can still receive taps.
  magicSlot: { position: 'absolute', top: -14, right: -14, alignItems: 'flex-end' },
  deleteSlot: { position: 'absolute', top: -14, left: -14, alignItems: 'flex-start' },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.paper,
    borderWidth: 2,
    borderColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnText: {
    fontFamily: fonts.display,
    fontSize: 16,
    color: colors.inkSoft,
    lineHeight: 20,
    textAlign: 'center',
  },
  magicBtn: {
    width: 44,
    height: 44,
    borderRadius: 17,
    backgroundColor: colors.gold,
    borderWidth: 2,
    borderColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  magicBtnText: { fontSize: 16 },
  magicPending: {
    backgroundColor: colors.paper,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.gold,
    paddingHorizontal: 8,
    paddingVertical: 3,
    maxWidth: 180,
  },
  magicPendingText: { fontFamily: fonts.bodyReg, fontSize: 11, color: colors.ink },
  toast: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    backgroundColor: colors.paper,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.blush,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  toastText: { fontFamily: fonts.bodyReg, fontSize: 13, color: colors.ink },
});
