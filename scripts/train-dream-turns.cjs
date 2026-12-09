const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { turningPointFeatures, findTurningPoint } = require('../src/utils/dreamTurningPoint.ts');
const training = require('./training/dream-turns.train.json');
const evaluation = require('./training/dream-turns.eval.json');
const holdout = require('./training/dream-turns.final.json');
const audit = require('./training/dream-turns.audit.json');
const freshHoldout = require('./training/dream-turns.reliability-final.json');

const output = path.resolve(__dirname, '../src/data/dreamTurningPointModel.json');
const seen = new Set();
for (const [target, ...sentences] of [...training, ...evaluation, ...holdout, ...audit, ...freshHoldout]) {
  assert(Number.isInteger(target) && target >= -1 && target < sentences.length);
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
const independent = score('Prior holdout', holdout);
const reliability = score('Complex / no-transition audit', audit);
const frozen = score('Reliability holdout', freshHoldout);
const unconfirmed = freshHoldout.filter(([target]) => target === -1);
const abstentions = unconfirmed.filter(([, ...sentences]) => findTurningPoint(sentences, weights) === -1).length;
console.log(`Reliability holdout no-transition abstentions: ${abstentions}/${unconfirmed.length}.`);
const serialized = JSON.stringify(weights, null, 2) + '\n';
assert(development.hits >= 13 && independent.hits >= 7 && reliability.hits >= 13 && frozen.hits >= 7 && abstentions >= 3, 'Turning-point model must retain its regression and abstention scores');
if (process.argv.includes('--check')) assert.equal(fs.readFileSync(output, 'utf8'), serialized);
else fs.writeFileSync(output, serialized);
