#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '../..');
const BASELINE = '3876139';
const baselineDir = path.join(__dirname, 'baselines', BASELINE);

function run(cmd, env = {}) {
  console.log(`\n$ ${cmd}`);
  execSync(cmd, {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', ...env },
    shell: '/bin/bash',
  });
}

function ensureBaselineModels() {
  fs.mkdirSync(baselineDir, { recursive: true });
  const scene = path.join(baselineDir, 'dreamSceneModel.json');
  const turns = path.join(baselineDir, 'dreamTurningPointModel.json');
  if (!fs.existsSync(scene)) {
    fs.writeFileSync(scene, execSync(`git show ${BASELINE}:src/data/dreamSceneModel.json`, { cwd: ROOT, encoding: 'utf8' }));
  }
  if (!fs.existsSync(turns)) {
    fs.writeFileSync(turns, execSync(`git show ${BASELINE}:src/data/dreamTurningPointModel.json`, { cwd: ROOT, encoding: 'utf8' }));
  }
}

ensureBaselineModels();
run('node scripts/expansion/seed-expansion-eval.cjs');

const sceneBaseline = path.join(ROOT, 'scripts/training/dream-scenes.train.baseline.json');
if (!fs.existsSync(sceneBaseline)) {
  fs.copyFileSync(path.join(ROOT, 'scripts/training/dream-scenes.train.json'), sceneBaseline);
  fs.copyFileSync(path.join(ROOT, 'scripts/training/dream-turns.train.json'), path.join(ROOT, 'scripts/training/dream-turns.train.baseline.json'));
}

for (const phase of [1, 2, 3]) {
  run(`node scripts/expansion/append-phase.cjs ${phase}`);
  run(`npm run train:dream-scenes -- --baseline "${path.join(baselineDir, 'dreamSceneModel.json')}"`);
  run(`npm run train:dream-turns -- --baseline "${path.join(baselineDir, 'dreamTurningPointModel.json')}"`);
}

run(`npm run train:dream-scenes -- --check --baseline "${path.join(baselineDir, 'dreamSceneModel.json')}"`);
run(`npm run train:dream-turns -- --check --baseline "${path.join(baselineDir, 'dreamTurningPointModel.json')}"`);
run('DREAM_EVAL_EXPANSION_FINAL=1 npm run train:dream-scenes -- --check --baseline "' + path.join(baselineDir, 'dreamSceneModel.json') + '"');
run('DREAM_EVAL_EXPANSION_FINAL=1 npm run train:dream-turns -- --check --baseline "' + path.join(baselineDir, 'dreamTurningPointModel.json') + '"');
run('npm run typecheck');
run('npm test');
run('git diff --check');