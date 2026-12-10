const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { SCENE_LABELS, classifyDreamScene, getSceneFeatures } = require('../src/utils/dreamSceneClassifier.ts');
const training = require('./training/dream-scenes.train.json');
const variants = require('./training/dream-scenes.variants.json');
const regression = require('./training/dream-scenes.eval.json');
const challenge = require('./training/dream-scenes.challenge.json');
const holdout = require('./training/dream-scenes.holdout.json');
const expansionHoldout = require('./training/dream-scenes.expansion-holdout.json');
const curationHoldout = require('./training/dream-scenes.curation-holdout.json');
const expansionMid = fs.existsSync(path.join(__dirname, 'training/dream-scenes.expansion-mid.json'))
  ? require('./training/dream-scenes.expansion-mid.json')
  : null;
const expansionFinal = process.env.DREAM_EVAL_EXPANSION_FINAL === '1' && fs.existsSync(path.join(__dirname, 'training/dream-scenes.expansion-final.json'))
  ? require('./training/dream-scenes.expansion-final.json')
  : null;

const MAX_FEATURES_PER_LABEL = 240;
const SMOOTHING = 0.5;
const TEMPLATE_WEIGHT = 2;
const OUTPUT = path.resolve(__dirname, '../src/data/dreamSceneModel.json');
const trainedOn = new Set();
const totals = new Map();
const particles = { 이: '이가', 가: '이가', 을: '을를', 를: '을를', 은: '은는', 는: '은는', 과: '과와', 와: '과와' };

function expand(template) {
  const match = /\{([^{}]+)\}([이가을를은는과와])?/.exec(template);
  if (!match) return [template];
  const [slot, options, particle] = match;
  return options.split('|').flatMap(option => {
    const lastSyllable = option.charCodeAt(option.length - 1) - 0xac00;
    const withParticle = particle ? option + particles[particle][lastSyllable % 28 === 0 ? 1 : 0] : option;
    return expand(template.slice(0, match.index) + withParticle + template.slice(match.index + slot.length));
  });
}

function countExamples(label) {
  const counts = new Map();
  let mass = 0;

  const add = (example, weight) => {
    const normalized = example.normalize('NFC').trim();
    assert(normalized && !/[{}]/.test(normalized) && !trainedOn.has(normalized), `Duplicate or invalid training example in ${label}: ${example}`);
    trainedOn.add(normalized);
    for (const feature of getSceneFeatures(normalized)) {
      counts.set(feature, (counts.get(feature) ?? 0) + weight);
      totals.set(feature, (totals.get(feature) ?? 0) + weight);
    }
  };

  for (const example of training[label]) {
    add(example, 1);
    mass++;
  }
  for (const template of variants[label]) {
    const expanded = expand(template);
    assert(expanded.length > 1, `Expected alternate wording in the ${label} template`);
    for (const example of expanded) add(example, TEMPLATE_WEIGHT / expanded.length);
    mass += TEMPLATE_WEIGHT;
  }
  return { counts, mass };
}

for (const set of [training, variants, regression, challenge, holdout, expansionHoldout, curationHoldout, ...(expansionMid ? [expansionMid] : []), ...(expansionFinal ? [expansionFinal] : [])]) assert.deepEqual(Object.keys(set), SCENE_LABELS);
const countsByLabel = SCENE_LABELS.map(countExamples);
const totalMass = countsByLabel.reduce((sum, item) => sum + item.mass, 0);

const weights = Object.fromEntries(SCENE_LABELS.map((label, index) => {
  const { counts, mass } = countsByLabel[index];
  const otherMass = totalMass - mass;
  const features = [...counts.entries()].filter(([, count]) => count >= 1.25).map(([feature, count]) => {
    const positiveRate = (count + SMOOTHING) / (mass + 2 * SMOOTHING);
    const negativeRate = (totals.get(feature) - count + SMOOTHING) / (otherMass + 2 * SMOOTHING);
    const lengthWeight = feature.length === 2 ? 0.6 : 1;
    return [feature, Number((Math.log(positiveRate / negativeRate) * lengthWeight).toFixed(3))];
  });
  features.sort((a, b) => b[1] - a[1]);
  return [label, Object.fromEntries(features.filter(([, weight]) => weight > 0).slice(0, MAX_FEATURES_PER_LABEL))];
}));
const model = { version: 1, weights };
const serialized = JSON.stringify(model, null, 2) + '\n';

