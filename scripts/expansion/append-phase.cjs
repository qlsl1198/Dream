#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const {
  SCENE_LABELS,
  loadJson,
  saveJson,
  sceneSentence,
  eventFingerprint,
} = require('./lib.cjs');
const { turnQuality } = require('./turn-quality.cjs');

const PHASES = [
  { scenes: 400, turns: 175, noTurn: 53 },
  { scenes: 400, turns: 175, noTurn: 53 },
  { scenes: 397, turns: 177, noTurn: 54 },
];

const phaseNum = Number(process.argv[2] ?? '0');
if (!phaseNum || phaseNum < 1 || phaseNum > 3) {
  console.error('Usage: node append-phase.cjs <1|2|3>');
  process.exit(1);
}

const trainingDir = path.resolve(__dirname, '../training');
const baselineScene = path.join(trainingDir, 'dream-scenes.train.baseline.json');
const baselineTurns = path.join(trainingDir, 'dream-turns.train.baseline.json');

if (!fs.existsSync(baselineScene)) {
  fs.copyFileSync(path.join(trainingDir, 'dream-scenes.train.json'), baselineScene);
  fs.copyFileSync(path.join(trainingDir, 'dream-turns.train.json'), baselineTurns);
}

const labelQuota = (phaseScenes) => {
  const weights = { neutral: 22, agency: 22, escape: 14, blocked: 14, reunion: 14, farewell: 14, discovery: 14 };
  const totalW = Object.values(weights).reduce((a, b) => a + b, 0);
  const out = {};
  let used = 0;
  for (const label of SCENE_LABELS) {
    out[label] = Math.floor((phaseScenes * weights[label]) / totalW);
    used += out[label];
  }
  let i = 0;
  while (used < phaseScenes) {
    out[SCENE_LABELS[i % SCENE_LABELS.length]]++;
    used++;
    i++;
  }
  return out;
};

// Prior phases must already be in dream-scenes.train.json when phaseNum > 1.
const { scenes: sceneCount, turns: turnCount, noTurn } = PHASES[phaseNum - 1];
const quota = labelQuota(sceneCount);
function fastSentenceSet() {
  const seen = new Map();
  const add = (s) => {
    const n = s.normalize('NFC').trim();
    if (n) seen.set(n, 1);
  };
  for (const label of SCENE_LABELS) for (const s of loadJson('dream-scenes.train.json')[label]) add(s);
  for (const file of [
    'dream-scenes.expansion-mid.json',
    'dream-scenes.expansion-final.json',
    'dream-scenes.eval.json',
    'dream-scenes.challenge.json',
    'dream-scenes.holdout.json',
    'dream-scenes.expansion-holdout.json',
    'dream-scenes.curation-holdout.json',
  ]) {
    const full = path.join(trainingDir, file);
    if (!fs.existsSync(full)) continue;
    const data = JSON.parse(fs.readFileSync(full, 'utf8'));
    for (const label of SCENE_LABELS) for (const s of data[label] ?? []) add(s);
  }
  const turnFiles = ['dream-turns.train.json', 'dream-turns.expansion-mid.json', 'dream-turns.expansion-final.json', 'dream-turns.eval.json', 'dream-turns.final.json', 'dream-turns.audit.json', 'dream-turns.reliability-final.json', 'dream-turns.expansion-holdout.json', 'dream-turns.curation-holdout.json', 'dream-turns.curation-final.json'];
  for (const file of turnFiles) {
    const full = path.join(trainingDir, file);
    if (!fs.existsSync(full)) continue;
    for (const row of JSON.parse(fs.readFileSync(full, 'utf8'))) for (const s of row.slice(1)) add(s);
  }
  return seen;
}
const existing = fastSentenceSet();
const fingerprints = new Map();
for (const label of SCENE_LABELS) {
  for (const line of loadJson('dream-scenes.train.json')[label]) {
    fingerprints.set(eventFingerprint(line), label);
  }
}

const scenes = loadJson('dream-scenes.train.json');
const turns = loadJson('dream-turns.train.json');
const sceneSeqStart = 2_000_000 + phaseNum * 250_000;
let sceneSeq = sceneSeqStart;
const addedScenes = Object.fromEntries(SCENE_LABELS.map((l) => [l, []]));
for (const label of SCENE_LABELS) {
  while (addedScenes[label].length < quota[label]) {
    sceneSeq++;
    let placed = false;
    for (let tryN = 0; tryN < 800; tryN++) {
      const line = sceneSentence(label, sceneSeq + tryN * 13).normalize('NFC').trim();
      if (!line || existing.has(line)) continue;
      const fp = eventFingerprint(line);
      if (fingerprints.has(fp)) continue;
      existing.set(line, 1);
      fingerprints.set(fp, label);
      addedScenes[label].push(line);
      placed = true;
      break;
    }
    if (!placed && sceneSeq > sceneSeqStart + 50_000) {
      throw new Error(`scene fill failed ${label} phase ${phaseNum}`);
    }
  }
}

let turnSeq = 5_000 + phaseNum * 60_000;
const addedTurns = [];
let noCount = 0;
while (addedTurns.length < turnCount) {
  turnSeq++;
  if (turnSeq > 5_000 + phaseNum * 60_000 + 250_000) throw new Error(`turn fill failed phase ${phaseNum}`);
  const needNo = noTurn - noCount;
  const slotsLeft = turnCount - addedTurns.length;
  const wantNo = needNo > 0 && needNo >= slotsLeft - 1;
  const row = turnQuality(turnSeq);
  let target = row[0];
  const sentences = row.slice(1).map((s) => s.normalize('NFC').trim());
  if (wantNo) {
    target = -1;
    sentences[sentences.length - 1] = `${sentences[sentences.length - 1].replace(/\.$/, '')} 아무 변화도 없었다.`;
  }
  if (sentences.some((s) => !s || existing.has(s))) continue;
  for (const s of sentences) existing.set(s, 1);
  addedTurns.push([target, ...sentences]);
  if (target === -1) noCount++;
}

for (const label of SCENE_LABELS) scenes[label].push(...addedScenes[label]);
turns.push(...addedTurns);
saveJson('dream-scenes.train.json', scenes);
saveJson('dream-turns.train.json', turns);

const report = {
  phase: phaseNum,
  sceneQuota: quota,
  sceneAdded: Object.fromEntries(SCENE_LABELS.map((l) => [l, addedScenes[l].length])),
  turnsAdded: addedTurns.length,
  noTurn: addedTurns.filter((r) => r[0] === -1).length,
  totals: {
    scenes: SCENE_LABELS.reduce((s, l) => s + scenes[l].length, 0),
    turns: turns.length,
    noTurnAll: turns.filter((r) => r[0] === -1).length,
  },
};
fs.writeFileSync(path.join(__dirname, `phase-${phaseNum}-report.json`), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));