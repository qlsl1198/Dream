#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const {
  SCENE_LABELS,
  loadJson,
  saveJson,
  collectAllSentences,
  sceneSentence,
  turnNarrative,
  eventFingerprint,
} = require('./lib.cjs');

const PHASES = [
  { scenes: 400, turns: 175, noTurn: 53 },
  { scenes: 400, turns: 175, noTurn: 53 },
  { scenes: 397, turns: 177, noTurn: 54 },
];

const labelQuota = (phaseScenes) => {
  const weights = { neutral: 22, agency: 22, escape: 14, blocked: 14, reunion: 14, farewell: 14, discovery: 14 };
  const totalW = Object.values(weights).reduce((a, b) => a + b, 0);
  const out = {};
  let used = 0;
  for (const label of SCENE_LABELS) {
    const n = Math.floor((phaseScenes * weights[label]) / totalW);
    out[label] = n;
    used += n;
  }
  let i = 0;
  while (used < phaseScenes) {
    const label = SCENE_LABELS[i % SCENE_LABELS.length];
    if (label === 'neutral' || label === 'agency' || used + 2 <= phaseScenes) {
      out[label]++;
      used++;
    }
    i++;
  }
  return out;
};

function addScenes(existing, fingerprints, quota, sceneSeqStart, report) {
  const added = Object.fromEntries(SCENE_LABELS.map((l) => [l, []]));
  let seq = sceneSeqStart;
  let excludedDup = 0;
  let excludedFamily = 0;
  for (const label of SCENE_LABELS) {
    while (added[label].length < quota[label]) {
      seq++;
      let accepted = false;
      for (let tryN = 0; tryN < 400; tryN++) {
        const line = sceneSentence(label, seq + tryN).normalize('NFC').trim();
        if (!line || existing.has(line)) {
          excludedDup++;
          continue;
        }
        const fp = eventFingerprint(line);
        if (fingerprints.has(fp)) {
          excludedFamily++;
          continue;
        }
        existing.set(line, 1);
        fingerprints.set(fp, label);
        added[label].push(line);
        accepted = true;
        break;
      }
      if (!accepted) throw new Error(`Could not fill label ${label} in phase`);
    }
  }
  report.sceneExcludedDup = excludedDup;
  report.sceneExcludedFamily = excludedFamily;
  return { added, nextSeq: seq + 400 };
}

function addTurns(existing, turnCount, noTurnTarget, turnSeqStart, report) {
  const added = [];
  let seq = turnSeqStart;
  let noTurn = 0;
  while (added.length < turnCount) {
    seq++;
    const row = turnNarrative(seq);
    if (row[0] === -1) noTurn++;
    else if (noTurn < noTurnTarget && (seq % 5 === 0 || added.length > turnCount - noTurnTarget + noTurn)) {
      // need more no-transition rows: rewrite last sentence to close without change
    }
    const sentences = row.slice(1).map((s) => s.normalize('NFC').trim());
    if (sentences.some((s) => !s || existing.has(s))) continue;
    if (noTurn > noTurnTarget && row[0] === -1 && turnCount - added.length > noTurnTarget - noTurn + 2) continue;
    if (noTurn < noTurnTarget && row[0] !== -1 && seq % 4 === 0) {
      const forced = [-1, ...sentences];
      forced[forced.length - 1] = `${sentences[sentences.length - 1].replace(/\.$/, '')}. 아무 변화도 없었다.`;
      for (const s of forced.slice(1)) existing.set(s, 1);
      added.push(forced);
      noTurn++;
      continue;
    }
    for (const s of sentences) existing.set(s, 1);
    added.push([row[0], ...sentences]);
  }
  report.turnNoTurn = added.filter((r) => r[0] === -1).length;
  return { added, nextSeq: seq + 50 };
}

function build() {
  const existing = collectAllSentences();
  const fingerprints = new Map();
  for (const label of SCENE_LABELS) {
    for (const line of loadJson('dream-scenes.train.json')[label]) {
      fingerprints.set(eventFingerprint(line), label);
    }
  }
  const scenes = loadJson('dream-scenes.train.json');
  const turns = loadJson('dream-turns.train.json');
  let sceneSeq = 20000;
  let turnSeq = 30000;
  const phaseReports = [];

  for (let p = 0; p < PHASES.length; p++) {
    const { scenes: sceneCount, turns: turnCount, noTurn } = PHASES[p];
    const report = { phase: p + 1, sceneQuota: labelQuota(sceneCount) };
    const { added: sceneBlock, nextSeq: ns } = addScenes(existing, fingerprints, report.sceneQuota, sceneSeq, report);
    sceneSeq = ns;
    const { added: turnBlock, nextSeq: nt } = addTurns(existing, turnCount, noTurn, turnSeq, report);
    turnSeq = nt;
    for (const label of SCENE_LABELS) scenes[label].push(...sceneBlock[label]);
    turns.push(...turnBlock);
    report.sceneAdded = Object.fromEntries(SCENE_LABELS.map((l) => [l, sceneBlock[l].length]));
    report.turnsAdded = turnBlock.length;
    phaseReports.push(report);
  }

  saveJson('dream-scenes.train.json', scenes);
  saveJson('dream-turns.train.json', turns);
  const totals = {
    scenes: SCENE_LABELS.reduce((s, l) => s + scenes[l].length, 0),
    turns: turns.length,
    noTurn: turns.filter((r) => r[0] === -1).length,
  };
  fs.writeFileSync(
    path.join(__dirname, 'phase-report.json'),
    JSON.stringify({ phases: phaseReports, totals }, null, 2) + '\n',
  );
  console.log('Phase build complete', totals);
}

build();