const evaluatedOn = new Set();
for (const set of [regression, challenge, holdout, expansionHoldout, curationHoldout, ...(expansionMid ? [expansionMid] : []), ...(expansionFinal ? [expansionFinal] : [])]) {
  for (const example of Object.values(set).flat()) {
    const normalized = example.normalize('NFC').trim();
    assert(normalized && !trainedOn.has(normalized) && !evaluatedOn.has(normalized),
      `Duplicate, empty, or previously trained evaluation example: ${example}`);
    evaluatedOn.add(normalized);
  }
}

function evaluate(name, set, candidateModel) {
  let correct = 0;
  let total = 0;
  let missedCues = 0;
  let wrongLabels = 0;
  let neutralErrors = 0;
  const breakdown = [];
  for (const label of SCENE_LABELS) {
    let correctForLabel = 0;
    for (const example of set[label]) {
      const prediction = classifyDreamScene(example, candidateModel) ?? 'neutral';
      if (prediction === label) correctForLabel++;
      else if (prediction === 'neutral') missedCues++;
      else {
        wrongLabels++;
        if (label === 'neutral') neutralErrors++;
      }
      total++;
    }
    breakdown.push(`${label} ${correctForLabel}/${set[label].length}`);
    correct += correctForLabel;
  }
  console.log(`${name}: ${correct}/${total} correct, ${missedCues} missed cues, ${wrongLabels} wrong labels (${neutralErrors} neutral false positives).`);
  console.log(breakdown.join(' · '));
  return { correct, total, wrongLabels, neutralErrors };
}

console.log(`Trained on ${trainedOn.size} synthetic examples from ${Object.values(training).flat().length} original examples and ${Object.values(variants).flat().length} wording families.`);
const regressionResult = evaluate('Regression set', regression, model);
const challengeResult = evaluate('Challenge set', challenge, model);
const holdoutResult = evaluate('Holdout set', holdout, model);
evaluate('Data expansion holdout set', expansionHoldout, model);
evaluate('Local curation holdout set', curationHoldout, model);
if (expansionMid) evaluate('Expansion mid holdout set', expansionMid, model);
if (expansionFinal) evaluate('Expansion final holdout set', expansionFinal, model);
const baselineIndex = process.argv.indexOf('--baseline');
if (baselineIndex !== -1) {
  assert(process.argv[baselineIndex + 1], 'Pass a model JSON path after --baseline');
  const baseline = JSON.parse(fs.readFileSync(process.argv[baselineIndex + 1], 'utf8'));
  evaluate('Baseline regression set', regression, baseline);
  evaluate('Baseline challenge set', challenge, baseline);
  evaluate('Baseline holdout set', holdout, baseline);
  evaluate('Baseline data expansion holdout set', expansionHoldout, baseline);
  evaluate('Baseline local curation holdout set', curationHoldout, baseline);
  if (expansionMid) evaluate('Baseline expansion mid holdout set', expansionMid, baseline);
  if (expansionFinal) evaluate('Baseline expansion final holdout set', expansionFinal, baseline);
}

assert(regressionResult.correct >= 35 && regressionResult.wrongLabels <= 3, 'Keep the original regression score and limit incorrect cues.');
assert(challengeResult.correct >= 53 && challengeResult.neutralErrors <= 4, 'Maintain the challenge score and neutral abstentions.');

assert(holdoutResult.correct >= 27 && holdoutResult.neutralErrors <= 1, 'Maintain the holdout score and neutral abstentions.');

if (process.argv.includes('--check')) {
  assert.equal(fs.readFileSync(OUTPUT, 'utf8'), serialized, 'Retrain the bundled model with npm run train:dream-scenes');
} else {
  fs.writeFileSync(OUTPUT, serialized);
  console.log(`Wrote ${path.relative(process.cwd(), OUTPUT)} (${Buffer.byteLength(serialized)} bytes)`);
}
