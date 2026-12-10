const fs = require('node:fs');
const path = require('node:path');

const SCENE_LABELS = ['escape', 'blocked', 'reunion', 'farewell', 'discovery', 'agency', 'neutral'];
const TRAINING_DIR = path.resolve(__dirname, '../training');

function loadJson(name) {
  return JSON.parse(fs.readFileSync(path.join(TRAINING_DIR, name), 'utf8'));
}

function saveJson(name, data) {
  fs.writeFileSync(path.join(TRAINING_DIR, name), JSON.stringify(data, null, 2) + '\n');
}

function particles(word, type) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  const batchim = code >= 0 && code % 28 !== 0;
  const map = {
    subject: batchim ? '이' : '가',
    object: batchim ? '을' : '를',
    topic: batchim ? '은' : '는',
    with: batchim ? '과' : '와',
    dative: '에게',
  };
  return word + map[type];
}

function collectAllSentences(extraFiles = []) {
  const seen = new Map();
  const files = [
    'dream-scenes.train.json',
    'dream-scenes.variants.json',
    'dream-scenes.eval.json',
    'dream-scenes.challenge.json',
    'dream-scenes.holdout.json',
    'dream-scenes.expansion-holdout.json',
    'dream-scenes.curation-holdout.json',
    'dream-scenes.expansion-mid.json',
    'dream-scenes.expansion-final.json',
    'dream-turns.train.json',
    'dream-turns.eval.json',
    'dream-turns.final.json',
    'dream-turns.audit.json',
    'dream-turns.reliability-final.json',
    'dream-turns.expansion-holdout.json',
    'dream-turns.curation-holdout.json',
    'dream-turns.curation-final.json',
    'dream-turns.expansion-mid.json',
    'dream-turns.expansion-final.json',
    ...extraFiles,
  ];
  const particlesRe = /\{[^{}]+\}([이가을를은는과와])?/g;
  const expandParticles = { 이: '이가', 가: '이가', 을: '을를', 를: '을를', 은: '은는', 는: '은는', 과: '과와', 와: '과와' };
  function expand(template) {
    const match = /\{([^{}]+)\}([이가을를은는과와])?/.exec(template);
    if (!match) return [template];
    const [slot, options, particle] = match;
    return options.split('|').flatMap((option) => {
      const last = option.charCodeAt(option.length - 1) - 0xac00;
      const withP = particle ? option + expandParticles[particle][last % 28 === 0 ? 1 : 0] : option;
      return expand(template.slice(0, match.index) + withP + template.slice(match.index + slot.length));
    });
  }
  for (const file of files) {
    const full = path.join(TRAINING_DIR, file);
    if (!fs.existsSync(full)) continue;
    const data = JSON.parse(fs.readFileSync(full, 'utf8'));
    if (Array.isArray(data)) {
      for (const row of data) for (const s of row.slice(1)) add(s, file);
    } else if (file.includes('variants')) {
      for (const label of SCENE_LABELS) {
        for (const template of data[label]) {
          if (particlesRe.test(template)) for (const s of expand(template)) add(s, file);
        }
      }
    } else {
      for (const label of SCENE_LABELS) for (const s of data[label] ?? []) add(s, file);
    }
  }
  function add(s) {
    const n = s.normalize('NFC').trim();
    if (!n) return;
    seen.set(n, (seen.get(n) ?? 0) + 1);
  }
  return seen;
}

function eventFingerprint(sentence) {
  return sentence
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .replace(/(복도|마당|역 플랫폼|교실|병원 로비|시장 골목|강변|온실|지하실|옥상|항구|숲길|사무실|체육관|서점|주차장|터널|다리 위|카페|창고)/g, '{장소}')
    .replace(/(친구|동생|형|선생님|동료|이웃|가족|낯선 사람|옛 동창|간호사)/g, '{인물}')
    .trim();
}

module.exports = {
  SCENE_LABELS,
  loadJson,
  saveJson,
  collectAllSentences,
  particles,
  eventFingerprint,
};