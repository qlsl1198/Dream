const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { turningPointFeatures, findTurningPoint } = require('../src/utils/dreamTurningPoint.ts');
const training = require('./training/dream-turns.train.json');
const evaluation = require('./training/dream-turns.eval.json');
const holdout = require('./training/dream-turns.final.json');
const audit = require('./training/dream-turns.audit.json');
const freshHoldout = require('./training/dream-turns.reliability-final.json');
const expansionHoldout = require('./training/dream-turns.expansion-holdout.json');
const curationHoldout = require('./training/dream-turns.curation-holdout.json');
const curationFinal = require('./training/dream-turns.curation-final.json');
const expansionMid = fs.existsSync(path.join(__dirname, 'training/dream-turns.expansion-mid.json'))
  ? require('./training/dream-turns.expansion-mid.json')
  : null;
const expansionFinal = process.env.DREAM_EVAL_EXPANSION_FINAL === '1' && fs.existsSync(path.join(__dirname, 'training/dream-turns.expansion-final.json'))
  ? require('./training/dream-turns.expansion-final.json')
  : null;

const output = path.resolve(__dirname, '../src/data/dreamTurningPointModel.json');
const seen = new Set();
for (const [target, ...sentences] of [...training, ...evaluation, ...holdout, ...audit, ...freshHoldout, ...expansionHoldout, ...curationHoldout, ...curationFinal, ...(expansionMid ?? []), ...(expansionFinal ?? [])]) {
  assert(Number.isInteger(target) && target >= -1 && target < sentences.length);
  for (const sentence of sentences) {
    const normalized = sentence.normalize('NFC').trim();
    assert(normalized && !seen.has(normalized), 'Training and evaluation must have distinct, nonempty sentences');
    seen.add(normalized);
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

function score(label, rows, candidate = weights) {
  const hits = rows.filter(([target, ...sentences]) => findTurningPoint(sentences, candidate) === target).length;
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

function scoreWithAbstentions(label, rows, candidate) {
  score(label, rows, candidate);
  const withoutTransition = rows.filter(([target]) => target === -1);
  const abstained = withoutTransition.filter(([, ...sentences]) => findTurningPoint(sentences, candidate) === -1).length;
  console.log(`${label} no-transition abstentions: ${abstained}/${withoutTransition.length}.`);
}
scoreWithAbstentions('Data expansion holdout', expansionHoldout, weights);
scoreWithAbstentions('Local curation diagnostic', curationHoldout, weights);
scoreWithAbstentions('Local curation final holdout', curationFinal, weights);
if (expansionMid) scoreWithAbstentions('Expansion mid holdout', expansionMid, weights);
if (expansionFinal) scoreWithAbstentions('Expansion final holdout', expansionFinal, weights);

const baselineIndex = process.argv.indexOf('--baseline');
if (baselineIndex !== -1) {
  assert(process.argv[baselineIndex + 1], 'Pass a model JSON path after --baseline');
  const baseline = JSON.parse(fs.readFileSync(process.argv[baselineIndex + 1], 'utf8'));
  score('Baseline development', evaluation, baseline);
  score('Baseline prior holdout', holdout, baseline);
  score('Baseline complex / no-transition audit', audit, baseline);
  score('Baseline reliability holdout', freshHoldout, baseline);
  scoreWithAbstentions('Baseline data expansion holdout', expansionHoldout, baseline);
  scoreWithAbstentions('Baseline local curation diagnostic', curationHoldout, baseline);
  scoreWithAbstentions('Baseline local curation final holdout', curationFinal, baseline);
  if (expansionMid) scoreWithAbstentions('Baseline expansion mid holdout', expansionMid, baseline);
  if (expansionFinal) scoreWithAbstentions('Baseline expansion final holdout', expansionFinal, baseline);
}
const serialized = JSON.stringify(weights, null, 2) + '\n';
assert(development.hits >= 13 && independent.hits >= 7 && reliability.hits >= 13 && frozen.hits >= 7 && abstentions >= 3, 'Turning-point model must retain its regression and abstention scores');
if (process.argv.includes('--check')) assert.equal(fs.readFileSync(output, 'utf8'), serialized);
else fs.writeFileSync(output, serialized);
