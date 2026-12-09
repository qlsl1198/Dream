const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { turningPointFeatures, findTurningPoint } = require('../src/utils/dreamTurningPoint.ts');
const training = require('./training/dream-turns.train.json');
const evaluation = require('./training/dream-turns.eval.json');
const holdout = require('./training/dream-turns.final.json');

const output = path.resolve(__dirname, '../src/data/dreamTurningPointModel.json');
const seen = new Set();
for (const [target, ...sentences] of [...training, ...evaluation, ...holdout]) {
  assert(Number.isInteger(target) && target >= 0 && target < sentences.length);
  for (const sentence of sentences) {
    assert(!seen.has(sentence), 'Training and evaluation must have distinct sentences');
    seen.add(sentence);
  }
}

const samples = training.flatMap(([target, ...sentences]) => sentences.map((sentence, i) => ({
  target: Number(i === target),
  features: Object.entries(turningPointFeatures(sentence)),
})));
const weights = Object.fromEntries(samples[0].features.map(([name]) => [name, 0]));
// Fit a regularized logistic classifier. Give the pivotal sentence and its distractors equal total weight.
for (let step = 0; step < 350; step++) {
  const gradient = Object.fromEntries(Object.keys(weights).map(name => [name, 0]));
  for (const sample of samples) {
    const score = sample.features.reduce((sum, [name, value]) => sum + weights[name] * value, 0);
    const error = (1 / (1 + Math.exp(-score)) - sample.target) * (sample.target ? 3 : 1);
    for (const [name, value] of sample.features) gradient[name] += error * value;
  }
  for (const name of Object.keys(weights)) weights[name] -= 0.6 * (gradient[name] / samples.length + 0.008 * weights[name]);
}
for (const name of Object.keys(weights)) weights[name] = Number(weights[name].toFixed(5));

function score(label, rows) {
  const hits = rows.filter(([target, ...sentences]) => findTurningPoint(sentences, weights) === target).length;
  const baseline = rows.filter(([target, ...sentences]) => Math.ceil((sentences.length - 1) / 2) === target).length;
  console.log(`${label}: top-1 ${hits}/${rows.length}, middle-sentence baseline ${baseline}/${rows.length}.`);
  return { hits, baseline };
}

console.log(`Turning point: trained on ${training.length} synthetic narratives (${samples.length} sentences).`);
const development = score('Development', evaluation);
const independent = score('Final holdout', holdout);
const serialized = JSON.stringify(weights, null, 2) + '\n';
assert(development.hits >= 13 && independent.hits > independent.baseline, 'Turning-point model must beat the middle-sentence baseline');
if (process.argv.includes('--check')) assert.equal(fs.readFileSync(output, 'utf8'), serialized);
else fs.writeFileSync(output, serialized);
