import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Keyboard,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useCallback } from 'react';
import DreamCompanion from '../components/DreamCompanion';
import { getConstellationRecords } from '../utils/constellation';
import DreamDetailModal from './DreamDetailModal';
import EmotionIcon from '../components/EmotionIcon';
import DreamSceneCard from '../components/DreamSceneCard';
import DreamEvidence from '../components/DreamEvidence';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { decodeDraft, encodeDraft } from '../services/DreamDraft';
import { withStorageLock } from '../services/StorageQueue';
import { dreamLayout } from '../constants/DreamDesign';
import { useTheme } from '../contexts/ThemeContext';
import { DreamStorage, DreamRecord } from '../services/DreamStorage';
import InterpretationRating from '../components/InterpretationRating';
import { LocalAIService } from '../services/LocalAIService';
import { StreakService, StreakInfo } from '../services/StreakService';
import MongiSprite from '../components/MongiSprite';
import { getCompanionReaction } from '../utils/companionMood';
import { getMongiReply, type MongiReply } from '../services/MongiReply';
import { dreamInterpreter, DreamAnalysisResult } from '../services/DreamInterpreter';
import { APP_CONFIG, DREAM_TYPES, DreamTypeKey, EMOTIONS } from '../constants/AppConfig';
import { formatFullDate, localDateKey } from '../utils/dreamHelpers';


const moodTint = {
  dark: {
    joy: '#FFD47C', sadness: '#97CAFF', fear: '#C1ACFF',
    anger: '#FF9E91', surprise: '#F4AFD8', neutral: '#90DFCC',
  },
  light: {
    joy: '#976516', sadness: '#336BA1', fear: '#66549E',
    anger: '#AD4438', surprise: '#994D78', neutral: '#226F60',
  },
};

