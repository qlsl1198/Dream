import type { DreamExcerpt } from './DreamNarrative';

export interface ReflectionOption {
  heading: string;
  angle: string;
  question: string;
  activity: string;
}

export function buildDreamReflectionOptions(
  excerpts: DreamExcerpt[],
  scene: ReflectionOption | null,
  emotion: { label: string; question: string },
): ReflectionOption[] {
  if (excerpts.length === 0) return [];
  const [first] = excerpts;
  const last = excerpts[excerpts.length - 1];
  const quotes = excerpts.map(({ text }) => text).join(' ');
  const hasVividSound = /(?:윙윙|박자|신호등 소리|목소리가|소리만)/u.test(quotes);
  const weighted: Array<{ priority: number; option: ReflectionOption }> = [];
  const add = (priority: number, option: ReflectionOption) => weighted.push({ priority, option });
  if (scene) add(5, scene);
  if (emotion.label) {
    add(4, {
      heading: `표시한 감정 · ${emotion.label}`,
      angle: `표시한 감정은 ‘${emotion.label}’입니다. 그 느낌이 가장 또렷했던 순간을 장면 속에서 찾아볼 수 있어요.`,
      question: emotion.question,
      activity: `‘${emotion.label}’에 가장 가까웠던 장면을 하나 고르고, 그 앞이나 뒤의 느낌을 한 단어로 덧붙여 보세요.`,
    });
  }
  if (excerpts.length > 1) {
    add(2, {
      heading: '첫 장면과 끝 장면 사이',
      angle: '장면을 순서대로 읽으면, 처음에 눈길이 간 부분과 끝까지 기억에 남은 부분을 따로 돌아볼 수 있어요.',
      question: '첫 장면과 마지막 장면을 비교하면 무엇이 달라졌고, 무엇은 그대로였나요?',
      activity: '꿈의 첫 장면과 마지막 장면을 한 문장씩 적고, 그 사이 바뀐 행동이나 감정에 표시해 보세요.',
    });
  }
  if (/(?:친구|옆 사람|동료|가족|누군가|눈이 마주|목소리)/u.test(quotes)) {
    add(3, {
      heading: '사람 사이에 남은 순간',
      angle: '다른 사람에 관한 장면은 그 사람이 한 행동과 내가 주목한 부분을 나눠서 돌아볼 수 있어요.',
      question: '상대가 실제로 한 행동과, 그때 내가 기대했던 일이 따로 있었나요?',
      activity: '상대가 한 행동과 내가 한 행동을 한 줄씩 적어 보세요. 기억나지 않는 쪽은 비워 두세요.',
    });
  }
  const sense = /(?:소리|박자|윙윙|목소리|노래|울렸)/u.test(quotes) ? '소리'
    : /(?:맨발|젖은|차가운|따뜻|난간|손에|온기)/u.test(quotes) ? '촉감'
    : /(?:달빛|불빛|색|햇빛|어두|밝은)/u.test(quotes) ? '빛이나 색' : '';
  add(hasVividSound ? 5 : sense ? 3 : 1, {
    heading: sense ? `기억에 남은 ${sense}` : '한 장면 더 살피기',
    angle: sense ? `꿈 전체보다 ${sense} 한 가지가 더 선명하게 남았는지 살펴볼 수 있어요.`
      : '장면을 한 번 더 읽으면서 눈에 띄는 행동이나 물건 하나에 주의를 기울여 보세요.',
    question: sense ? `기억나는 ${sense} 중 어느 순간이 가장 또렷한가요?`
      : `「${last.text}」에서 마음에 남는 것은 행동, 분위기, 사람 중 어느 쪽인가요?`,
    activity: sense ? `기억에 남은 ${sense} 하나를 적고, 그때 있던 장소나 하던 일을 옆에 덧붙여 보세요.`
      : `「${first.text}」에서 가장 생생한 부분에 밑줄을 긋고, 눈앞에 있었던 것을 하나 더 적어 보세요.`,
  });
  return weighted.sort((a, b) => b.priority - a.priority).map(({ option }) => option);
}

export function readDreamReflectionSelection(raw: string, options: ReflectionOption[]): number[] {
  const response = raw.trim();
  const selection = response.match(/^(?:선택\s*[:：]\s*)?([1-9])(?:번)?(?:\s*[,，/·]\s*([1-9])(?:번)?)?\s*[.。]?$/u);
  if (selection) {
    const indices = [...new Set(selection.slice(1).filter(Boolean).map(id => Number(id) - 1))];
    return indices.every(index => index < options.length) ? indices : [];
  }

  // The system model sometimes echoes the chosen catalog entry. Accept only exact copies.
  const echo = response.match(/^([1-9])(?:[.)]|번)[,.:]?\s+([^\n]+)$/u);
  if (!echo) return [];
  const index = Number(echo[1]) - 1;
  const option = options[index];
  if (!option) return [];
  const normalize = (text: string) => text.replace(/[.?。？]$/u, '');
  const expected = [option.heading, option.question, `${option.heading} · ${option.question}`];
  return expected.some(text => normalize(text) === normalize(echo[2])) ? [index] : [];
}
