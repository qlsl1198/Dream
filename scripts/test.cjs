const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require(process.env.DREAMLOG_TYPESCRIPT_PATH || 'typescript');
const root = path.resolve(__dirname, '..');
const cache = new Map();
const values = new Map();
let generationCalls = 0;
let lastPrompt = '';
const storage = {
  async getItem(key) { await Promise.resolve(); return values.get(key) ?? null; },
  async setItem(key, value) { await Promise.resolve(); values.set(key, value); },
  async removeItem(key) { values.delete(key); },
  async multiGet(keys) { return Promise.all(keys.map(async k => [k, await this.getItem(k)])); },
  async multiSet(entries) { for (const [k, v] of entries) await this.setItem(k, v); },
  async multiRemove(keys) { keys.forEach(k => values.delete(k)); },
};
const native = {
  async status() { return { available: true, message: 'ready' }; },
  async analyze(_instructions, prompt) {
    generationCalls++;
    lastPrompt = prompt;
    const [primary, secondary] = JSON.parse(prompt).excerpts;
    return JSON.stringify({
      primaryEvidence: primary.id,
      secondaryEvidence: secondary?.id ?? '',
      interpretation: `${primary.text} 그 장면의 행동과 주변 상황을 함께 살펴볼 수 있어요.`,
      question: '꿈에서 이때의 느낌은 어땠나요?',
    });
  },
  cancel() {},
};

function load(file) {
  file = path.resolve(file);
  if (!path.extname(file)) file += '.ts';
  if (path.extname(file) === '.json') return require(file);
  if (cache.has(file)) return cache.get(file).exports;
  const module = { exports: {} };
  cache.set(file, module);
  const source = fs.readFileSync(file, 'utf8');
  const output = ts.transpileModule(source, { fileName: file, compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
  }, reportDiagnostics: true });
  const errors = (output.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, file + ': ' + errors.map(d => ts.flattenDiagnosticMessageText(d.messageText, '\n')));
  const localRequire = name => {
    if (name === '@react-native-async-storage/async-storage') return storage;
    if (name === 'react-native') return { Platform: { OS: 'ios' }, NativeModules: { DreamOnDeviceAI: native } };
    if (name.startsWith('.')) return load(path.resolve(path.dirname(file), name));
    return require(name);
  };
  vm.runInThisContext('(function(require,module,exports,__DEV__){' + output.outputText + '\n})', { filename: file })(localRequire, module, module.exports, false);
  return module.exports;
}