export default function HomeScreen() {
  const { colors, theme } = useTheme();
  const [showPrivacy, setShowPrivacy] = useState(false);
  const focused = useIsFocused();
  const { width, fontScale } = useWindowDimensions();
  const stackedControls = width < 320 || fontScale > (width < 360 ? 1.05 : 1.2);
  const compact = width < 360 && !stackedControls;
  const scrollRef = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);
  const scrollToResult = useRef(false);
  const [dreamContent, setDreamContent] = useState('');
  const [draftReady, setDraftReady] = useState(false);
  const [morningMode, setMorningMode] = useState(false);
  const [closingFragment, setClosingFragment] = useState(false);
  const fragmentLock = useRef(false);
  const [emotion, setEmotion] = useState('');
  const [dreamType, setDreamType] = useState<DreamTypeKey>('normal');
  const [vividness, setVividness] = useState(5);
  const [sleepQuality, setSleepQuality] = useState(5);
  const [tagsInput, setTagsInput] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [operation, setOperation] = useState<'save' | 'interpret' | null>(null);
  const isAnalyzing = operation !== null;
  const [savedId, setSavedId] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<DreamAnalysisResult | null>(null);
  const [ratedDream, setRatedDream] = useState<Pick<DreamRecord, 'id' | 'interpretedAt'> | null>(null);
  const [dreams, setDreams] = useState<DreamRecord[] | null>(null);
  const [openedDreamId, setOpenedDreamId] = useState<string | null>(null);
  const stars = useMemo(() => getConstellationRecords(dreams ?? []), [dreams]);
  const starDates = stars.map(dream => dream.createdAt || dream.date).join('|');
  const refreshDreams = () => { void DreamStorage.getDreams().then(setDreams).catch(() => setDreams(null)); };
  const [resultScene, setResultScene] = useState<{ content: string; emotion: string; symbols: string[] } | null>(null);
  const [hasLocalAI, setHasLocalAI] = useState<boolean | null>(null);
  const [aiStatus, setAIStatus] = useState('온디바이스 AI 확인 중');
  const busy = useRef(false);
  const [streak, setStreak] = useState<StreakInfo | null>(null);
  const [inputFocused, setInputFocused] = useState(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    setDraftReady(false);
    withStorageLock(() => AsyncStorage.getItem('dream_draft')).then(value => {
      const draft = decodeDraft(value);
      if (active) {
        setDreamContent(draft.content); setEmotion(draft.emotion); setDreamType(draft.dreamType);
        setVividness(draft.vividness); setSleepQuality(draft.sleepQuality); setTagsInput(draft.tagsInput);
        setDraftReady(true);
      }
    }).catch(() => {
      if (active) Alert.alert('임시 기록을 불러오지 못했어요');
    });
    return () => { active = false; };
  }, []));

  const changeDraft = (value: string) => {
    if (savedId) {
      setSavedId(null);
      setAnalysisResult(null);
      setResultScene(null);
      setRatedDream(null);
    }
    setDreamContent(value);
    if (value.trim() && savedId) {
      setSavedId(null);
      setShowPrivacy(false);
      setAnalysisResult(null);
      setResultScene(null);
      setRatedDream(null);
    }
  };
  const persistDraft = useCallback(() => {
    const serialized = encodeDraft({ content: dreamContent, emotion, dreamType, vividness, sleepQuality, tagsInput });
    return withStorageLock(() => AsyncStorage.setItem('dream_draft', serialized));
  }, [dreamContent, emotion, dreamType, vividness, sleepQuality, tagsInput]);
  useEffect(() => {
    if (!draftReady || !focused || isAnalyzing) return;
    void persistDraft()
      .catch(() => Alert.alert('임시 저장 실패', '입력 내용은 화면에 남아 있어요.'));
  }, [draftReady, focused, isAnalyzing, persistDraft]);

  const closeMorningFragment = async () => {
    if (!draftReady || fragmentLock.current) return;
    fragmentLock.current = true;
    setClosingFragment(true);
    try {
      await persistDraft();
      Keyboard.dismiss();
      setMorningMode(false);
    } catch {
      Alert.alert('임시 저장 실패', '입력 내용은 그대로 남아 있어요. 다시 시도해 주세요.');
    } finally {
      fragmentLock.current = false;
      setClosingFragment(false);
    }
  };

  useFocusEffect(useCallback(() => {
    let active = true;
    DreamStorage.getDreams().then(records => { if (active) setDreams(records); })
      .catch(() => { if (active) setDreams(null); });
    return () => { active = false; };
  }, []));

  useEffect(() => {
    // The system model runs on this iPhone; no server connection is made.
    void checkLocalAIStatus();
    StreakService.getStreakInfo().then(setStreak).catch(() => setStreak(null));
  }, []);

  const checkLocalAIStatus = async (): Promise<boolean> => {
    const status = await LocalAIService.getStatus();
    setAIStatus(status.message);
    setHasLocalAI(status.available);
    return status.available;
  };

  const handleAnalyzeDream = async () => {
    if (busy.current || !draftReady) return;
    busy.current = true;
    Keyboard.dismiss();
    setOperation('interpret');
    setAnalysisResult(null);
    setResultScene(null);
    setSavedId(null);

    try {
      const available = await checkLocalAIStatus();
      const result = await dreamInterpreter.analyzeDream(dreamContent, emotion, !available);
      scrollToResult.current = true;
      await saveAndShowResult(result);
    } catch (error) {
      scrollToResult.current = false;
      console.error('꿈 해석 오류:', error);
      Alert.alert('해석하지 못했어요', '입력 내용은 남아 있어요. 다시 시도하거나 꿈만 저장해 보세요.');
    } finally {
      busy.current = false;
      setOperation(null);
    }
  };

  const saveAndShowResult = async (result?: DreamAnalysisResult) => {
    const now = new Date();
    const dreamId = `${now.getTime()}`;
    const tags = tagsInput.split(',').map((tag) => tag.trim()).filter(Boolean).slice(0, 10);
    const record: DreamRecord = {
      id: dreamId,
      content: dreamContent.trim(),
      emotion,
      interpretation: result?.interpretation ?? '',
      interpretedAt: result ? now.toISOString() : undefined,
      date: localDateKey(now),
      createdAt: now.toISOString(),
      confidence: result?.confidence ?? 0,
      recommendations: result?.recommendations,
      themes: result?.themes,
      matchedSymbols: result?.matchedSymbols,
      vividness,
      sleepQuality,
      dreamType,
      tags,
    };
    await DreamStorage.saveDream(record, true);
    setVividness(5);
    setSleepQuality(5);
    setDreamType('normal');
    setResultScene(result ? { content: record.content, emotion, symbols: result.matchedSymbols } : null);
    refreshDreams();
    setRatedDream(result ? { id: record.id, interpretedAt: record.interpretedAt } : null);
    setShowPrivacy(!!result);
    setAnalysisResult(result ?? null);
    setSavedId(record.id);
    setDreamContent('');
    setEmotion('');
    setTagsInput('');
    setShowAdvanced(false);
    StreakService.getStreakInfo().then(setStreak).catch(() => {});
  };

  const handleQuickSave = async () => {
    if (busy.current || !draftReady || !dreamContent.trim()) return;
    busy.current = true;
    Keyboard.dismiss();
    setOperation('save');
    setSavedId(null);
    try {
      await saveAndShowResult();
    } catch {
      Alert.alert('저장하지 못했어요', '입력 내용은 그대로 남아 있어요. 다시 시도해 주세요.');
    } finally {
      busy.current = false;
      setOperation(null);
    }
  };

  const ScorePicker = ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: number;
    onChange: (n: number) => void;
  }) => (
    <View style={styles.scoreBlock}>
      <Text style={[styles.scoreLabel, { color: colors.text }]}>
        {label} · {value}/10
      </Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.scoreRow}>
        {[2, 4, 6, 8, 10].map((n) => (
          <TouchableOpacity
            key={n}
            accessibilityRole="radio"
            accessibilityLabel={`${label} ${n}점`}
            accessibilityState={{ checked: value === n }}
            aria-checked={value === n}
            style={[
              styles.scoreChip,
              {
                backgroundColor: value === n ? colors.accent : colors.surface,
                borderColor: value === n ? colors.accent : colors.border,
              },
            ]}
            onPress={() => onChange(n)}
          >
            <Text style={{ color: value === n ? colors.onAccent : colors.text, fontWeight: '600', fontSize: 12 }}>{n}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const canSave = draftReady && !isAnalyzing && dreamContent.trim().length > 0;
  const canInterpret = canSave && dreamContent.trim().length >= APP_CONFIG.minDreamLength;
  const savedDream = dreams?.find(dream => dream.id === savedId);
  const [preview, setPreview] = useState<{ content: string; emotion: string; reply?: MongiReply }>();
  useEffect(() => {
    if (!draftReady || !focused || morningMode || isAnalyzing || !dreamContent.trim()) {
      setPreview(undefined);
      return;
    }
    const timer = setTimeout(() => {
      setPreview({ content: dreamContent, emotion, reply: getMongiReply(dreamContent, emotion) });
    }, 650);
    return () => clearTimeout(timer);
  }, [dreamContent, emotion, focused, morningMode, draftReady, isAnalyzing]);

  const savedReply = useMemo(() => {
    if (!savedDream) return;
    const context = savedDream.content === resultScene?.content && savedDream.emotion === resultScene.emotion &&
      savedDream.interpretedAt === ratedDream?.interpretedAt
      ? analysisResult?.mongi : undefined;
    return getMongiReply(savedDream.content, savedDream.emotion, context);
  }, [savedDream, resultScene, ratedDream, analysisResult]);
  // Keep the full interpretation in the album, but show a shared question just once here.
  const interpretation = analysisResult && savedReply?.originalQuestion
    ? analysisResult.interpretation.replace(`\n\n기록을 이어갈 질문\n${savedReply.originalQuestion}`, '')
    : analysisResult?.interpretation;
  const showingSaved = !dreamContent && !emotion && !!savedDream;
  const reply = showingSaved ? savedReply
    : preview?.content === dreamContent && preview.emotion === emotion ? preview.reply : undefined;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}>
        <View style={[dreamLayout.body, styles.page]}>
          {!morningMode && <DreamCompanion count={dreams?.length ?? null} starDates={starDates} targets={stars} onOpen={setOpenedDreamId}
            busy={operation === 'interpret'} justSaved={savedId !== null} reply={reply} emotion={showingSaved ? savedDream.emotion : emotion} focused={focused && !openedDreamId}>
            <View style={[styles.topHeader, compact && { minHeight: 44 }]}>
              <View style={styles.wordmark}>
                <Ionicons name="moon" size={17} color={colors.accent} aria-hidden />
                <Text style={[styles.brand, { color: colors.text }]}>{APP_CONFIG.name}</Text>
              </View>
              {streak && streak.currentStreak > 0 ? (
                <View style={[styles.streakBadge, { backgroundColor: colors.background + '9C' }]}>
                  <Ionicons name="flame-outline" size={15} color={colors.accent} aria-hidden />
                  <Text style={[styles.streakText, { color: colors.text }]}>연속 {streak.currentStreak}일</Text>
                </View>
              ) : (
                <Text style={[styles.journalDate, { color: colors.textSecondary }]}>{formatFullDate(localDateKey(new Date()))}</Text>
              )}
            </View>
          </DreamCompanion>}

          <View style={styles.editorHeader}>
            <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>{morningMode ? '기억나는 한 조각' : '오늘의 꿈'}</Text>
            {!morningMode && <Pressable accessibilityRole="button" accessibilityLabel="몽이의 아침 한 조각"
              disabled={!draftReady || isAnalyzing} onPress={() => { setMorningMode(true); inputRef.current?.focus(); }}
              style={({ pressed }) => [styles.fragmentLink, pressed && styles.pressed]}>
              <Ionicons name="sunny-outline" size={17} color={colors.accent} />
              <Text style={[styles.controlText, { color: colors.accent }]}>아침 한 조각</Text>
            </Pressable>}
          </View>
          {morningMode && <Text style={[styles.fragmentHint, { color: colors.textSecondary }]}>기억나는 장면이나 단어를 기기에 임시 저장해요.</Text>}

          <View style={[styles.editor, { borderColor: inputFocused ? colors.accent : colors.inputBorder, backgroundColor: colors.inputBackground }, theme === 'light' && styles.paper]}>
          <TextInput
            ref={inputRef}
            style={[styles.dreamInput, compact && { minHeight: 84 }, { color: colors.text }]}
            placeholder={morningMode ? '예: 빨간 우산' : '어디에서, 누구와 함께 있었나요?'}
            placeholderTextColor={colors.textSecondary}
            selectionColor={colors.accent}
            onFocus={() => setInputFocused(true)}
            onBlur={() => setInputFocused(false)}
            value={dreamContent}
            onChangeText={changeDraft}
            editable={draftReady && !isAnalyzing && !closingFragment}
            accessibilityLabel={morningMode ? '기억나는 한 조각' : '꿈 내용'}
            multiline
            textAlignVertical="top"
            maxLength={APP_CONFIG.maxDreamLength}
          />
            <View style={styles.editorFooter}>
              <View style={styles.draftNote}>
                <Ionicons name="lock-closed-outline" size={13} color={colors.textSecondary} />
                <Text style={[styles.offlineText, { color: colors.textSecondary }]}>{dreamContent ? '자동 임시 저장' : '이 기기에만 저장'}</Text>
              </View>
              <Text style={[styles.counter, { color: colors.textSecondary }]}>{dreamContent.length}/{APP_CONFIG.maxDreamLength}</Text>
            </View>
          </View>

          {morningMode ? (
            <TouchableOpacity accessibilityRole="button" accessibilityState={{ busy: closingFragment, disabled: closingFragment || !draftReady }}
              disabled={closingFragment || !draftReady} onPress={closeMorningFragment}
              style={[styles.analyzeButton, { backgroundColor: colors.accent, marginTop: 12 }]}>
              <Text style={[styles.analyzeButtonText, { color: colors.onAccent }]}>{closingFragment ? '임시 저장 중…' : '임시 저장하고 닫기'}</Text>
            </TouchableOpacity>
          ) : <>
          <View style={[styles.emotionHeading, compact && { marginTop: 14 }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>어떤 기분이었나요?</Text>
            <Text style={[styles.offlineText, { color: colors.textSecondary }]}>선택 사항</Text>
          </View>
          <View style={[styles.emotionGrid, compact && { gap: 2 }]}>
            {EMOTIONS.map((item) => (
              <TouchableOpacity
                key={item.key}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                accessibilityState={{ selected: emotion === item.key }}
                aria-pressed={emotion === item.key}
                style={[
                  styles.emotionButton,
                  stackedControls && styles.emotionButtonWide,
                ]}
                disabled={isAnalyzing || !draftReady}
                onPress={() => setEmotion(emotion === item.key ? '' : item.key)}
              >
                <View style={[styles.emotionIcon, {
                  backgroundColor: emotion === item.key ? colors.accent : moodTint[theme][item.key] + '1A',
                }]}>
                  <EmotionIcon emotion={item.key} size={26} color={emotion === item.key ? colors.onAccent : moodTint[theme][item.key]} />
                </View>
                <Text style={{ color: emotion === item.key ? colors.accent : colors.text, fontSize: 12, fontWeight: emotion === item.key ? '800' : '500' }}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity accessibilityRole="button" accessibilityLabel="꿈 유형·수면·태그" accessibilityState={{ expanded: showAdvanced }} aria-expanded={showAdvanced} disabled={isAnalyzing} style={[styles.advancedToggle, { borderTopColor: colors.border }, compact && { marginTop: 6 }]} onPress={() => setShowAdvanced(!showAdvanced)}>
            <Ionicons name="options-outline" size={18} color={colors.accent} />
            <Text style={[styles.controlText, { color: colors.textSecondary, flex: 1 }]}>
              꿈 유형, 수면, 태그
            </Text>
            <Ionicons name={showAdvanced ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textSecondary} />
          </TouchableOpacity>

          {showAdvanced && (
            <View style={[styles.advancedBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 0 }]}>꿈 유형</Text>
              <View accessibilityRole="radiogroup" accessibilityLabel="꿈 유형" style={styles.typeRow}>
                {DREAM_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type.key}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: dreamType === type.key }}
                    aria-checked={dreamType === type.key}
                    style={[
                      styles.typeChip,
                      {
                        backgroundColor: dreamType === type.key ? colors.accent : colors.background,
                        borderColor: dreamType === type.key ? colors.accent : colors.border,
                      },
                    ]}
                    onPress={() => setDreamType(type.key)}
                  >
                    <Text style={{ color: dreamType === type.key ? colors.onAccent : colors.text, fontSize: 12, fontWeight: '600' }}>
                      {type.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <ScorePicker label="생생함" value={vividness} onChange={setVividness} />
              <ScorePicker label="수면 품질" value={sleepQuality} onChange={setSleepQuality} />

              <Text style={[styles.sectionTitle, { color: colors.text }]}>태그</Text>
              <TextInput
                style={[
                  styles.tagInput,
                  {
                    backgroundColor: colors.inputBackground,
                    borderColor: colors.inputBorder,
                    color: colors.text,
                  },
                ]}
                placeholder="예: 학교, 가족, 반복꿈"
                placeholderTextColor={colors.textSecondary}
                accessibilityLabel="태그"
                value={tagsInput}
                onChangeText={setTagsInput}
                maxLength={2000}
              />
            </View>
          )}

          <View style={[styles.actionRow, compact && { marginTop: 5 }, stackedControls && styles.actionStack]}>
            <Pressable accessibilityRole="button" accessibilityLabel={operation === 'save' ? '저장 중' : '꿈 저장'} disabled={!canSave}
              accessibilityState={{ disabled: !canSave, busy: operation === 'save' }} onPress={handleQuickSave}
              style={({ pressed }) => [styles.analyzeButton, (!stackedControls && styles.action), { backgroundColor: colors.accent }, !canSave && styles.disabled, pressed && styles.pressed]}>
              <Ionicons name="bookmark-outline" size={18} color={colors.onAccent} />
              <Text style={[styles.analyzeButtonText, { color: colors.onAccent }]}>{operation === 'save' ? '저장 중…' : '꿈 저장'}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={operation === 'interpret' ? '해석 중' : '해석하고 저장'} disabled={!canInterpret}
              accessibilityState={{ disabled: !canInterpret, busy: operation === 'interpret' }} onPress={handleAnalyzeDream}
              style={({ pressed }) => [styles.analyzeButton, (!stackedControls && styles.action), { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }, !canInterpret && styles.disabled, pressed && styles.pressed]}>
              <Ionicons name="sparkles-outline" size={18} color={colors.accent} />
              <Text style={[styles.analyzeButtonText, { color: colors.text }, compact && { fontSize: 14 }]}>{operation === 'interpret' ? '해석 중…' : '해석하고 저장'}</Text>
            </Pressable>
          </View>
          {canSave && !canInterpret && (
            <Text style={[styles.offlineText, { color: colors.textSecondary }]}>해석하려면 꿈을 {APP_CONFIG.minDreamLength}자 이상 적어주세요.</Text>
          )}
          {operation === 'interpret' && (
            <View accessibilityLiveRegion="polite" style={styles.statusRow}>
              <ActivityIndicator color={colors.accent} />
              <Text style={[styles.offlineText, { color: colors.textSecondary }]}>기기 안에서 꿈을 해석하고 있어요.</Text>
            </View>
          )}
          {!!savedId && !analysisResult && (
            <View style={[styles.savedRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Ionicons name="checkmark-circle-outline" size={20} color={colors.success} />
              <Text accessibilityLiveRegion="polite" style={[styles.controlText, { color: colors.text, flex: 1 }]}>꿈 앨범에 저장했어요</Text>
              {savedDream && <Pressable accessibilityRole="button" accessibilityLabel="저장한 꿈 열기" onPress={() => setOpenedDreamId(savedDream.id)}
                style={({ pressed }) => [styles.fragmentLink, pressed && styles.pressed]}>
                <Text style={[styles.controlText, { color: colors.accent }]}>열기</Text>
                <Ionicons name="chevron-forward" size={14} color={colors.accent} />
              </Pressable>}
            </View>
          )}
          </>}

          {!morningMode && analysisResult && (
            <View style={styles.resultSection} onLayout={({ nativeEvent }) => {
              if (!scrollToResult.current) return;
              scrollToResult.current = false;
              scrollRef.current?.scrollTo({ y: Math.max(0, nativeEvent.layout.y - 16), animated: false });
            }}>
              <View style={styles.resultHeader}>
                <Ionicons name="sparkles" size={18} color={colors.accent} />
                <Text accessibilityRole="header" style={[styles.resultTitle, { color: colors.text }]}>
                  해석 결과 · {analysisResult.source === 'ai' ? '온디바이스 AI' : '기본 해석'}
                </Text>
              </View>
              {savedReply && savedDream && (
                <View style={[styles.mongiRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={{ width: 54 }}><MongiSprite compact mood={getCompanionReaction({ emotion: savedDream.emotion }).mood} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.controlText, { color: colors.accent }]}>몽이의 한마디</Text>
                    <Text style={[styles.bodyText, { color: colors.text }]}>{savedReply.message}</Text>
                  </View>
                </View>
              )}
              {resultScene && <DreamEvidence content={resultScene.content} />}

              <View style={[styles.resultCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.summary, { color: colors.accent }]}>{analysisResult.summary}</Text>

                <Text style={[styles.blockTitle, { color: colors.text }]}>해석</Text>
                <Text style={[styles.bodyText, { color: colors.text }]}>{interpretation}</Text>

                <Text style={[styles.blockTitle, { color: colors.text }]}>추천</Text>
                {analysisResult.recommendations.map((r) => (
                  <View key={r} style={styles.recoRow}>
                    <View style={[styles.bullet, { backgroundColor: colors.primary }]} />
                    <Text style={[styles.bodyText, { color: colors.textSecondary, flex: 1 }]}>{r}</Text>
                  </View>
                ))}

                {ratedDream && <InterpretationRating key={ratedDream.id} dreamId={ratedDream.id} interpretedAt={ratedDream.interpretedAt} />}
              </View>
              {resultScene && <DreamSceneCard content={resultScene.content} symbols={resultScene.symbols} />}
            </View>
          )}

          {!morningMode && <>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: showPrivacy }}
              onPress={() => setShowPrivacy(value => !value)} style={styles.statusRow}>
              <Ionicons name="shield-checkmark-outline" size={15} color={colors.accent} />
              <Text style={[styles.offlineText, { color: colors.textSecondary, flex: 1 }]}>{hasLocalAI === null ? '해석 방식 확인 중' : hasLocalAI ? '기기 내 AI 해석' : '기본 해석'}</Text>
              <Text style={[styles.offlineText, { color: colors.textSecondary }]}>해석 방식과 개인정보</Text>
              <Ionicons name={showPrivacy ? 'chevron-up' : 'chevron-down'} size={14} color={colors.textSecondary} />
            </Pressable>
            {showPrivacy && <Text style={[styles.disclaimer, { color: colors.textSecondary }]}>{aiStatus}{'\n'}기기에 저장한 기록과 평가를 해석에 참고해요. 해석은 자기 성찰을 위한 참고이며 진단이나 예언이 아닙니다. 꿈 내용은 외부 서버로 전송되지 않습니다.</Text>}
          </>}
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
      {openedDreamId ? <DreamDetailModal dream={dreams?.find(d => d.id === openedDreamId) ?? null}
        visible onClose={() => setOpenedDreamId(null)} onChanged={refreshDreams} /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  page: { paddingTop: 0, paddingHorizontal: 20, maxWidth: 620 },
  topHeader: { paddingHorizontal: 21, paddingTop: 6, minHeight: 50, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', alignContent: 'center', gap: 12 },
  wordmark: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  brand: { fontSize: 19, fontWeight: '800', letterSpacing: -0.6 },
  streakBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 5, flexShrink: 1 },
  streakText: { fontWeight: '600', fontSize: 12 },
  journalDate: { fontSize: 12, lineHeight: 18, textAlign: 'right', flexShrink: 1 },
  editorHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', minHeight: 44 },
  fragmentLink: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 6, justifyContent: 'center' },
  fragmentHint: { fontSize: 14, lineHeight: 22, marginBottom: 12 },
  controlText: { fontSize: 13, fontWeight: '700' },
  sectionTitle: { fontSize: 18, lineHeight: 24, fontWeight: '700', letterSpacing: -0.3 },
  paper: { boxShadow: '0 4px 14px rgba(49, 39, 98, 0.05)' },
  editor: { marginTop: 5, borderWidth: 1, borderRadius: 20, overflow: 'hidden' },
  dreamInput: { padding: 17, minHeight: 114, fontSize: 16, lineHeight: 24 },
  editorFooter: { paddingHorizontal: 17, paddingBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  draftNote: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  counter: { fontSize: 11, fontVariant: ['tabular-nums'] },
  emotionHeading: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 21, marginBottom: 7 },
  emotionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  emotionButton: { flexBasis: '15%', flexGrow: 1, minHeight: 60, borderRadius: 18, paddingVertical: 5, justifyContent: 'center', alignItems: 'center' },
  emotionButtonWide: { flexBasis: '30%' },
  emotionIcon: { width: 40, height: 40, borderRadius: 20, marginBottom: 6, alignItems: 'center', justifyContent: 'center' },
  advancedToggle: { minHeight: 49, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 2, gap: 8, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 14 },
  offlineText: { fontSize: 12, lineHeight: 18 },
  statusRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 5, marginBottom: 4 },
  disclaimer: { fontSize: 12, lineHeight: 19, marginTop: 6, marginBottom: 24 },
  savedRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, borderWidth: 1, paddingLeft: 12, paddingRight: 6, minHeight: 48, marginTop: 12 },
  advancedBox: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 8 },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  typeChip: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, minHeight: 44, justifyContent: 'center' },
  scoreBlock: { marginBottom: 10 },
  scoreLabel: { fontSize: 13, fontWeight: '600', marginBottom: 8 },
  scoreRow: { flexDirection: 'row', gap: 8 },
  scoreChip: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
  },
  tagInput: { borderWidth: 1, borderRadius: 12, padding: 12, fontSize: 14 },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 9 },
  actionStack: { flexDirection: 'column' },
  action: { flexBasis: 0, flexGrow: 1 },
  analyzeButton: { minHeight: 54, borderRadius: 18, paddingHorizontal: 8, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  disabled: { opacity: 0.77 },
  pressed: { opacity: 0.77 },
  analyzeButtonText: { fontSize: 15, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  resultSection: { marginTop: 24 },
  mongiRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 6, marginBottom: 12, borderRadius: 18, borderWidth: 1 },
  resultHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  resultTitle: { fontSize: 19, lineHeight: 27, fontWeight: '700', marginLeft: 8, flexShrink: 1 },
  resultCard: { borderWidth: 1, borderRadius: 14, padding: 16 },
  summary: { fontSize: 18, lineHeight: 27, fontWeight: '700', marginBottom: 12 },
  blockTitle: { fontSize: 14, fontWeight: '700', marginTop: 12, marginBottom: 8 },
  bodyText: { fontSize: 16, lineHeight: 26 },
  recoRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 },
  bullet: { width: 5, height: 5, borderRadius: 3, marginTop: 8, marginRight: 10 },
});
