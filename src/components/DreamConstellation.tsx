import React, { memo, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { CONSTELLATION_STAR_FIELD, constellationLine, constellationMotionMode, getConstellationMap, todayStarMask } from '../utils/constellation';
import { useTheme } from '../contexts/ThemeContext';
import { localDateKey } from '../utils/dreamHelpers';

const HEIGHT = 138;

export interface StarTarget { id: string; date: string; content: string }
function DreamConstellation({ count, starDates = '', animate = false, chapter, targets, onOpen }: {
  count: number | null; starDates?: string; animate?: boolean; chapter?: number;
  targets?: readonly StarTarget[]; onOpen?: (id: string) => void;
}) {
  const { colors, theme } = useTheme();
  const day = theme === 'light';
  const [width, setWidth] = useState(0);
  const [today, setToday] = useState(localDateKey);
  const lights = useRef(Array.from({ length: 6 }, () => new Animated.Value(0))).current;
  const map = getConstellationMap(count, chapter);
  const loading = count === null;
  const maskKey = todayStarMask(starDates, today).map(Boolean).map(Number).join('');
  const mode = constellationMotionMode(animate && !loading, map.complete, [...maskKey].map(v => v === '1'));
  useEffect(() => {
    if (!animate) return;
    setToday(localDateKey());
    const timer = setInterval(() => setToday(localDateKey()), 60000);
    return () => clearInterval(timer);
  }, [animate]);
  useEffect(() => {
    lights.forEach(light => { light.stopAnimation(); light.setValue(0); });
    if (mode === 'still') return;
    const rise = (light: Animated.Value, toValue: number, duration: number) => Animated.timing(light, {
      toValue, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false,
    });
    const flash = (light: Animated.Value) => Animated.sequence([rise(light, 1, 420), rise(light, 0, 620)]);
    const animation = mode === 'complete'
      ? Animated.loop(Animated.sequence([
        Animated.delay(500),
        ...lights.map(flash),
        Animated.parallel(lights.map(flash)),
        Animated.delay(1800),
      ]))
      : Animated.parallel(lights.map((light, i) => maskKey[i] === '1'
        ? Animated.sequence([Animated.delay(i * 160), Animated.loop(Animated.sequence([rise(light, 1, 850), rise(light, 0, 1050), Animated.delay(350)]))])
        : Animated.delay(0)));
    animation.start();
    return () => { animation.stop(); lights.forEach(light => { light.stopAnimation(); light.setValue(0); }); };
  }, [mode, maskKey, lights]);
  return <View style={[styles.container, { backgroundColor: day ? '#EFEDF9' : '#0E1426', borderColor: colors.border }]}>
    <View style={styles.header}>
      <View style={styles.heading}><Text style={[styles.title, { color: colors.textSecondary }]}>나의 꿈 별자리</Text><Text style={[styles.name, { color: colors.text }]}>{loading ? '별빛을 불러오는 중' : map.name}</Text></View>
      <Text style={[styles.counterText, { color: colors.accent }]}>{loading ? '— / 6' : `${map.lit} / 6`}</Text>
    </View>
    <View style={styles.sky} onLayout={event => setWidth(Math.max(0, event.nativeEvent.layout.width - 36))}>
      {CONSTELLATION_STAR_FIELD.map((star, i) => <View key={`dust-${i}`} style={[styles.dust, { backgroundColor: day ? colors.accent : colors.text, left: `${star.x}%`, top: `${star.y}%`, width: star.size, height: star.size, opacity: star.opacity }]} />)}
      <View style={styles.map}>
        {width > 0 && map.points.slice(0, -1).map((point, i) => {
          const line = constellationLine(point, map.points[i + 1], width, HEIGHT);
          const lit = !loading && i + 1 < map.lit;
          return <View key={`line-${i}`} style={[styles.line, { left: line.left, top: line.top, width: line.width, backgroundColor: day ? (lit ? '#8572BC' : '#CCC7E3') : (lit ? '#9ABAD16B' : '#7193AE38'), height: 1, transform: [{ rotate: `${line.angle}rad` }] }]} />;
        })}
        {map.points.map(([x, y], i) => {
          const lit = !loading && i < map.lit;
          const target = lit ? targets?.[i] : undefined;
          return <Pressable key={target?.id ?? `star-${i}`} style={[styles.node, { left: `${x}%`, top: `${y}%` }]}
            disabled={!target || !onOpen}
            accessible={!!target && !!onOpen}
            accessibilityRole={target ? 'button' : undefined}
            accessibilityLabel={target ? `${target.date} 꿈: ${target.content.slice(0, 45)}` : undefined}
            onPress={() => { if (target) onOpen?.(target.id); }}>
            {lit ? <Animated.View style={[styles.light, {
              opacity: lights[i].interpolate({ inputRange: [0, 1], outputRange: [mode === 'complete' || (mode === 'today' && maskKey[i] === '1') ? 0.3 : 1, 1] }),
              transform: [{ scale: lights[i].interpolate({ inputRange: [0, 1], outputRange: [1, 1.24] }) }],
            }]}>
              <Animated.View style={[styles.halo, day && styles.dayHalo, { opacity: lights[i].interpolate({ inputRange: [0, 1], outputRange: [0.12, 0.4] }) }]} />
              <View style={[styles.ray, styles.rayHorizontal]} /><View style={[styles.ray, styles.rayVertical]} />
              <View style={[styles.core, day && styles.dayCore, { width: i === map.lit - 1 ? 4 : 3, height: i === map.lit - 1 ? 4 : 3 }]} />
            </Animated.View> : <View style={[styles.unlit, day && { backgroundColor: colors.accent }]} />}
          </Pressable>;
        })}
      </View>
    </View>
    <View style={styles.footerRow}><Text style={[styles.total, { color: colors.text }]}>{loading ? '기록은 이 기기 안에 머물러요' : `${map.total}개의 꿈 · ${map.completed}개 완성`}</Text><Text style={[styles.chapter, { color: colors.textSecondary }]}>{map.chapter}번째 별자리</Text></View>
    <Text style={[styles.hint, { color: colors.textSecondary }]}>{targets?.length && onOpen ? '빛나는 별을 눌러 그날의 꿈을 다시 읽어요.' : loading ? '꿈 한 조각이 작은 별이 돼요.' : map.complete ? '별자리를 완성했어요! 다음 꿈은 새로운 별의 시작이에요.' : `꿈 ${6 - map.lit}개를 더 모으면 이 별자리가 완성돼요.`}</Text>
  </View>;
}
export default memo(DreamConstellation);

const styles = StyleSheet.create({
  container: { marginBottom: 18, padding: 18, borderRadius: 22, borderWidth: 1, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heading: { flex: 1 }, title: { fontSize: 12, fontWeight: '600' },
  name: { fontSize: 16, lineHeight: 23, fontWeight: '600', marginTop: 5 },
  counterText: { fontSize: 12, fontWeight: '500', letterSpacing: 1 },
  sky: { height: HEIGHT + 24, width: '100%', maxWidth: 420, alignSelf: 'center', marginVertical: 6, overflow: 'hidden' },
  map: { position: 'absolute', left: 18, right: 18, top: 12, height: HEIGHT },
  dust: { position: 'absolute', borderRadius: 2 },
  line: { position: 'absolute' },
  node: { position: 'absolute', width: 44, height: 44, marginLeft: -22, marginTop: -22, justifyContent: 'center', alignItems: 'center' },
  halo: { position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: '#C7DFFF', boxShadow: '0 0 9px 5px rgba(153, 195, 255, 0.32)' },
  light: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  core: { borderRadius: 3, backgroundColor: '#F4F8FF', boxShadow: '0 0 4px 1px rgba(219, 237, 255, 0.9)' },
  dayHalo: { backgroundColor: '#9883EA', boxShadow: '0 0 10px 6px rgba(133, 101, 221, 0.3)' },
  dayCore: { backgroundColor: '#4E367E', boxShadow: '0 0 3px 2px rgba(136, 104, 213, 0.5)' },
  ray: { position: 'absolute', backgroundColor: '#D7E9FF', opacity: 0.2 },
  rayHorizontal: { width: 15, height: 0.5 }, rayVertical: { width: 0.5, height: 15 },
  unlit: { width: 3, height: 3, borderRadius: 2, backgroundColor: '#8191AA', opacity: 0.45 },
  footerRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 5 },
  total: { fontSize: 12, lineHeight: 16 }, chapter: { fontSize: 12, lineHeight: 16 },
  hint: { fontSize: 12, lineHeight: 18, marginTop: 7 },
});
