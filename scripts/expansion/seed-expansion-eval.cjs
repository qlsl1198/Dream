#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { SCENE_LABELS, saveJson, collectAllSentences, sceneSentence, turnNarrative } = require('./lib.cjs');

const trainingDir = path.resolve(__dirname, '../training');
for (const name of [
  'dream-scenes.expansion-mid.json',
  'dream-scenes.expansion-final.json',
  'dream-turns.expansion-mid.json',
  'dream-turns.expansion-final.json',
]) {
  const full = path.join(trainingDir, name);
  if (fs.existsSync(full)) fs.unlinkSync(full);
}

function buildSceneSet(count, seedStart) {
  const out = Object.fromEntries(SCENE_LABELS.map((l) => [l, []]));
  const existing = collectAllSentences();
  let seq = seedStart;
  const perLabel = Math.floor(count / SCENE_LABELS.length);
  let extra = count - perLabel * SCENE_LABELS.length;
  const quota = Object.fromEntries(SCENE_LABELS.map((l) => [l, perLabel + (extra-- > 0 ? 1 : 0)]));
  for (const label of SCENE_LABELS) {
    while (out[label].length < quota[label]) {
      seq++;
      if (seq > seedStart + count * 800) throw new Error(`Stuck generating scenes for ${label}`);
      const line = sceneSentence(label, seq + 1_000_000).normalize('NFC').trim();
      if (existing.has(line)) continue;
      existing.set(line, 1);
      out[label].push(line);
    }
  }
  return out;
}

function buildTurnSet(count, seedStart) {
  const existing = collectAllSentences();
  const rows = [];
  let seq = seedStart;
  while (rows.length < count) {
    seq++;
    if (seq > seedStart + count * 800) throw new Error('Stuck generating turns eval');
    const row = turnNarrative(seq + 120000);
    const sentences = row.slice(1).map((s) => s.normalize('NFC').trim());
    if (sentences.some((s) => existing.has(s))) continue;
    for (const s of sentences) existing.set(s, 1);
    rows.push([row[0], ...sentences]);
  }
  return rows;
}

saveJson('dream-scenes.expansion-mid.json', buildSceneSet(200, 1000));
saveJson('dream-scenes.expansion-final.json', buildSceneSet(150, 3000));
saveJson('dream-turns.expansion-mid.json', buildTurnSet(100, 2000));
saveJson('dream-turns.expansion-final.json', buildTurnSet(80, 4000));
console.log('Seeded expansion mid/final eval sets.');