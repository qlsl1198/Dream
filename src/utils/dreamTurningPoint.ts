const CUES = {
  transition: /(?:그런데|그러자|그때|그러다|하지만|갑자기|대신|결국|이윽고|뒤늦게|하는 순간|자마자|했는데)/u,
  choice: /(?:골랐|선택|정했|결심|마음을 먹|기로 했|하기로|바꿨|포기)/u,
  revealed: /(?:나타났|드러났|발견|찾아냈|열리|열어 보|숨어 있|꺼냈|알아봤|알게 됐|알아챘)/u,
  outcome: /(?:사라졌|끊겼|떨어졌|멈췄|쏟아졌|터졌|쓰러졌|굳었|잠겼|막혔|퍼졌|풀렸|도착했|갈라졌|정전|녹아|바뀌)/u,
  blocked: /(?:못했|없었|수 없|않았|않아|열리지|못 나|못 찾|안 내|안 나|오지 않)/u,
  resolution: /(?:수 있었|마침내|길이 열렸|찾던 .{0,16}(?:찾|돌아)|열리자|풀리자|대답했|응답했|인사했)/u,
  response: /(?:뛰어|달아|도망|숨었|피했|놓았|붙잡|끌어|내밀|돌아서|일어|두드|돌아|건넸|노래|울었|달렸|줍|주웠|눌렀)/u,
  emotion: /(?:겁이|기뻤|무서|놀랐|안심|슬펐|울컥|당황|긴장|편안|후련|아쉬|반가)/u,
  still: /(?:가만히|그대로|한동안|그냥|아무 일|그뿐|계속 서)/u,
  setting: /(?:(?<!수 )있었다|보였다|놓여|걸려|앉아 있|흐렸|밝았|어두웠|들렸다|입고 있)/u,
} as const;

export function turningPointFeatures(text: string): Record<string, number> {
  return {
    ...Object.fromEntries(Object.entries(CUES).map(([name, pattern]) => [name, Number(pattern.test(text))])),
    length: Math.min(text.length / 60, 1),
  };
}

export function turningPointScore(text: string, weights: Record<string, number>): number {
  return Object.entries(turningPointFeatures(text))
    .reduce((score, [feature, value]) => score + value * (weights[feature] ?? 0), 0);
}

export function findTurningPoint(clauses: string[], weights: Record<string, number>): number {
  let best = -1;
  let score = 0.65;
  clauses.forEach((clause, index) => {
    const candidate = turningPointScore(clause, weights);
    if (candidate > score) {
      score = candidate;
      best = index;
    }
  });
  return best;
}
