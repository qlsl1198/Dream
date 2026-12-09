const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');


const root = path.resolve(__dirname, '..');
const args = new Set(process.argv.slice(2));
const fixtureSet = args.has('--audit') ? 'audit' : args.has('--context') ? 'context' : args.has('--holdout') ? 'holdout' : '';
const fixtures = require(`./evaluation/dream-interpretations${fixtureSet ? '.' + fixtureSet : ''}.json`);
const base = process.env.DREAM_EVAL_BASE || '6c4c4a18a970a704ee21ab353dab2bbb237d8dcb';

function loadInterpreter(read, native) {
  const cache = new Map();
  function load(file) {
    if (!path.extname(file)) file += '.ts';
    if (cache.has(file)) return cache.get(file).exports;
    const module = { exports: {} };
    cache.set(file, module);
    const source = read(file);
    if (file.endsWith('.json')) {
      module.exports = JSON.parse(source);
      return module.exports;
    }
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
      fileName: file,
    });
    const localRequire = name => {
      if (name === 'react-native') return { Platform: { OS: 'ios' }, NativeModules: { DreamOnDeviceAI: native } };
      if (name === '@react-native-async-storage/async-storage') return { getItem: async () => null };
      assert(name.startsWith('.'), `Unexpected dependency in evaluation: ${name}`);
      return load(path.normalize(path.join(path.dirname(file), name)));
    };
    // Load the checked-in TypeScript without booting React Native. Only storage and the model bridge are mocked.
    new Function('require', 'module', 'exports', '__DEV__', outputText)(localRequire, module, module.exports, false);
    return module.exports;
  }
  return load('src/services/DreamInterpreter.ts').dreamInterpreter;
}

async function evaluate() {
  const requests = [];
  const runs = [];
  const versions = [
    ['previous', file => execFileSync('git', ['show', `${base}:${file}`], { cwd: root, encoding: 'utf8' })],
    ['current', file => fs.readFileSync(path.join(root, file), 'utf8')],
  ];
  for (const [version, read] of versions) {
    if (args.has('--current-only') && version === 'previous') continue;
    let bridgeCall;
    const native = {
      status: async () => ({ available: true }),
      cancel() {},
      generate: async (instructions, prompt) => bridgeCall(instructions, prompt, false),
      analyze: async (instructions, prompt) => bridgeCall(instructions, prompt, true),
    };
    const interpreter = loadInterpreter(read, native);
    for (const fixture of fixtures) {
      const { text, emotion } = fixture;
      const offline = await interpreter.analyzeDream(text, emotion, true);
      let requestIndex = null;
      if (args.has('--live')) {
        bridgeCall = (instructions, prompt, guided) => {
          requestIndex = requests.push({ instructions, prompt, guided }) - 1;
          return '';
        };
        await interpreter.analyzeDream(text, emotion);
      }
      runs.push({ fixture, version, offline, requestIndex, interpreter, replay: modelAnswer => {
        bridgeCall = () => {
          if (modelAnswer.error) throw new Error(modelAnswer.error);
          return modelAnswer.response;
        };
      } });
    }
  }

  const results = [];
  const moduleCache = requests.length ? fs.mkdtempSync(path.join(os.tmpdir(), 'dream-swift-eval-')) : null;
  let modelAnswers = [];
  try {
    if (moduleCache) {
      const executable = path.join(moduleCache, 'dream-model');
      const env = { ...process.env, CLANG_MODULE_CACHE_PATH: moduleCache };
      execFileSync('swiftc', [
        '-module-cache-path', moduleCache, '-o', executable,
        path.join(root, 'ios/DreamInterpreterApp/GuidedDreamAnalysis.swift'),
        path.join(root, 'scripts/evaluation/RunDreamModel.swift'),
      ], { env, cwd: root, timeout: 90_000 });
      const output = execFileSync(executable, [], {
        cwd: root, input: JSON.stringify(requests), encoding: 'utf8', timeout: 300_000,
      });
      modelAnswers = output.trim().split('\n').map(line => JSON.parse(line));
      assert.equal(modelAnswers.length, requests.length);
    }
  } finally {
    if (moduleCache) fs.rmSync(moduleCache, { recursive: true, force: true });
  }

  for (const run of runs) {
    const { fixture, version, offline, requestIndex, interpreter, replay } = run;
    if (!args.has('--live')) {
      results.push({ fixture, version, offline });
      continue;
    }
    const model = requestIndex === null ? null : modelAnswers[requestIndex];
    if (model) replay(model);
    const live = await interpreter.analyzeDream(fixture.text, fixture.emotion);
    results.push({ fixture, version, offline, live, model });
  }

  for (const row of results) console.log(JSON.stringify(row));
}

evaluate().catch(error => { console.error(error); process.exitCode = 1; });
