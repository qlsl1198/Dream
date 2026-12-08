const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { SCENE_LABELS, classifyDreamScene, getSceneFeatures } = require('../src/utils/dreamSceneClassifier.ts');
const training = require('./training/dream-scenes.train.json');
const evaluation = require('./training/dream-scenes.eval.json');

const MAX_FEATURES_PER_LABEL = 120;
const SMOOTHING = 0.5;
const OUTPUT = path.resolve(__dirname, '../src/data/dreamSceneModel.json');
const trainedOn = new Set();
const totals = new Map();

function countExamples(label, examples) {
  const counts = new Map();
  for (const example of examples) {
    const normalized = example.normalize('NFC').trim();
    assert(normalized && !trainedOn.has(normalized), `Duplicate or empty training example in ${label}`);
    trainedOn.add(normalized);
    for (const feature of getSceneFeatures(normalized)) {
      counts.set(feature, (counts.get(feature) ?? 0) + 1);
      totals.set(feature, (totals.get(feature) ?? 0) + 1);
    }
  }
  return counts;
}

assert.deepEqual(Object.keys(training), SCENE_LABELS);
assert.deepEqual(Object.keys(evaluation), SCENE_LABELS);
const countsByLabel = SCENE_LABELS.map(label => countExamples(label, training[label]));

const weights = Object.fromEntries(SCENE_LABELS.map((label, index) => {
  const counts = countsByLabel[index];
  const otherExamples = trainedOn.size - training[label].length;
  const features = [...counts.entries()].filter(([, count]) => count >= 2).map(([feature, count]) => {
    const positiveRate = (count + SMOOTHING) / (training[label].length + 2 * SMOOTHING);
    const negativeRate = (totals.get(feature) - count + SMOOTHING) / (otherExamples + 2 * SMOOTHING);
    const lengthWeight = feature.length === 2 ? 0.6 : 1;
    return [feature, Number((Math.log(positiveRate / negativeRate) * lengthWeight).toFixed(3))];
  });
  features.sort((a, b) => b[1] - a[1]);
  return [label, Object.fromEntries(features.filter(([, weight]) => weight > 0).slice(0, MAX_FEATURES_PER_LABEL))];
}));
const model = { version: 1, weights };
const serialized = JSON.stringify(model, null, 2) + '\n';

let correct = 0;
let total = 0;
let abstentions = 0;
let wrongWithLabel = 0;
const evaluatedOn = new Set();
for (const label of SCENE_LABELS) {
  let correctForLabel = 0;
  for (const example of evaluation[label]) {
    const normalized = example.normalize('NFC').trim();
    assert(normalized && !trainedOn.has(normalized) && !evaluatedOn.has(normalized),
      `Duplicate, empty, or previously trained evaluation example in ${label}`);
    evaluatedOn.add(normalized);
    const prediction = classifyDreamScene(example, model);
    if ((prediction ?? 'neutral') === label) correctForLabel++;
    else if (prediction) wrongWithLabel++;
    else abstentions++;
    total++;
  }
  console.log(`${label}: ${correctForLabel}/${evaluation[label].length}`);
  correct += correctForLabel;
}

console.log(`Trained on ${trainedOn.size} synthetic examples; evaluation: ${correct}/${total} correct, ${abstentions} missed cues, ${wrongWithLabel} wrong labels.`);
assert(correct >= Math.ceil(total * 0.75), 'Scene evaluation must reach at least 75% on the regression fixture.');
assert(wrongWithLabel <= 3, 'Scene evaluation must keep incorrect labels below four on the regression fixture.');

if (process.argv.includes('--check')) {
  assert.equal(fs.readFileSync(OUTPUT, 'utf8'), serialized, 'Retrain the bundled model with node scripts/train-dream-scenes.cjs');
} else {
  fs.writeFileSync(OUTPUT, serialized);
  console.log(`Wrote ${path.relative(process.cwd(), OUTPUT)} (${Buffer.byteLength(serialized)} bytes)`);
}
