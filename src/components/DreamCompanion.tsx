import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, ImageBackground, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import DreamConstellation, { StarTarget } from './DreamConstellation';
import { canAnimateCompanion, CompanionMood, getCompanionReaction, TOUCH_MOODS } from '../utils/companionMood';
import type { MongiReply } from '../services/MongiReply';
import { useTheme } from '../contexts/ThemeContext';
import { journalSky } from './journalSky';
import MongiSprite from './MongiSprite';

interface Props { children?: React.ReactNode; reply?: MongiReply; count: number | null; starDates?: string; busy: boolean; justSaved: boolean; emotion?: string; focused?: boolean; targets?: readonly StarTarget[]; onOpen?: (id: string) => void }

export default function DreamCompanion({ children, reply, count, starDates = '', busy, justSaved, emotion = '', focused = true, targets, onOpen }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const { colors, theme } = useTheme();
  const day = theme === 'light';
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
      <ImageBackground source={journalSky[theme]} style={{ backgroundColor: colors.background }}
        imageStyle={{ width: '100%', height: '100%' }} accessible={false}>
        <LinearGradient colors={day ? ['#FFF9F4BF', '#FFF9F45C', '#FFF9F400'] : ['#0B1223EC', '#10192E96', '#10192E00']} locations={[0, 0.43, 0.85]}
          start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
        <LinearGradient colors={[colors.background + 'BD', colors.background + '00', colors.background + '00', colors.background]}
          locations={[0, 0.22, 0.61, 0.98]} style={StyleSheet.absoluteFill} />
        {children}
        <View style={[styles.hero, narrow && { minHeight: 108 }, largeText && styles.heroStack]}>
          <View style={[styles.copy, largeText && styles.copyStack]}>
            <Text accessibilityRole="header" style={[styles.title, narrow && { fontSize: 24, lineHeight: 29 }, { color: day ? colors.text : '#FFF3D7' }]}>{reply && justSaved ? '몽이의 한마디' : '어떤 꿈을\n꾸었나요?'}</Text>
            <Text accessibilityLiveRegion="polite" style={[styles.message, narrow && { marginTop: 6 }, { color: day ? '#3D3B57' : '#F4F4FF' }]}>{message}</Text>
          </View>
          <Pressable onPress={greet} accessibilityRole="button" accessibilityLabel={`몽이에게 인사하기. ${reaction.label}`}
            accessibilityHint={reply ? '누르면 꿈에 대한 몽이의 다음 말을 들을 수 있어요' : '누르면 몽이의 표정과 인사가 바뀝니다'}
            style={({ pressed }) => [styles.rabbitButton, narrow && styles.narrowRabbit, pressed && styles.pressed]}>
            <Animated.View pointerEvents="none" style={[styles.glow, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.08, 0.22] }) }]} />
            <Animated.View style={{ transform: [{ translateY: ambient.interpolate({ inputRange: [0, 1], outputRange: [0, lift] }) },
            { rotate: ambient.interpolate({ inputRange: [0, 1], outputRange: [reaction.mood === 'thinking' ? '-3deg' : '-1deg', reaction.mood === 'thinking' ? '3deg' : '1deg'] }) },
            { scale: Animated.multiply(scale, ambient.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] })) }] }}>
              <MongiSprite mood={reaction.mood} compact={narrow} />
            </Animated.View>
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: showConstellation }} aria-expanded={showConstellation}
          accessibilityLabel="나의 꿈 별자리" accessibilityHint={count === null ? undefined : `${count}개의 꿈`}
          onPress={() => setShowConstellation(value => !value)} style={({ pressed }) => [styles.constellationToggle, pressed && styles.pressed]}>
          <Ionicons name="sparkles-outline" size={16} color={colors.accent} aria-hidden />
          <Text style={[styles.constellationLabel, { color: colors.text }]}>나의 꿈 별자리</Text>
          {count !== null && <Text style={[styles.constellationCount, { color: colors.textSecondary }]}>{count}개의 꿈</Text>}
          <Ionicons name={showConstellation ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textSecondary} aria-hidden />
        </Pressable>
      </ImageBackground>
      {showConstellation && <View style={styles.map}><DreamConstellation embedded count={count} starDates={starDates} animate={animated && !busy} targets={targets} onOpen={onOpen} /></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  map: { marginHorizontal: 20 },
  container: { marginHorizontal: -20, marginBottom: 6 },
  hero: { flexDirection: 'row', alignItems: 'center', paddingLeft: 22, paddingRight: 10, gap: 4, minHeight: 142 },
  heroStack: { flexDirection: 'column', alignItems: 'flex-start', paddingHorizontal: 16, paddingVertical: 16 },
  copy: { flex: 1, minWidth: 0 },
  copyStack: { flex: 0, width: '100%' },
  title: { fontSize: 29, lineHeight: 36, fontWeight: '700', letterSpacing: -1 },
  message: { fontSize: 13, lineHeight: 20, marginTop: 9, minHeight: 40 },
  rabbitButton: { width: '43%', minWidth: 96, maxWidth: 180, minHeight: 104, flexShrink: 0, justifyContent: 'center' },
  narrowRabbit: { width: '37%', minWidth: 78 },
  glow: { position: 'absolute', width: 84, height: 84, borderRadius: 42, backgroundColor: '#E8CE96', alignSelf: 'center' },
  pressed: { opacity: 0.75 },
  constellationToggle: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', minHeight: 44, paddingHorizontal: 22, paddingVertical: 10, gap: 7 },
  constellationLabel: { flex: 1, fontSize: 13, lineHeight: 19, fontWeight: '700' },
  constellationCount: { fontSize: 12, lineHeight: 18, fontVariant: ['tabular-nums'] },
});
