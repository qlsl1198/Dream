export const SCENE_LABELS = ['escape', 'blocked', 'reunion', 'farewell', 'discovery', 'agency', 'neutral'] as const;
export type SceneLabel = (typeof SCENE_LABELS)[number];
export type SceneModel = {
  version: number;
  weights: Record<SceneLabel, Record<string, number>>;
};

// Syllable n-grams preserve some overlap across Korean inflections without a tokenizer.
export function getSceneFeatures(content: string): Set<string> {
  const features = new Set<string>();
  const words = content.normalize('NFC').match(/[가-힣]+/g) ?? [];
  for (const word of words) {
    for (let start = 0; start < word.length - 1; start++) {
      features.add(word.slice(start, start + 2));
      if (start + 2 < word.length) features.add(word.slice(start, start + 3));
    }
  }
  return features;
}

export function classifyDreamScene(content: string, model: SceneModel): Exclude<SceneLabel, 'neutral'> | null {
  if (model.version !== 1) return null;
  const features = getSceneFeatures(content);
  const ranked = SCENE_LABELS.map(label => {
    let score = 0;
    let matches = 0;
    for (const feature of features) {
      const weight = model.weights[label][feature];
      if (weight === undefined) continue;
      score += weight;
      matches++;
    }
    return { label, score, matches };
  }).sort((a, b) => b.score - a.score);

  const [best, next] = ranked;
  if (best.label === 'neutral' || best.matches < 3 || best.score < 4 || best.score - next.score < 2) {
    return null;
  }
  return best.label;
}
