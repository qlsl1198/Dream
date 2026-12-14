import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
  TextInput,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation, useRoute, type NavigationProp, type RouteProp } from '@react-navigation/native';
import { useTheme } from '../contexts/ThemeContext';
import { DreamStorage, DreamRecord } from '../services/DreamStorage';
import {
  formatRelativeDate,
  getDreamTypeLabel,
  getEmotionLabel,
} from '../utils/dreamHelpers';
import DreamDetailModal from './DreamDetailModal';
import EmotionIcon from '../components/EmotionIcon';
import DreamPageHeader, { DreamEmptyState } from '../components/DreamPageHeader';
import { dreamLayout } from '../constants/DreamDesign';
import { getDreamScene } from '../utils/dreamWorld';
import { DREAM_ARTWORK } from '../components/dreamArtwork';
import { DREAM_SYMBOLS } from '../data/dreamSymbols';
import { findPersonalSymbolRecords, type SymbolHistoryParams } from '../utils/personalSymbolRecords';

type FilterMode = 'all' | 'favorite' | 'lucid' | 'nightmare';

export default function HistoryScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<NavigationProp<SymbolHistoryParams & { Home: undefined }>>();
  const route = useRoute<RouteProp<SymbolHistoryParams, 'History'>>();
  const symbol = DREAM_SYMBOLS.find(item => item.id === route.params?.symbolId);
  const symbolId = symbol?.id;
  const [loaded, setLoaded] = useState<{ symbolId?: string; dreams: DreamRecord[] }>();
  const dreams = loaded?.symbolId === symbolId ? loaded?.dreams ?? [] : [];
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [selected, setSelected] = useState<DreamRecord | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [readError, setReadError] = useState(false);
  const request = useRef(0);

  const loadDreams = useCallback(async () => {
    const requestId = ++request.current;
    try {
      let data = !symbolId && query.trim()
        ? await DreamStorage.searchDreams(query)
        : await DreamStorage.getDreams();

      if (symbolId) data = findPersonalSymbolRecords(data, symbolId).map(item => item.record);
      else {
        if (filter === 'favorite') data = data.filter((d) => d.isFavorite);
        if (filter === 'lucid') data = data.filter((d) => d.dreamType === 'lucid');
        if (filter === 'nightmare') data = data.filter((d) => d.dreamType === 'nightmare');
      }

      if (requestId === request.current) { setLoaded({ symbolId, dreams: data }); setReadError(false); }
    } catch (error) {
      console.error('꿈 기록 불러오기 오류:', error);
      if (requestId === request.current) setReadError(true);
    }
  }, [query, filter, symbolId]);

  useFocusEffect(
    useCallback(() => {
      loadDreams();
      return () => { request.current++; };
    }, [loadDreams])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDreams();
    setRefreshing(false);
  };

  const filters: { key: FilterMode; label: string }[] = [
    { key: 'all', label: '전체' },
    { key: 'favorite', label: '즐겨찾기' },
    { key: 'lucid', label: '자각몽' },
    { key: 'nightmare', label: '악몽' },
  ];

  const filtering = !!query.trim() || filter !== 'all';
  const resetFilters = () => { setQuery(''); setFilter('all'); };
  const renderDreamItem = ({ item }: { item: DreamRecord }) => {
    const scene = getDreamScene(item.content, item.matchedSymbols);
    const preview = item.content.trim() || '제목 없는 꿈';
    return (
      <TouchableOpacity
        style={[styles.dreamItem, { borderColor: colors.border }]}
        onPress={() => setSelected(item)}
        activeOpacity={0.72}
        accessibilityRole="button"
        accessibilityLabel={`${formatRelativeDate(item.date)} 꿈 기록 열기${item.emotion ? `, 감정 ${getEmotionLabel(item.emotion)}` : ''}${item.isFavorite ? ', 즐겨찾기' : ''}, ${preview.slice(0, 50)}`}
      >
        <View style={styles.entryBody}>
          <View style={styles.dreamInfo}>
            <Text style={[styles.metadata, { color: colors.accent }]}>{formatRelativeDate(item.date)}</Text>
            {item.emotion ? <EmotionIcon emotion={item.emotion} size={16} /> : null}
            {item.isFavorite && <Ionicons name="heart" size={13} color={colors.error} />}
          </View>
          <Text style={[styles.dreamContent, { color: colors.text }]} numberOfLines={3}>{preview}</Text>
          <View style={styles.dreamInfo}>
            <Text style={[styles.metadata, { color: colors.textSecondary }]}>{getDreamTypeLabel(item.dreamType)} ·</Text>
            {item.interpretation && <Ionicons name="sparkles-outline" size={13} color={colors.accent} aria-hidden />}
            <Text style={[styles.metadata, { color: colors.textSecondary }]}>{item.interpretation ? '해석 있음' : '기록만 저장됨'}</Text>
          </View>
        </View>
        <Image source={DREAM_ARTWORK[scene.id]} style={styles.thumbnail} accessible={false} />
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: colors.background }]}>
      <DreamPageHeader title="꿈 앨범" subtitle={loaded && loaded.symbolId === symbolId && !readError
        ? (symbol || filtering ? '찾은 꿈 ' : '지금까지 기록한 꿈 ') + dreams.length + '편'
        : '기록한 꿈을 찾아 다시 읽어보세요.'} />

      <View style={dreamLayout.column}>
      {symbol ? (
        <View style={styles.filterRow}>
          <Text style={[styles.dreamContent, { color: colors.text, flexShrink: 1 }]}>{symbol.name} · 내 기록</Text>
          <TouchableOpacity accessibilityRole="button" onPress={() => navigation.setParams({ symbolId: undefined })}>
            <Text style={[styles.filterChip, { color: colors.accent, borderColor: colors.border }]}>필터 해제</Text>
          </TouchableOpacity>
        </View>
      ) : <>
      <View
        style={[
          styles.searchBox,
          { backgroundColor: colors.inputBackground, borderColor: searchFocused ? colors.accent : colors.inputBorder },
        ]}
      >
        <Ionicons name="search" size={18} color={colors.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="내용·태그·해석 검색"
          placeholderTextColor={colors.textSecondary}
          value={query}
          onChangeText={setQuery}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
          returnKeyType="search"
          accessibilityLabel="꿈 기록 검색"
        />
        {query ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="검색어 지우기" onPress={() => setQuery('')} style={styles.clearButton}><Ionicons name="close-circle" size={20} color={colors.textSecondary} /></TouchableOpacity> : null}
      </View>

      <View style={styles.filterRow}>
        {filters.map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[
              styles.filterChip,
              {
                backgroundColor: filter === f.key ? colors.accent : colors.surface,
                borderColor: filter === f.key ? colors.accent : colors.border,
              },
            ]}
            onPress={() => setFilter(f.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === f.key }}
          >
            <Text
              style={{
                color: filter === f.key ? colors.onAccent : colors.textSecondary,
                fontSize: 13,
                fontWeight: '600',
              }}
            >
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      </>}
      {readError && dreams.length > 0 && <Text accessibilityRole="alert" style={{ color: colors.error, paddingHorizontal: 24, paddingBottom: 12 }}>최신 기록을 불러오지 못했어요. 아래로 당겨 다시 시도해 주세요.</Text>}
      </View>

      <FlatList
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        data={dreams}
        renderItem={renderDreamItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[dreamLayout.column, styles.listContainer, dreams.length === 0 && styles.emptyListContainer]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={(!loaded || loaded.symbolId !== symbolId) && !readError ? <ActivityIndicator color={colors.accent} /> : (
          <DreamEmptyState
            title={readError ? '꿈을 불러오지 못했어요' : symbol ? '이 상징이 담긴 꿈이 없어요' : query.trim() || filter !== 'all' ? '찾는 꿈이 없어요' : '첫 번째 꿈을 기다려요'}
            description={readError ? '잠시 후 다시 시도해 주세요.' : symbol ? '꿈 본문에 등장한 상징만 모아 보여드려요.' : query.trim() || filter !== 'all' ? '검색어나 필터를 바꿔 다시 찾아보세요.' : '오늘의 꿈을 남기면 이곳에 한 편씩 쌓여요.'}
            action={readError ? { label: '다시 불러오기', onPress: onRefresh } : symbol ? undefined : filtering ? { label: '검색과 필터 초기화', onPress: resetFilters } : { label: '꿈 기록하러 가기', onPress: () => navigation.navigate('Home') }}
          />
        )}
        showsVerticalScrollIndicator={false}
      />

      <DreamDetailModal
        dream={selected}
        visible={!!selected}
        onClose={() => setSelected(null)}
        onChanged={async () => {
          await loadDreams();
          if (selected) {
            const updated = await DreamStorage.getDreamById(selected.id);
            setSelected(updated);
          }
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchBox: { marginHorizontal: 24, borderWidth: 1, borderRadius: 14, paddingLeft: 12, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, minWidth: 0, minHeight: 46, fontSize: 15, padding: 0 },
  clearButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  filterRow: { flexDirection: 'row', paddingHorizontal: 24, paddingVertical: 12, flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  filterChip: { minHeight: 44, justifyContent: 'center', borderWidth: 1, borderRadius: 22, paddingHorizontal: 10, paddingVertical: 11 },
  listContainer: { paddingHorizontal: 24, paddingBottom: 28 },
  emptyListContainer: { flexGrow: 1 },
  dreamItem: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 18, borderBottomWidth: StyleSheet.hairlineWidth },
  thumbnail: { width: '29%', maxWidth: 128, height: 98, borderRadius: 18, backgroundColor: '#162740' },
  entryBody: { flex: 1, minWidth: 0, gap: 6 },
  dreamInfo: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  dreamContent: { fontSize: 16, lineHeight: 23, fontWeight: '700', letterSpacing: -0.2 },
  metadata: { fontSize: 12, lineHeight: 18, fontWeight: '500' },
});
