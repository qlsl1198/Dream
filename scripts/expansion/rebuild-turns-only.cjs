#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { loadJson, saveJson } = require('./lib.cjs');
const { turnQuality } = require('./turn-quality.cjs');

const trainingDir = path.resolve(__dirname, '../training');
const PHASES = [
  { turns: 175, noTurn: 53 },
  { turns: 175, noTurn: 53 },
  { turns: 177, noTurn: 54 },
];

fs.copyFileSync(path.join(trainingDir, 'dream-turns.train.baseline.json'), path.join(trainingDir, 'dream-turns.train.json'));
const turns = loadJson('dream-turns.train.json');
const seen = new Set(turns.flatMap((r) => r.slice(1).map((s) => s.normalize('NFC').trim())));

for (let phase = 1; phase <= 3; phase++) {
  const { turns: turnCount, noTurn } = PHASES[phase - 1];
  let turnSeq = 5_000 + phase * 60_000;
  let noCount = 0;
  const added = [];
  while (added.length < turnCount) {
    turnSeq++;
    const needNo = noTurn - noCount;
    const slotsLeft = turnCount - added.length;
    const wantNo = needNo > 0 && needNo >= slotsLeft - 1;
    const row = turnQuality(turnSeq);
    let target = row[0];
    const sentences = row.slice(1).map((s) => s.normalize('NFC').trim());
    if (wantNo) {
      target = -1;
      sentences[sentences.length - 1] = `${sentences[sentences.length - 1].replace(/\.$/, '')} 아무 변화도 없었다.`;
    }
    if (sentences.some((s) => !s || seen.has(s))) continue;
    for (const s of sentences) seen.add(s);
    added.push([target, ...sentences]);
    if (target === -1) noCount++;
  }
  turns.push(...added);
  console.log(`phase ${phase}`, added.length, 'noTurn', noCount);
}
saveJson('dream-turns.train.json', turns);
console.log('total', turns.length, 'noTurn', turns.filter((r) => r[0] === -1).length);