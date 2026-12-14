import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, ImageBackground, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import DreamConstellation, { StarTarget } from './DreamConstellation';
import { canAnimateCompanion, CompanionMood, getCompanionReaction, TOUCH_MOODS } from '../utils/companionMood';
import MongiSprite from './MongiSprite';


interface Props { children?: React.ReactNode; count: number | null; starDates?: string; busy: boolean; justSaved: boolean; emotion?: string; focused?: boolean; targets?: readonly StarTarget[]; onOpen?: (id: string) => void }

export default function DreamCompanion({ children, count, starDates = '', busy, justSaved, emotion = '', focused = true, targets, onOpen }: Props) {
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
  const reaction = getCompanionReaction({ emotion, busy, celebrating, interaction });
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
  }, [emotion, busy, focused, foreground]);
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
    touchTimer.current = setTimeout(() => setInteraction(null), 2400);
  };
  const lift = reaction.mood === 'celebrate' || reaction.mood === 'happy' ? -11 : -5;
  return (
    <View style={styles.container}>
      <ImageBackground source={require('../../assets/dream-world/moon-lake.png')} style={styles.scene}
        imageStyle={{ width: '100%', height: '100%' }} accessible={false}>
        <LinearGradient colors={['#0B1223EC', '#10192E96', '#10192E00']} locations={[0, 0.43, 0.85]}
          start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
        <LinearGradient colors={['#0B1223D9', '#0B122300', '#0B122300', '#0B1223']}
          locations={[0, 0.28, 0.6, 1]} style={StyleSheet.absoluteFill} />
        {children}
        <View style={[styles.hero, largeText && styles.heroStack]}>
          <View style={[styles.copy, largeText && styles.copyStack]}>
            <Text accessibilityRole="header" style={styles.title}>{'어떤 꿈을\n꾸었나요?'}</Text>
            <Text accessibilityLiveRegion="polite" style={styles.message}>{reaction.message}</Text>
          </View>
          <Pressable onPress={greet} accessibilityRole="button" accessibilityLabel={`몽이에게 인사하기. ${reaction.label}`}
            accessibilityHint="누르면 몽이의 표정과 인사가 바뀝니다"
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
          <Ionicons name="sparkles-outline" size={16} color="#EBD09A" aria-hidden />
          <Text style={styles.constellationLabel}>나의 꿈 별자리</Text>
          {count !== null && <Text style={styles.constellationCount}>꿈 {count}개</Text>}
          <Ionicons name={showConstellation ? 'chevron-up' : 'chevron-down'} size={16} color="#DBC8AA" aria-hidden />
        </Pressable>
      </ImageBackground>
      {showConstellation && <DreamConstellation count={count} starDates={starDates} animate={animated && !busy} targets={targets} onOpen={onOpen} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginHorizontal: -20, marginBottom: 10, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, overflow: 'hidden', backgroundColor: '#0B1223' },
  scene: { backgroundColor: '#172641' },
  hero: { flexDirection: 'row', alignItems: 'center', paddingLeft: 22, paddingRight: 10, gap: 4, minHeight: 142 },
  heroStack: { flexDirection: 'column', alignItems: 'flex-start', paddingHorizontal: 16, paddingVertical: 16 },
  copy: { flex: 1, minWidth: 0 },
  copyStack: { flex: 0, width: '100%' },
  title: { color: '#FFF3D7', fontSize: 28, lineHeight: 35, fontWeight: '700', letterSpacing: -1 },
  message: { color: '#F4F4FF', fontSize: 13, lineHeight: 20, marginTop: 9, minHeight: 40 },
  rabbitButton: { width: '43%', minWidth: 96, maxWidth: 180, minHeight: 104, flexShrink: 0, justifyContent: 'center' },
  narrowRabbit: { width: '37%', minWidth: 78 },
  glow: { position: 'absolute', width: 84, height: 84, borderRadius: 42, backgroundColor: '#E8CE96', alignSelf: 'center' },
  pressed: { opacity: 0.75 },
  constellationToggle: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', minHeight: 46, paddingHorizontal: 22, paddingVertical: 10, gap: 8 },
  constellationLabel: { flex: 1, color: '#F3E7CF', fontSize: 13, lineHeight: 19, fontWeight: '700' },
  constellationCount: { color: '#BFCDE2', fontSize: 12, lineHeight: 18, fontVariant: ['tabular-nums'] },
});
