const CUES = {
  nonEvent: /(?:일은 없었|일어난 건 아니|일어난 것은 아니|난 것은 아니|난 건 아니|장면은 없었|기억나지 않|기억이 나지 않|기억에 남은 것은.{0,18}뿐|실제로 .{0,15}(?:지는 않|지 않|못했)|꿈은 아니|그저 .{0,18}(?:보기만|보고만)|아무 .{0,10}없었)/u,
  unrealized: /(?:상상(?:을\s*)?(?:했|하|만|이\s*들)|생각만\s*(?:했|하)|떠올렸지만|(?:한|난|린|진|간|온|힌|된)\s+(?:건|게|것은)\s+아니었|(?:사람|이는|사람은)\s+(?:아무도\s+)?없었|(?:그대로|가만히)\s+.{0,15}(?:뿐|있기만))/u,
  projected: /(?:줄 알|줄만 알|상상했|생각했|만약|였다면|았더라면|을지도|것 같았)/u,
  blockedAction: /(?:(?:문고리|걸쇠|손잡이|통로|차단기).{0,22}(?:굳|잠겨|막혀|걸려).{0,22}(?:들어갈|움직일|나갈|지날)\s+수\s+없|(?:문|통로|출구).{0,10}(?:잠겨|막혀).{0,18}(?:들어가지|나가지|지나가지)\s+못)/u,
  revealedArtifact: /(?:(?:들추|열어 보|넘기|들어 올리|뜯어 보)[^.!?]{0,14}(?:에서|안에|뒤에|밑에|틈에)[^.!?]{0,26}(?:나왔|나와|드러났|찾아냈)|(?:당기자|누르자|밀자)[^.!?]{0,26}(?:봉투|쪽지|열쇠|사진|표|편지)(?:가|이)\s+(?:떨어졌|굴러 나왔|나왔))/u,
  responseAfterChange: /(?:(?:는데|지만|자|서|으니|때문에)\s+.{0,38}(?:돌아섰|다른 .{0,14}골랐|내려놓|들고 (?:나갔|갔)|대답했|방향을 바꿨|건넸|적었|기록했|밀었|도와|따라갔|틈으로 들어갔|바꿔 적|포기했))/u,
  deliberateAction: /(?:밀어 넣었|틈으로 들어갔|자리를 비켜|이름을 적|건네기로|내려놓고|바꿔 적었|대고 답했|먼저 건넸|접어 넣었|옮겨 두었)/u,
  transition: /(?:그런데|그러자|그때|그러다|하지만|갑자기|대신|결국|이윽고|뒤늦게|하는 순간|자마자|했는데)/u,
  choice: /(?:골랐|선택|정했|결심|마음을 먹|기로 했|하기로|바꿨|포기)/u,
  revealed: /(?:나타났|나타나자|드러났|발견|찾아냈|열리|열어 보|숨어 있|꺼냈|알아봤|알게 됐|알아챘)/u,
  outcome: /(?:사라졌|끊겼|떨어졌|멈췄|쏟아졌|터졌|쓰러졌|굳었|잠겼|막혔|퍼졌|풀렸|도착했|갈라졌|정전|녹아|바뀌)/u,
  blocked: /(?:못했|없었|수 없|않았|않아|열리지|못 나|못 찾|안 내|안 나|오지 않)/u,
  resolution: /(?:수 있었|마침내|길이 열렸|찾던 .{0,16}(?:찾|돌아)|열리자|풀리자|대고 답했|대답했|응답했|인사했)/u,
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
  let score = 0.4;
  clauses.forEach((clause, index) => {
    const candidate = turningPointScore(clause, weights);
    if (candidate > score) {
      score = candidate;
      best = index;
    }
  });
  return best;
}
