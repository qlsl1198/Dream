import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, ImageBackground, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import DreamConstellation, { StarTarget } from './DreamConstellation';
import { canAnimateCompanion, CompanionMood, getCompanionReaction, TOUCH_MOODS } from '../utils/companionMood';
import type { MongiReply } from '../services/MongiReply';
import MongiSprite from './MongiSprite';


interface Props { reply?: MongiReply; count: number | null; starDates?: string; busy: boolean; justSaved: boolean; emotion?: string; focused?: boolean; targets?: readonly StarTarget[]; onOpen?: (id: string) => void }

export default function DreamCompanion({ reply, count, starDates = '', busy, justSaved, emotion = '', focused = true, targets, onOpen }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const narrow = width < 360;
  const largeText = fontScale > 1.4;
  const [showConstellation, setShowConstellation] = useState(false);
  const touches = useRef(0);
  const [interaction, setInteraction] = useState<CompanionMood | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [foreground, setForeground] = useState(AppState.currentState !== 'background' && AppState.currentState !== 'inactive');
  const scale = useRef(new Animated.Value(1)).current;
  const ambient = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const touchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gentle = !!reply && ['fear', 'sadness', 'anger'].includes(emotion);
  const reaction = getCompanionReaction({
    emotion, busy, celebrating: celebrating && !gentle && !interaction,
    interaction: gentle && interaction ? 'comfort' : interaction,
  });
  const message = !busy && reply ? (interaction ? reply.more : reply.message) : reaction.message;
  const animated = canAnimateCompanion(reducedMotion, focused, foreground);
  useEffect(() => {
    if (!justSaved || busy) { setCelebrating(false); return; }
    setCelebrating(true);
    const timer = setTimeout(() => setCelebrating(false), 3800);
    return () => clearTimeout(timer);
  }, [justSaved, busy]);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => { if (active) setReducedMotion(value); }).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReducedMotion);
    const appSubscription = AppState.addEventListener('change', state => setForeground(state === 'active'));
    return () => { active = false; subscription.remove(); appSubscription.remove(); };
  }, []);
  useEffect(() => {
    if (touchTimer.current) clearTimeout(touchTimer.current);
    setInteraction(null);
    return () => { if (touchTimer.current) clearTimeout(touchTimer.current); };
  }, [emotion, busy, focused, foreground, reply]);
  useEffect(() => {
    ambient.stopAnimation(); pulse.stopAnimation(); scale.stopAnimation();
    ambient.setValue(0); pulse.setValue(0); scale.setValue(1);
    if (!animated) return;
    const duration = reaction.mood === 'thinking' ? 1000 : reaction.mood === 'celebrate' ? 550 : 2100;
    const breathing = Animated.loop(Animated.sequence([
      Animated.timing(ambient, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false }),
      Animated.timing(ambient, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false }),
    ]));
    const glow = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1000, useNativeDriver: true, isInteraction: false }),
      Animated.timing(pulse, { toValue: 0, duration: 1000, useNativeDriver: true, isInteraction: false }),
    ]));
    breathing.start(); glow.start();
    return () => { breathing.stop(); glow.stop(); ambient.stopAnimation(); pulse.stopAnimation(); scale.stopAnimation(); };
  }, [animated, reaction.mood, ambient, pulse, scale]);
  useEffect(() => {
    if (!animated || !interaction) return;
    const bounce = Animated.sequence([
      Animated.timing(scale, { toValue: 1.08, duration: 140, useNativeDriver: true, isInteraction: false }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, isInteraction: false }),
    ]);
    bounce.start();
    return () => bounce.stop();
  }, [animated, interaction, scale]);
  const greet = () => {
    setInteraction(TOUCH_MOODS[touches.current++ % TOUCH_MOODS.length]);
    if (touchTimer.current) clearTimeout(touchTimer.current);
    touchTimer.current = setTimeout(() => setInteraction(null), reply ? 6500 : 2400);
  };
  const lift = reaction.mood === 'celebrate' || reaction.mood === 'happy' ? -11 : -5;
  return (
    <View style={styles.container}>
      <ImageBackground source={require('../../assets/dream-world/moon-garden.png')} style={styles.scene} accessible={false}>
        <LinearGradient colors={['#10192EF5', '#10192ED6', '#10192E12']} locations={[0, 0.53, 1]}
          start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
        <View style={[styles.hero, largeText && styles.heroStack]}>
          <View style={[styles.copy, largeText && styles.copyStack]}>
            <Text accessibilityRole="header" style={styles.title}>{reply && justSaved ? '몽이의 한마디' : narrow ? '어떤 꿈을\n꾸었나요?' : '어떤 꿈을 꾸었나요?'}</Text>
            <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text>
          </View>
          <Pressable onPress={greet} accessibilityRole="button" accessibilityLabel={`몽이에게 인사하기. ${reaction.label}`}
            accessibilityHint={reply ? '누르면 꿈에 대한 몽이의 다음 말을 들을 수 있어요' : '누르면 몽이의 표정과 인사가 바뀝니다'}
            style={({ pressed }) => [styles.rabbitButton, narrow && styles.narrowRabbit, pressed && styles.pressed]}>
            <Animated.View pointerEvents="none" style={[styles.glow, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.08, 0.22] }) }]} />
            <Animated.View style={{ transform: [{ translateY: ambient.interpolate({ inputRange: [0, 1], outputRange: [0, lift] }) },
            { rotate: ambient.interpolate({ inputRange: [0, 1], outputRange: [reaction.mood === 'thinking' ? '-3deg' : '-1deg', reaction.mood === 'thinking' ? '3deg' : '1deg'] }) },
            { scale: Animated.multiply(scale, ambient.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] })) }] }}>
              <MongiSprite mood={reaction.mood} compact />
            </Animated.View>
            <Text style={styles.rabbitName}>몽이</Text>
          </Pressable>
        </View>
      </ImageBackground>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: showConstellation }} aria-expanded={showConstellation}
        accessibilityLabel="나의 꿈 별자리" accessibilityHint={count === null ? undefined : `${count}개의 꿈`}
        onPress={() => setShowConstellation(value => !value)} style={({ pressed }) => [styles.constellationToggle, pressed && styles.pressed]}>
        <Ionicons name="sparkles-outline" size={16} color="#EBD09A" aria-hidden />
        <Text style={styles.constellationLabel}>나의 꿈 별자리</Text>
        {count !== null && <Text style={styles.constellationCount}>꿈 {count}개</Text>}
        <Ionicons name={showConstellation ? 'chevron-up' : 'chevron-down'} size={16} color="#DBC8AA" aria-hidden />
      </Pressable>
      {showConstellation && <DreamConstellation count={count} starDates={starDates} animate={animated && !busy} targets={targets} onOpen={onOpen} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 12, borderRadius: 20, overflow: 'hidden', backgroundColor: '#111C31', borderWidth: 1, borderColor: '#30415B' },
  scene: { backgroundColor: '#172641', overflow: 'hidden' },
  hero: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 8, paddingVertical: 10, gap: 4, minHeight: 136 },
  heroStack: { flexDirection: 'column', alignItems: 'flex-start', paddingHorizontal: 16, paddingVertical: 16 },
  copy: { flex: 1, minWidth: 0 },
  copyStack: { flex: 0, width: '100%' },
  title: { color: '#FFF3D7', fontSize: 23, lineHeight: 30, fontWeight: '800', letterSpacing: -0.65 },
  message: { color: '#E5EAF5', fontSize: 13, lineHeight: 21, marginTop: 7 },
  rabbitButton: { width: '37%', minWidth: 96, maxWidth: 142, minHeight: 104, flexShrink: 0, justifyContent: 'center' },
  narrowRabbit: { width: '34%', minWidth: 78 },
  glow: { position: 'absolute', width: 84, height: 84, borderRadius: 42, backgroundColor: '#E8CE96', alignSelf: 'center' },
  pressed: { opacity: 0.75 },
  constellationToggle: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', minHeight: 48, paddingHorizontal: 16, paddingVertical: 9, gap: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#3A4760' },
  rabbitName: { color: '#FFF3D7', textAlign: 'center', fontSize: 11, fontWeight: '700', marginTop: -4 },
  constellationLabel: { flex: 1, color: '#F3E7CF', fontSize: 13, lineHeight: 19, fontWeight: '700' },
  constellationCount: { color: '#BFCDE2', fontSize: 12, lineHeight: 18, fontVariant: ['tabular-nums'] },
});
