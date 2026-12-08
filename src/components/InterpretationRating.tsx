import React, { useRef, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { FeedbackService } from '../services/FeedbackService';

interface Props {
  dreamId: string;
  interpretedAt?: string;
}

export default function InterpretationRating({ dreamId, interpretedAt }: Props) {
  const { colors } = useTheme();
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);

  const rate = async (helpful: boolean) => {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      await FeedbackService.saveInterpretationFeedback({
        dreamId,
        interpretedAt,
        isAccurate: helpful,
        helpfulness: helpful ? 5 : 1,
        timestamp: new Date().toISOString(),
      });
      Alert.alert('평가를 기록했어요', '기기에 저장한 평가를 비슷한 꿈을 해석할 때 참고해요.');
    } catch {
      Alert.alert('평가를 저장하지 못했어요', '기록에서 현재 해석을 열고 다시 시도해 주세요.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  return (
    <View style={styles.rating}>
      <Text style={{ color: colors.text }}>해석이 도움이 되었나요?</Text>
      <View style={styles.buttons}>
        {[true, false].map(helpful => (
          <TouchableOpacity
            key={String(helpful)}
            accessibilityRole="button"
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={() => rate(helpful)}
            style={[styles.button, { borderColor: colors.border }]}
          >
            <Text style={{ color: colors.text, fontWeight: '600' }}>{helpful ? '도움됐어요' : '별로예요'}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rating: { alignItems: 'center', gap: 8, marginVertical: 12 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
  button: { minHeight: 44, borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center' },
});