async function main() {
  const { createResumeDetector } = load(root + '/src/utils/launch.ts');
  const resumed = createResumeDetector();
  assert.deepEqual(['active', 'inactive', 'active'].map(resumed), [false, false, false]);
  assert.deepEqual(['background', 'inactive', 'active', 'active', 'background', 'active'].map(resumed),
    [false, false, true, false, false, true]);

  const { matchSymbolsInText, matchSymbolEvidence } = load(root + '/src/data/dreamSymbols.ts');
  for (const content of ['고요한 바다 위로 은은한 달빛이 비치고 나는 걸었다', '이상한 기분이 들어 집중하고 계산했다', '피아노를 치다가 개발 문제를 고민했다']) {
    assert(!matchSymbolsInText(content).some(s => s.id === 'teeth'), content);
  }
  assert.deepEqual(matchSymbolsInText('피아노 개발 계산 금방 문제').map(s => s.id), []);
  assert(!matchSymbolsInText('자동판매기 불이 켜져 있었고 문틈에서 불빛이 보였다.').some(s => s.id === 'fire'));
  assert(matchSymbolsInText('바닥에 불이 번졌고 연기가 피어올랐다.').some(s => s.id === 'fire'));
  assert(matchSymbolsInText('이빨이 빠졌다').some(s => s.id === 'teeth'));
  assert(matchSymbolsInText('강에서 개와 함께 산으로 갔다').some(s => s.id === 'dog'));
  assert(matchSymbolEvidence('바다에서 수영했다').some(e => e.keyword === '바다' && e.excerpt.includes('바다')));
  const { findPersonalSymbolRecords } = load(root + '/src/utils/personalSymbolRecords.ts');
  const personalRecords = [
    { id: 'first', content: '바다에서 수영했다. 바다를 보았다.' },
    { id: 'unrelated', content: '서점에 갔다.', matchedSymbols: ['바다'], interpretation: '바다' },
    { id: 'second', content: '바다를 바라봤다.' },
  ];
  const oceans = findPersonalSymbolRecords(personalRecords, 'ocean');
  assert.deepEqual(oceans.map(item => item.record.id), ['first', 'second']);
  assert(oceans.every(item => item.excerpt.includes('바다')));
  assert.deepEqual(findPersonalSymbolRecords(personalRecords, 'unknown'), []);
  const appVersion = JSON.parse(fs.readFileSync(root + '/app.json', 'utf8')).expo.version;
  const pkg = JSON.parse(fs.readFileSync(root + '/package.json', 'utf8'));
  const pkgLock = JSON.parse(fs.readFileSync(root + '/package-lock.json', 'utf8'));
  assert.equal(pkg.version, appVersion);
  assert.equal(pkgLock.version, appVersion);
  assert.equal(pkgLock.packages[''].version, appVersion);
  const nativeInfo = fs.readFileSync(root + '/ios/DreamInterpreterApp/Info.plist', 'utf8');
  assert.equal(nativeInfo.match(/<key>CFBundleShortVersionString<\/key>\s*<string>([^<]+)<\/string>/)?.[1], appVersion);
  const marketingVersions = [...fs.readFileSync(root + '/ios/DreamInterpreterApp.xcodeproj/project.pbxproj', 'utf8').matchAll(/MARKETING_VERSION = ([^;]+);/g)].map(m => m[1]);
  assert.ok(marketingVersions.length >= 2 && marketingVersions.every(v => v === appVersion));
  assert.equal(load(root + '/src/constants/AppConfig.ts').APP_CONFIG.version, appVersion);
  const appIcon = fs.readFileSync(root + '/assets/icon.png');
  assert.equal(appIcon.readUInt32BE(16), 1024);
  assert.equal(appIcon.readUInt32BE(20), 1024);
  assert.equal(appIcon[25], 2, 'App Store icon must be opaque RGB, no alpha channel');
  assert.ok(appIcon.equals(fs.readFileSync(root + '/ios/DreamInterpreterApp/Images.xcassets/AppIcon.appiconset/App-Icon-1024x1024@1x.png')), 'Expo and native iOS icon stay identical');
  const { getEmotionIconName, EMOTION_ICONS } = load(root + '/src/utils/emotionVisuals.ts');
  const emotionGlyphs = require(root + '/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json');
  assert.equal(Object.keys(EMOTION_ICONS).length, 6);
  assert.equal(new Set(Object.values(EMOTION_ICONS)).size, 6);
  for (const [emotion, icon] of Object.entries(EMOTION_ICONS)) {
    assert.ok(Object.hasOwn(emotionGlyphs, icon));
    assert.equal(getEmotionIconName(emotion), icon);
    assert.ok(icon.endsWith('-outline'));
  }
  assert.equal(getEmotionIconName('unknown'), EMOTION_ICONS.neutral);
  assert.equal(getEmotionIconName('__proto__'), EMOTION_ICONS.neutral);
  const { createDialoguePlayer, dialogueDelay } = load(root + '/src/utils/dialoguePlayer.ts');
  const pending = new Map(); let timerId = 0; let completions = 0; const typed = [];
  const schedule = callback => { const id = ++timerId; pending.set(id, callback); return id; };
  const cancel = id => pending.delete(id);
  const tick = () => { const [id, callback] = pending.entries().next().value; pending.delete(id); callback(); };
  const player = createDialoguePlayer('몽이🌙!', value => typed.push(value), () => completions++, schedule, cancel);
  player.start(); player.start(); assert.equal(pending.size, 1);
  tick(); assert.equal(typed.at(-1), '몽');
  tick(); assert.equal(typed.at(-1), '몽이');
  tick(); assert.equal(typed.at(-1), '몽이🌙', 'surrogate pair stays intact');
  assert.equal(player.reveal(), true); assert.equal(typed.at(-1), '몽이🌙!');
  assert.equal(completions, 1); assert.equal(pending.size, 0);
  assert.equal(player.reveal(), false); assert.equal(completions, 1);
  player.start(); assert.equal(pending.size, 0);
  const stopped = createDialoguePlayer('중단', () => {}, () => {}, schedule, cancel);
  stopped.start(); stopped.stop(); assert.equal(pending.size, 0);
  const natural = createDialoguePlayer('안녕', value => typed.push(value), () => completions++, schedule, cancel);
  natural.start(); tick(); tick(); assert.equal(completions, 2); assert.equal(pending.size, 0);
  const empty = createDialoguePlayer('', () => {}, () => completions++, schedule, cancel);
  empty.start(); empty.start(); assert.equal(completions, 3);
  assert.ok(dialogueDelay('.') > dialogueDelay('몽'));
  assert.ok(dialogueDelay(',') > dialogueDelay('몽'));
  const { OnboardingService } = load(root + '/src/services/OnboardingService.ts');
  assert.equal(await OnboardingService.hasSeenGuide(), false);
  await OnboardingService.markGuideShown();
  assert.equal(await OnboardingService.hasSeenGuide(), true, 'closing the app during the guide must not replay it');
  assert.equal(await OnboardingService.hasAcceptedPrivacy(), false);
  await OnboardingService.reset();
  assert.equal(await OnboardingService.hasSeenGuide(), false);
  values.set('has_completed_onboarding', 'true');
  assert.equal(await OnboardingService.hasSeenGuide(), true, 'legacy completion remains valid');
  values.delete('has_completed_onboarding');
  values.set('mongi_tutorial_version', 'old');
  assert.equal(await OnboardingService.hasSeenGuide(), true, 'version changes must not replay the guide');
  await OnboardingService.reset();
  const { MONGI_TUTORIAL } = load(root + '/src/data/mongiTutorial.ts');
  assert.equal(MONGI_TUTORIAL.length, 5);
  assert.equal(new Set(MONGI_TUTORIAL.map(step => step.id)).size, 5);
  for (const step of MONGI_TUTORIAL) assert.ok(step.title && step.speech && step.detail && step.mood);
  const { getCompanionReaction, getCompanionFrame, getCompanionSpriteLocation, canAnimateCompanion, COMPANION_FRAMES, TOUCH_MOODS } = load(root + '/src/utils/companionMood.ts');
  assert.equal(getCompanionReaction({}).mood, 'idle');
  assert.equal(getCompanionReaction({ emotion: 'joy' }).mood, 'happy');
  assert.equal(getCompanionReaction({ emotion: 'neutral' }).mood, 'calm');
  for (const [emotion, mood] of [['sadness', 'sad'], ['fear', 'worried'], ['anger', 'determined']]) assert.equal(getCompanionReaction({ emotion }).mood, mood);
  assert.equal(getCompanionReaction({ emotion: 'surprise' }).mood, 'surprised');
  assert.equal(getCompanionReaction({ emotion: 'unknown' }).mood, 'idle');
  assert.equal(getCompanionReaction({ emotion: 'joy', interaction: 'calm' }).mood, 'calm');
  assert.equal(getCompanionReaction({ celebrating: true, interaction: 'calm' }).mood, 'celebrate');
  assert.equal(getCompanionReaction({ busy: true, celebrating: true, interaction: 'happy' }).mood, 'thinking');
  assert.equal(getCompanionFrame('idle'), null);
  // Idle must never briefly switch the entire body to the closed-eye artwork.
  for (let i = 0; i < 100; i++) assert.equal(getCompanionFrame('idle'), null);
  assert.deepEqual(Object.values(COMPANION_FRAMES).sort((a,b) => a-b), Array.from({length:12},(_,i) => i));
  for (const mood of Object.keys(COMPANION_FRAMES)) assert.equal(getCompanionFrame(mood), COMPANION_FRAMES[mood]);
  assert.equal(getCompanionSpriteLocation('idle'), null);
  assert.deepEqual(getCompanionSpriteLocation('shy'), {sheet:1,column:0,row:0});
  assert.deepEqual(getCompanionSpriteLocation('determined'), {sheet:1,column:2,row:1});
  for (const mood of Object.keys(COMPANION_FRAMES)) {
    const position = getCompanionSpriteLocation(mood);
    assert.ok(position.sheet >= 0 && position.sheet < 2 && position.column < 3 && position.row < 2);
    assert.equal(getCompanionReaction({interaction:mood}).mood, mood);
    assert.ok(getCompanionReaction({interaction:mood}).label);
  }
  assert.equal(new Set(TOUCH_MOODS).size, 6);
  assert.ok(TOUCH_MOODS.includes('shy') && TOUCH_MOODS.includes('curious') && TOUCH_MOODS.includes('sleepy'));
  for (const name of ['mongi-emotions.png', 'mongi-emotions-extra.png']) {
    const png = fs.readFileSync(root + '/assets/dream-world/' + name);
    assert.equal(png.subarray(1,4).toString(), 'PNG');
    assert.equal(png.readUInt32BE(16), 1536, 'three 512px sprite columns');
    assert.equal(png.readUInt32BE(20), 1024, 'two 512px sprite rows');
    assert.equal(png[25], 6, 'RGBA atlas with alpha');
  }
  assert.equal(canAnimateCompanion(false, true, true), true);
  for (const args of [[true,true,true], [false,false,true], [false,true,false], [true,false,false]]) assert.equal(canAnimateCompanion(...args), false);
  const { DREAM_SYMBOLS, searchSymbols } = load(root + '/src/data/dreamSymbols.ts');
  const { getSymbolVisual, getSymbolColumns } = load(root + '/src/utils/symbolVisuals.ts');
  const glyphs = require(root + '/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json');
  assert.equal(DREAM_SYMBOLS.length, 28);
  for (const symbol of DREAM_SYMBOLS) {
    assert.ok(Object.hasOwn(glyphs, getSymbolVisual(symbol.id, symbol.category).icon), 'valid symbol illustration: ' + symbol.id);
  }
  assert.equal(getSymbolVisual('water', '자연').landscape, 'lake');
  assert.equal(getSymbolVisual('house', '장소').landscape, 'garden');
  assert.ok(Object.hasOwn(glyphs, getSymbolVisual('future-symbol', '미분류').icon));
  assert.equal(getSymbolColumns(390), 2);
  assert.equal(getSymbolColumns(320), 1);
  assert.equal(getSymbolColumns(820, 1.5), 1);
  assert.ok(searchSymbols('바다', '전체').some(s => s.id === 'ocean'));
  assert.ok(searchSymbols('', '동물').every(s => s.category === '동물'));
  assert.equal(searchSymbols('존재하지않는상징12345', '전체').length, 0);
  const { getDreamScene, getConstellationProgress } = load(root + '/src/utils/dreamWorld.ts');
  assert.equal(getDreamScene('바다에서 수영했다').id, 'sea');
  assert.equal(getDreamScene('나무가 많은 숲').id, 'forest');
  assert.equal(getDreamScene('', ['날개', '구름']).id, 'sky');
  assert.equal(getDreamScene('학교 가는 버스').id, 'city');
  assert.equal(getDreamScene('집에서 고양이와 놀았다').id, 'cozy');
  assert.equal(getDreamScene('괴물에게 쫓기며 도망쳤다').id, 'storm');
  assert.equal(getDreamScene('하늘을 날아 구름을 만졌다', ['물', '바다', '호수']).id, 'sky', 'actual content wins over extracted symbols');
  assert.equal(getDreamScene('계산에 집중했다. 별로 기억나지 않는다.').association, 'ambient');
  assert.equal(getDreamScene('I was flying above a cloud').id, 'sky');
  assert.equal(getDreamScene('carefully practiced piano').association, 'ambient', 'English car/cat must not match inside a word');
  for (const [ko, en, id] of [
    ['도서관에서 책을 펼쳤다', 'library books', 'library'],
    ['친구와 기차를 타고 여행했다', 'train station', 'train'],
    ['사막의 모래언덕을 걸었다', 'desert dunes', 'desert'],
    ['겨울 눈밭에서 눈사람을 만들었다', 'winter snow', 'snow'],
    ['궁전의 오래된 성문을 열었다', 'castle ruins', 'ruins'],
    ['놀이공원에서 불꽃놀이를 보았다', 'festival music', 'festival'],
  ]) for (const input of [ko, en]) {
    assert.equal(getDreamScene(input).id, id);
    assert.equal(getDreamScene(input).association, 'keyword');
  }
  const vague = Array.from({ length: 60 }, (_, i) => getDreamScene('어렴풋한 장면의 기억 ' + i));
  assert.ok(vague.every(scene => scene.association === 'ambient'));
  assert.equal(new Set(vague.map(scene => scene.id)).size, 7);
  assert.deepEqual(getDreamScene(' 어렴풋한 장면 '), getDreamScene('어렴풋한 장면'));
  assert.equal(new Set(Array.from({ length: 30 }, (_, i) => getDreamScene('바다에서 수영했다 ' + i).title)).size, 3);
  const artSource = fs.readFileSync(root + '/src/components/dreamArtwork.ts', 'utf8');
  const sceneAssets = [...artSource.matchAll(/require\('([^']+\.png)'\)/g)].map(m => path.resolve(root + '/src/components', m[1]));
  assert.equal(sceneAssets.length, 13);
  assert.equal(new Set(sceneAssets).size, 13, 'each scene has its own illustration');
  for (const asset of sceneAssets) assert.ok(fs.existsSync(asset), asset);
  assert.equal(getDreamScene('').id, 'night');
  assert.deepEqual(getConstellationProgress(0), { total: 0, chapter: 1, stars: 0, completed: 0 });
  assert.deepEqual(getConstellationProgress(6), { total: 6, chapter: 2, stars: 0, completed: 1 });
  assert.equal(getConstellationProgress(13).stars, 1);
  assert.equal(getConstellationProgress(-1).total, 0);
  assert.equal(getConstellationProgress(NaN).total, 0);
  const { getConstellationMap, getConstellationRecords, constellationLine, getConstellationStarDates, todayStarMask, constellationMotionMode, CONSTELLATION_STAR_FIELD } = load(root + '/src/utils/constellation.ts');
  assert.equal(CONSTELLATION_STAR_FIELD.length, 54);
  assert.ok(CONSTELLATION_STAR_FIELD.every(s => s.x > 0 && s.x < 100 && s.y > 0 && s.y < 100 && s.opacity > 0 && s.opacity <= 1));
  assert.ok(new Set(CONSTELLATION_STAR_FIELD.map(s => s.size)).size >= 3);
  const sampleStars = Array.from({ length: 7 }, (_, i) => ({ createdAt: new Date(2026, 10, i < 4 ? 4 : 5, 12, i).toISOString(), date: '2020-01-01' }));
  const sixDates = getConstellationStarDates(sampleStars.slice(0, 6).reverse());
  assert.deepEqual(todayStarMask(sixDates, '2026-11-05'), [false, false, false, false, true, true]);
  assert.deepEqual(todayStarMask(getConstellationStarDates(sampleStars), '2026-11-05'), [true]);
  assert.deepEqual(todayStarMask(sixDates, '2026-11-06'), [false, false, false, false, false, false]);
  assert.deepEqual(todayStarMask('invalid', '2026-11-05'), [false]);
  assert.deepEqual(todayStarMask(''), []);
  assert.equal(constellationMotionMode(false, true, [true]), 'still');
  assert.equal(constellationMotionMode(true, true, []), 'complete');
  assert.equal(constellationMotionMode(true, false, [false, true]), 'today');
  assert.equal(constellationMotionMode(true, false, [false]), 'still');
  assert.equal(getConstellationMap(null).lit, 0);
  assert.equal(getConstellationMap(-1).total, 0);
  assert.equal(getConstellationMap(NaN).total, 0);
  assert.equal(getConstellationMap(5).lit, 5);
  assert.equal(getConstellationMap(6).lit, 6, 'completed constellation stays visible');
  assert.equal(getConstellationMap(6).complete, true);
  assert.equal(getConstellationMap(6).chapter, 1);
  assert.equal(getConstellationMap(7).chapter, 2);
  assert.equal(getConstellationMap(7).lit, 1);
  const archivedStars = sampleStars.map((star, index) => ({ ...star, id: String(index) }));
  assert.deepEqual(getConstellationRecords([...archivedStars].reverse(), 1).map(star => star.id), ['0', '1', '2', '3', '4', '5']);
  assert.deepEqual(getConstellationRecords(archivedStars).map(star => star.id), ['6']);
  assert.equal(getConstellationMap(7, 1).complete, true);
  assert.notEqual(getConstellationMap(7).name, getConstellationMap(6).name);
  assert.equal(getConstellationMap(24).lit, 6);
  assert.equal(getConstellationMap(25).name, getConstellationMap(1).name);
  for (const count of [0, 1, 6, 7, 12, 13, 18, 24, 25]) {
    const map = getConstellationMap(count);
    assert.equal(map.points.length, 6);
    for (const [x, y] of map.points) assert.ok(x > 0 && x < 100 && y > 0 && y < 100);
    for (const width of [160, 230, 384]) {
      const line = constellationLine(map.points[0], map.points[1], width, 138);
      assert.ok(Number.isFinite(line.width) && line.width > 0);
      assert.ok(Math.abs((line.left + line.width / 2) - (map.points[0][0] + map.points[1][0]) * width / 200) < 0.001);
    }
  }
  const reactNativeVersion = require(root + '/node_modules/react-native/package.json').version;
  const podLock = fs.readFileSync(root + '/ios/Podfile.lock', 'utf8');
  assert.equal(podLock.match(/^  - hermes-engine \(([^)]+)\):/m)?.[1], reactNativeVersion,
    'Hermes Podfile.lock version must match React Native for clean EAS builds');
  const manifestPath = root + '/ios/Pods/Manifest.lock';
  if (fs.existsSync(manifestPath)) {
    assert.equal(fs.readFileSync(manifestPath, 'utf8'), podLock,
      'Installed Pods must match Podfile.lock; sync pods before native verification');
  }
  const { parseBackup, escapeHTML } = load(root + '/src/services/BackupValidation.ts');
  const { DreamStorage } = load(root + '/src/services/DreamStorage.ts');
  const { decodeDraft, encodeDraft, EMPTY_DRAFT } = load(root + '/src/services/DreamDraft.ts');
  assert.equal(decodeDraft('예전 본문').content, '예전 본문');
  const fullDraft = { ...EMPTY_DRAFT, content: '바다에서 수영했다', emotion: 'joy', dreamType: 'lucid', vividness: 8, sleepQuality: 4, tagsInput: '바다, 여행' };
  assert.deepEqual(decodeDraft(encodeDraft(fullDraft)), fullDraft);
  assert.throws(() => decodeDraft('dreamlog-draft-v1:{"content": 3}'));
  const { MemoryStorage } = load(root + '/src/services/MemoryStorage.ts');
  const { localDateKey } = load(root + '/src/utils/dreamHelpers.ts');
  const record = { id: 'one', content: '하늘을 나는 꿈에서 구름 사이를 천천히 지나갔다.', emotion: 'joy', interpretation: '해석', date: '2026-10-22', createdAt: '2026-10-22T00:00:00Z', confidence: 0.6, tags: ['여행'], dreamType: 'lucid', vividness: 8, sleepQuality: 6 };
  assert.equal(parseBackup(JSON.stringify({ dreams: [record] })).dreams[0].tags[0], '여행');
  for (const broken of [null, {}, { dreams: [null] }, { dreams: [{ ...record, confidence: 10 }] }, { dreams: [{ ...record, tags: 'bad' }] }, { dreams: [], memories: [{}] }]) {
    assert.throws(() => parseBackup(JSON.stringify(broken)));
  }
  assert.equal(escapeHTML('<script>"&'), '&lt;script&gt;&quot;&amp;');
  await Promise.all(Array.from({ length: 25 }, (_, n) => DreamStorage.saveDream({ ...record, id: String(n) })));
  assert.equal((await DreamStorage.getDreams()).length, 25, 'concurrent saves must not lose records');
  values.set('dream_draft', '하늘을 나는 꿈');
  const pendingDream = { ...record, id: 'pending', interpretation: '', confidence: 0 };
  await DreamStorage.saveDream(pendingDream, true);
  assert.equal(values.get('dream_draft'), '');
  assert.equal((await DreamStorage.getDreams()).find(d => d.id === pendingDream.id).interpretation, '');
  await DreamStorage.updateDream(pendingDream.id, { interpretation: '나중에 생성한 해석', confidence: 0.6 });
  const changedDream = await DreamStorage.updateDream(pendingDream.id, { content: '수정한 바다 꿈', emotion: 'fear' });
  assert.equal(changedDream.interpretationStale, true);
  assert.equal(changedDream.interpretation, '나중에 생성한 해석');
  await assert.rejects(() => DreamStorage.saveAnalysis(pendingDream.id, pendingDream.content, pendingDream.emotion, { interpretation: '오래된 결과', confidence: 0.4 }));
  const fresh = await DreamStorage.saveAnalysis(pendingDream.id, changedDream.content, changedDream.emotion, { interpretation: '수정 후 해석', confidence: 0.7 });
  assert.equal(fresh.interpretationStale, false);
  const tagOnly = await DreamStorage.updateDream(pendingDream.id, { tags: ['수정'], id: '다른 ID' });
  assert.equal(tagOnly.id, pendingDream.id);
  assert.equal(tagOnly.interpretationStale, false);
  await assert.rejects(() => DreamStorage.updateDream(pendingDream.id, { content: ' ' }));
  assert.equal((await DreamStorage.getDreams()).length, 26, 'late analysis must update rather than duplicate');
  const memory = { id: 'memory', description: '기억', clues: ['단서'], questions: ['질문'], status: 'completed', date: record.date, createdAt: record.createdAt };
  await Promise.all(Array.from({ length: 10 }, (_, n) => MemoryStorage.saveMemory({ ...memory, id: String(n) })));
  assert.equal((await MemoryStorage.getMemories()).length, 10);
  values.set('dream_records', '{broken');
  values.set('dream_draft', '보존할 초안');
  await assert.rejects(() => DreamStorage.saveDream(record, true));
  assert.equal(values.get('dream_draft'), '보존할 초안', 'failed saves must keep drafts');
  assert.equal(values.get('dream_records'), '{broken', 'corrupt data must not be overwritten');
  values.delete('dream_records');
  assert.equal(localDateKey(new Date(2026, 9, 22, 0, 5)), '2026-10-22');
  const { dreamInterpreter } = load(root + '/src/services/DreamInterpreter.ts');
  const result = await dreamInterpreter.analyzeDream(record.content, 'joy');
  assert.equal(result.source, 'ai');
  assert.equal(result.confidence, (await dreamInterpreter.analyzeDream(record.content, 'joy', true)).confidence,
    'generated certainty is never saved as confidence');
  assert.ok(result.interpretation.includes(`「${record.content}」`), 'UI renders exact dream text as evidence');
  assert.match(result.interpretation, /기록을 이어갈 질문/);
  assert.equal(result.recommendations.length, 2);
  assert.equal(generationCalls, 1);
  native.status = async () => ({ available: false, message: 'not supported' });
  const fallback = await dreamInterpreter.analyzeDream(record.content, 'joy');
  assert.equal(fallback.source, 'offline');
  assert.equal(generationCalls, 1, 'unavailable AI must not generate');
  const { FeedbackService } = load(root + '/src/services/FeedbackService.ts');
  const ratedAt = '2026-10-25T00:00:00Z';
  const past = { ...record, id: 'past', emotion: 'fear', interpretedAt: ratedAt, content: '바다의 파도 너머 숨은 장면' };
  const current = { ...past, id: 'current', content: '바다 위로 파도가 밀려왔다' };
  const unrelated = { ...past, id: 'unrelated', content: '고양이가 다가왔다', matchedSymbols: ['바다'] };
  values.set('dream_records', JSON.stringify([past, current, unrelated]));
  const rate = (dreamId, isAccurate, interpretedAt = ratedAt) => FeedbackService.saveInterpretationFeedback({
    dreamId, isAccurate, interpretedAt, helpfulness: isAccurate ? 5 : 1, timestamp: ratedAt,
  });
  await Promise.all([rate(past.id, false), rate(unrelated.id, true)]);
  assert.equal((await FeedbackService.getFeedback()).length, 2, 'concurrent ratings keep unrelated votes');

  const personalized = await dreamInterpreter.analyzeDream(current.content, current.emotion, true, current.id);
  assert.match(personalized.interpretation, /최근 기록 1개/);
  assert.match(personalized.interpretation, /1개에서 이번과 같은 감정/);
  assert.match(personalized.interpretation, /두려움이 커진 순간/);
  assert.match(personalized.recommendations[0], /직전과 직후/);
  assert.ok(!personalized.interpretation.includes('숨은 장면'));
  assert.equal(generationCalls, 1);

  native.status = async () => ({ available: true, message: 'ready' });
  assert.equal((await dreamInterpreter.analyzeDream(current.content, current.emotion, false, current.id)).source, 'ai');
  assert.match(lastPrompt, /바다 1건/);
  assert.match(lastPrompt, /장면이 바뀌는 지점을 구체적으로/);
  assert.ok(!lastPrompt.includes('숨은 장면'), 'AI prompt receives only aggregate history');

  await rate(past.id, true);
  assert.equal((await FeedbackService.getFeedback()).length, 2, 'a new rating replaces the previous rating for the same dream');
  const updatedRating = await dreamInterpreter.analyzeDream(current.content, 'joy', true, current.id);
  assert.doesNotMatch(updatedRating.recommendations[0], /직전과 직후/);
  assert.match(updatedRating.interpretation, /기분이 가장 밝아졌나요/);
  assert.doesNotMatch(updatedRating.interpretation, /같은 감정/);

  await rate(past.id, false);
  await DreamStorage.saveAnalysis(past.id, past.content, past.emotion, { interpretation: '새 해석', confidence: 0.7 });
  await assert.rejects(() => rate(past.id, false), 'outdated screens cannot overwrite newer ratings');
  const newerInterpretation = await dreamInterpreter.analyzeDream(current.content, 'fear', true, current.id);
  assert.doesNotMatch(newerInterpretation.recommendations[0], /직전과 직후/);
  await DreamStorage.deleteDream(past.id);
  assert.doesNotMatch((await dreamInterpreter.analyzeDream(current.content, 'fear', true, current.id)).interpretation, /최근 기록/);
  const legacy = { ...past, interpretedAt: undefined };
  values.set('dream_records', JSON.stringify([legacy]));
  values.set('dream_feedback', JSON.stringify([
    { dreamId: legacy.id, isAccurate: true, helpfulness: 5 },
    { dreamId: legacy.id, isAccurate: false, helpfulness: 1 },
  ]));
  assert.match((await dreamInterpreter.analyzeDream(current.content, 'fear', true)).recommendations[0],
    /직전과 직후/, 'legacy ratings use the last vote per recorded dream');
  values.set('dream_feedback', '{}');
  assert.match((await dreamInterpreter.analyzeDream(current.content, 'fear', true, current.id)).interpretation, /최근 기록 1개/);
  const analyze = native.analyze;
  native.analyze = async () => '형식을 벗어난 답변';
  assert.equal((await dreamInterpreter.analyzeDream(current.content, 'fear')).source, 'offline');
  native.analyze = analyze;
  console.log('PASS: personalized history, revised ratings, local prompt boundaries and malformed model response');
  values.delete('dream_records');
  values.delete('dream_feedback');
  const firstDream = '벽 틈을 들추자 생각지도 못한 통로가 나타났어요.';
  const firstOffline = await dreamInterpreter.analyzeDream(firstDream, '', true);
  assert.match(firstOffline.interpretation, /새로운 것을 발견한 순간/, 'bundled model works before a first record is saved');
  const noClue = await dreamInterpreter.analyzeDream('아침', '', true);
  assert.match(noClue.interpretation, /뚜렷한 상징 단서가 적어요/);
  assert.equal((await dreamInterpreter.analyzeDream(firstDream)).source, 'ai');
  assert.match(lastPrompt, /통로가 나타났어요/);
  const beforeSparse = generationCalls;
  for (const vague of ['아침', '꿈 내용이 잘 기억이 안 나요.']) {
    assert.equal((await dreamInterpreter.analyzeDream(vague)).source, 'offline');
  }
  assert.equal(generationCalls, beforeSparse, 'a vague memory must not request generated interpretation');
  const negation = await dreamInterpreter.analyzeDream('쫓아오는 사람은 없었고 방에 앉아 있었다.');
  assert.doesNotMatch(negation.interpretation, /무엇을 피하려 했는지/, 'a simple negation fixture should not suggest a chase');
  const contextFixtures = require('./evaluation/dream-interpretations.context.json');
  const auditFixtures = require('./evaluation/dream-interpretations.audit.json');
  const sceneAbstentions = ['station-relief', 'planned-versus-actual', 'question-within-dream'];
  for (const id of sceneAbstentions) {
    const fixture = [...contextFixtures, ...auditFixtures].find(entry => entry.id === id);
    assert.ok(fixture, `Missing interpretation fixture: ${id}`);
    const result = await dreamInterpreter.analyzeDream(fixture.text, fixture.emotion, true);
    assert.doesNotMatch(result.summary, /헤어지거나 떠나는|숨겨진 물건이나 장소를 발견/, `Unsupported scene cue: ${id}`);
  }
  const actualDiscovery = contextFixtures.find(entry => entry.id === 'brighter-ending');
  assert.ok(actualDiscovery);
  const discovery = await dreamInterpreter.analyzeDream(actualDiscovery.text, actualDiscovery.emotion, true);
  assert.match(discovery.summary, /숨겨진 물건이나 장소를 발견/, 'a revealed object still supports a discovery cue');
  const blockedDoor = contextFixtures.find(entry => entry.id === 'station-fear');
  assert.ok(blockedDoor);
  const blocked = await dreamInterpreter.analyzeDream(blockedDoor.text, blockedDoor.emotion, true);
  assert.equal(blocked.summary, '하려던 일이 막히는 장면', 'a locked door preserves the blocked scene');
  const feelingShift = auditFixtures.find(entry => entry.id === 'feeling-shift');
  assert.ok(feelingShift);
  const emotional = await dreamInterpreter.analyzeDream(feelingShift.text, feelingShift.emotion, true);
  assert.equal(emotional.summary, '표시한 감정 · 기쁨', 'noticing a blank page alone does not imply a discovery');

  console.log('PASS: bundled scene model guides a first interpretation and abstains with little evidence');
  const { getDreamNarrative } = load(root + '/src/services/DreamNarrative.ts');
  const { readGuidedDreamAnalysis } = load(root + '/src/services/GuidedDreamReading.ts');
  const story = '바닷가를 걸었다. 그런데 난간을 붙잡고 올라갔다. 뒤쪽으로 물이 빠져나갔다.';
  const excerpts = getDreamNarrative(story);
  assert.deepEqual(excerpts.map(line => line.id), ['A', 'B', 'C']);
  assert.ok(excerpts.every(({ text }) => story.includes(text)));
  assert.equal(excerpts.find(entry => entry.turningPoint).id, 'B');
  assert.deepEqual(getDreamNarrative('꿈 내용이 잘 기억이 안 나요.'), []);
  const imaginedOnly = getDreamNarrative('옷걸이에 회색 천이 보였다. 계단으로 뛰어가는 일을 상상했지만 같은 자리에서 가만히 있었다. 창 테두리가 검게 비쳤다.');
  assert.ok(imaginedOnly.length >= 2, 'descriptive dreams still keep source excerpts');
  assert.equal(imaginedOnly.some(entry => entry.turningPoint), false, 'imagined action alone must not become a turning point');
  const discoveredLetter = getDreamNarrative('장식장 주변의 색이 옅었다. 판을 밀자 잊어버렸던 편지가 나왔다. 옆 천에는 둥근 무늬가 있었다.');
  assert.equal(discoveredLetter.find(entry => entry.turningPoint)?.id, 'B', 'the recovered letter supports a real turning point');

  const answer = {
    primaryEvidence: 'B', secondaryEvidence: 'A',
    interpretation: '난간을 붙잡고 올라가는 행동은 바닷가를 걷던 장면에서 몸을 지탱하는 행동으로의 전환으로 볼 수 있어요.',
    question: '난간을 붙잡았을 때 어떤 느낌이 더 뚜렷했나요?',
  };
  assert.ok(readGuidedDreamAnalysis(JSON.stringify(answer), excerpts));
  const corrected = readGuidedDreamAnalysis(JSON.stringify({
    ...answer, interpretation: answer.interpretation + ' 현실의 불안에서 벗어나려는 욕구가 드러나요.',
  }), excerpts);
  assert.equal(corrected.reading, answer.interpretation);
  const guessedEmotion = readGuidedDreamAnalysis(JSON.stringify({
    ...answer, interpretation: answer.interpretation + ' 이 행동으로 실망감이 커졌어요.',
  }), excerpts, '기쁨');
  assert.equal(guessedEmotion.reading, answer.interpretation);
  const guessedOutcome = readGuidedDreamAnalysis(JSON.stringify({
    ...answer, interpretation: answer.interpretation + ' 이 행동을 기록하려는 노력이 실패했음을 보여줍니다.',
  }), excerpts);
  assert.equal(guessedOutcome.reading, answer.interpretation);
  const withMoreEvidence = readGuidedDreamAnalysis(JSON.stringify({
    ...answer, interpretation: answer.interpretation + ' 뒤쪽으로 물이 빠져나갔다는 부분이 이어져요.',
  }), excerpts);
  assert.deepEqual(withMoreEvidence.evidence.map(item => item.id), ['A', 'B', 'C']);
  assert.equal(readGuidedDreamAnalysis(JSON.stringify({ ...answer, primaryEvidence: 'Z' }), excerpts), null);
  assert.equal(readGuidedDreamAnalysis(JSON.stringify({ ...answer, question: '이 결과는 심각한 질환으로 진단됩니다.' }), excerpts).followUp, '');
  assert.equal(readGuidedDreamAnalysis(JSON.stringify({
    ...answer, interpretation: '별나라로 향하는 보라색 비행선은 기적의 도착을 확신하게 하는 상상입니다.',
  }), excerpts), null);
  const { getMongiReply } = load(root + '/src/services/MongiReply.ts');
  let mongiCalls = 0;
  native.analyze = async () => { mongiCalls++; return JSON.stringify(answer); };
  const resultWithAnalysis = await dreamInterpreter.analyzeDream(story, 'fear');
  const context = resultWithAnalysis.mongi;
  assert.equal(context.focus.id, 'B', 'keep primary evidence even if the first excerpt comes earlier');
  const worried = getMongiReply(story, 'fear', context);
  assert.match(worried.message, /난간.*쉬어/);
  assert.doesNotMatch(worried.more, /[?？]/);
  const curious = getMongiReply(story, '', context);
  assert.equal(curious.message, answer.question);
  assert.notEqual(curious.more, curious.message);
  const formal = '난간을 붙잡았을 때 어떤 느낌이었는가?';
  const softened = getMongiReply(story, '', { ...context, question: formal });
  assert.equal(softened.message, '난간을 붙잡았을 때 어떤 느낌이었나요?');
  assert.equal(softened.originalQuestion, formal);
  assert.equal(getMongiReply('기억이 안 나요.', ''), undefined);
  assert.match(getMongiReply('바다', 'joy').message, /바다.*한 번 더/);
  assert.match(getMongiReply('고양이가 창가에서 자고 있었다.', '').message, /고양이/);
  assert.doesNotMatch(getMongiReply(story, '', { ...context, question: '난간이 미래의 징조인가요?' }).message, /징조/);
  const local = await dreamInterpreter.analyzeDream(story, '', true);
  assert.match(getMongiReply(story, '', local.mongi).message, /난간/);
  assert.equal(mongiCalls, 1, 'draft, tap and offline reactions must not trigger additional AI calls');
  console.log('PASS: Mongi uses existing AI evidence, local turning points and explicit emotion without extra generation');
  native.analyze = analyze;
  assert.equal(resultWithAnalysis.source, 'ai');
  assert.match(resultWithAnalysis.interpretation, /몸을 지탱하는 행동으로의 전환/);
  assert.match(resultWithAnalysis.interpretation, /기록에 이어진 마지막 장면/);
  assert.ok(resultWithAnalysis.interpretation.includes(`「${excerpts[2].text}」`), 'keep the ending visible even when not cited');
  const missedMeeting = await dreamInterpreter.analyzeDream(
    '건널목 저쪽에 학교 친구와 닮은 사람이 보였다. 차량이 지나간 뒤 다시 바라보니 그 사람은 보이지 않았다.', '', true
  );
  assert.doesNotMatch(missedMeeting.summary, /다시 만나거나 가까워지는/);
  const safeStation = await dreamInterpreter.analyzeDream(
    '플랫폼에 도착하자 안내 방송에서 내 표와 다른 역을 불렀다. 문이 열려 있었지만 다른 계단으로 가고 싶었다. 나는 배낭을 내려놓고 햇빛이 드는 쪽에 앉았다.',
    'neutral', true
  );
  assert.doesNotMatch(safeStation.interpretation, /무엇을 피하려 했는지|피하려 한 순간/);
  const { getDreamClauses } = load(root + '/src/services/DreamNarrative.ts');
  const { hasEventPolarityConflict } = load(root + '/src/utils/dreamEventPolarity.ts');
  assert.deepEqual(getDreamClauses('내용은 하나도 생각이 안 납니다.'), []);
  assert.equal(getDreamClauses('역 앞에 갔어요 표를 한참 보고 있었어요 버스에 타지 않았어요').length, 3);
  for (const [source, claim] of [
    ['빨간 문은 열리지 않았다.', '빨간 문이 열렸다.'],
    ['친구와 만나지 못했다.', '친구를 다시 만났다.'],
    ['기차를 타고 싶어서 정류장에 섰다.', '기차를 탔다.'],
    ['컵에 있던 물은 쏟아지지도 않았다.', '물이 쏟아졌다.'],
    ['한 걸음 건너려고 했지만 그 자리에 있었다.', '강을 건넜다.'],
    ['통화는 연결되지 않았다.', '통화가 연결됐다.'],
    ['문이 열렸다.', '문이 열리지 않았다.'],
  ]) assert.ok(hasEventPolarityConflict([source], claim), `${source} / ${claim}`);
  assert.ok(!hasEventPolarityConflict(['첫 문은 열리지 않았다.', '두 번째 문은 열렸다.'], '두 번째 문은 열렸다.'));
  const noOpening = '복도의 문이 열리지 않았다. 문 앞에서 허리에 있던 수첩을 꺼내 이름을 적었다.';
  const noOpeningExcerpts = getDreamNarrative(noOpening);
  const unreliable = {
    primaryEvidence: 'A', secondaryEvidence: 'B',
    interpretation: '복도의 문이 열렸다. 문 앞에서 수첩을 꺼내 이름을 적은 행동은 앞의 막힌 상황에서 이어지는 반응으로 볼 수 있어요.',
    question: '복도의 문을 열었을 때 어떤 느낌이었나요?',
  };
  const reliable = readGuidedDreamAnalysis(JSON.stringify(unreliable), noOpeningExcerpts, '', noOpening);
  assert.doesNotMatch(reliable.reading, /문이 열렸다/);
  assert.equal(reliable.followUp, '');
  const longSentence = '학교 뒤편 오래된 복도에서 천장과 밝은 문양을 한동안 본 다음 주머니 모서리를 만져 보며 일어났지만 '.repeat(3) +
    '마지막에 문 손잡이를 돌려도 문이 열리지 않았다.';
  const selected = getDreamNarrative(longSentence);
  assert.ok(selected.some(line => line.text.includes('문이 열리지 않았다.')), 'retain the action at the end of an overlong clause');
  assert.ok(selected.every(line => longSentence.includes(line.text)), 'no generated wording in excerpts');
  const withReality = readGuidedDreamAnalysis(JSON.stringify({
    ...unreliable, interpretation: reliable.reading + ' 이 장면은 현실 속 행동을 바꾸려는 욕구입니다.',
  }), noOpeningExcerpts, '', noOpening);
  assert.equal(withReality.reading, reliable.reading);
  const quotedOrder = '책에서 ‘오늘 날씨를 써’라는 문장을 읽었다. 책을 덮고 창가로 걸어가 조약돌을 보았다.';
  const quotedResult = readGuidedDreamAnalysis(JSON.stringify({
    primaryEvidence: 'A', secondaryEvidence: 'B',
    interpretation: '책을 덮고 창가로 걸어가는 사이에 시선이 글에서 조약돌로 옮겨 갔어요. 책의 명령을 따르는 과정에서 새로운 것을 보았어요.',
    question: '책의 명령을 따르는 동안 창가는 어떤 느낌이었나요?',
  }), getDreamNarrative(quotedOrder), '', quotedOrder);
  assert.doesNotMatch(quotedResult.reading, /명령을 따르는/);
  assert.equal(quotedResult.followUp, '');
  const longerDiary = [
    '마을 입구에 서 있었다.',
    '좁은 길가에 붉은 화분이 놓여 있었다.',
    '문 앞에서 가만히 기다렸다.',
    '그런데 발걸음이 가까워지자 내 앞으로 나온 사람에게 바로 상자를 건네기로 했다.',
    '옆에는 지붕과 담장이 보였다.',
    '마지막에는 창가에 선 채 저녁빛을 보았다.',
  ];
  const longExcerpts = getDreamNarrative(longerDiary.join(' '));
  assert.ok(longExcerpts.some(line => line.text.includes('상자를 건네기로 했다') && line.turningPoint));
  assert.ok(longExcerpts.some(line => line.text === longerDiary[2]), 'retain context before the main transition');
  assert.equal(longExcerpts.at(-1).text, longerDiary.at(-1));
  console.log('PASS: learned turning point, source-bound native analysis and ungrounded-response fallback');
  assert.ok(!fs.readFileSync(root + '/src/services/LocalAIService.ts', 'utf8').includes('fetch('));
  console.log('PASS: backup validation, HTML escaping, concurrent saves, corruption preservation, local date, AI parsing and offline fallback');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
