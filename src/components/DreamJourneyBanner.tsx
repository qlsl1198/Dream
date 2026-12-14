import React from 'react';
import { Image, ImageBackground, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../contexts/ThemeContext';
import { journalSky } from './journalSky';
import { getConstellationProgress } from '../utils/dreamWorld';

export default function DreamJourneyBanner({ count }: { count: number }) {
  const { theme, colors } = useTheme();
  const progress = getConstellationProgress(count);
  return <ImageBackground source={journalSky[theme]} style={[styles.banner, { backgroundColor: colors.background }]} imageStyle={styles.art}>
    <LinearGradient colors={theme === 'light' ? ['#FAF9FC20', '#FAF9FCF5'] : ['#0B142620', '#0B1426E8']} style={styles.content}>
      <View style={styles.copy}>
        <Text style={[styles.title, { color: colors.text }]}>꿈이 모여 별자리가 돼요</Text>
        <Text style={[styles.text, { color: colors.accent }]}>{progress.total}개의 꿈 · {progress.completed}개의 별자리</Text>
        <Text style={[styles.caption, { color: colors.textSecondary }]}>나의 속도로, 한 조각씩.</Text>
      </View>
      <Image source={require('../../assets/dream-world/mongi.png')} style={styles.rabbit} resizeMode="contain" accessible={false} />
    </LinearGradient>
  </ImageBackground>;
}
const styles = StyleSheet.create({
  banner: { minHeight: 176, marginBottom: 20, borderRadius: 22, overflow: 'hidden' },
  art: { width: '100%', height: '100%', borderRadius: 22 },
  content: { minHeight: 176, padding: 20, flexDirection: 'row', alignItems: 'flex-end' },
  copy: { flex: 1, paddingBottom: 6 },
  title: { fontSize: 18, lineHeight: 26, fontWeight: '700' },
  text: { fontSize: 13, lineHeight: 21, marginTop: 8 },
  caption: { fontSize: 12, lineHeight: 20, marginTop: 5 },
  rabbit: { width: '30%', maxWidth: 120, height: 120, marginLeft: 8 },
});
