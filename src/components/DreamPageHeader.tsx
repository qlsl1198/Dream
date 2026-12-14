import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { dreamLayout } from '../constants/DreamDesign';

export default function DreamPageHeader({ title, subtitle, artwork }: { title: string; subtitle: string; artwork?: React.ReactNode }) {
  const { colors } = useTheme();
  return <View style={[dreamLayout.column, styles.header]}>
    <View style={{ flex: 1 }}>
      <Text accessibilityRole="header" style={[dreamLayout.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
    </View>
    {artwork}
  </View>;
}

export function DreamEmptyState({ title, description, action }: {
  title: string;
  description: string;
  action?: { label: string; onPress: () => void };
}) {
  const { colors } = useTheme();
  return <View style={styles.empty}>
    <Image source={require('../../assets/dream-world/mongi.png')} resizeMode="contain" style={styles.rabbit} accessible={false} />
    <Text accessibilityRole="header" style={[styles.emptyTitle, { color: colors.text }]}>{title}</Text>
    <Text style={[styles.description, { color: colors.textSecondary }]}>{description}</Text>
    {action && <Pressable accessibilityRole="button" onPress={action.onPress}
      style={({ pressed }) => [styles.action, { borderColor: colors.accent, backgroundColor: colors.accent }, pressed && { opacity: 0.75 }]}>
      <Text style={{ color: colors.onAccent, fontSize: 14, fontWeight: '700' }}>{action.label}</Text>
    </Pressable>}
  </View>;
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 24, paddingTop: 18, paddingBottom: 18 },
  subtitle: { fontSize: 14, lineHeight: 22, marginTop: 6 },
  empty: { alignItems: 'center', paddingHorizontal: 32, paddingVertical: 32 },
  rabbit: { width: 112, height: 112, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  action: { marginTop: 18, minHeight: 44, justifyContent: 'center', borderRadius: 12, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 8 },
  description: { fontSize: 14, lineHeight: 23, textAlign: 'center', marginTop: 10 },
});
