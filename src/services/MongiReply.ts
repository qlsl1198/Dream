import { matchSymbolEvidence } from '../data/dreamSymbols';
import { getDreamNarrative, type DreamExcerpt } from './DreamNarrative';
import type { SceneLabel } from '../utils/dreamSceneClassifier';

export type MongiContext = { focus: DreamExcerpt; scene: SceneLabel | null; question?: string };
export type MongiReply = { message: string; more: string; originalQuestion?: string };

const questions: Record<SceneLabel, string> = {
  escape: '잠깐이라도 숨을 돌릴 수 있는 곳이 있었나요?',
  blocked: '뜻대로 되지 않은 순간이 있다면, 그다음엔 뭘 했나요?',
  reunion: '다시 만난 순간이 있다면, 어떤 표정이 떠오르나요?',
  farewell: '헤어지는 장면이 있었다면, 마지막에 뭐가 보였나요?',
  discovery: '새로 눈에 들어온 게 있다면, 가장 먼저 뭘 했나요?',
  agency: '방향을 고른 순간이 있다면, 무엇이 눈에 띄었나요?',
  neutral: '그때 가까이서 들린 소리도 있나요?',
};

// Reuse the interpretation's selected excerpt. While typing, bound local work to the latest fragment.
export function getMongiReply(content: string, emotion: string, context?: MongiContext): MongiReply | undefined {
  const tail = content.slice(-320);
  const excerpts = context ? [] : getDreamNarrative(tail);
  const selected = context?.focus ?? excerpts.find(line => line.turningPoint) ?? excerpts.at(-1);
  const focus = selected?.text ?? tail;
  const scene = context?.scene;
  const pivot = selected?.turningPoint;
  // Only quote known nouns in draft previews.
  const clue = focus.match(/(?:^|\s)(소라껍데기|바닷가|난간|편지|엽서|연필|목소리|햇빛|달빛|신호등|창문|기차|골목|친구|우산|노래|복도|열쇠|정류장)(?=[이가은는의를을에와과로도만,!.?\s]|$)/u)?.[1]
    ?? matchSymbolEvidence(focus).find(({ keyword }) =>
      !/^(?:날아|뒤쫓|헤매|길잃|갓난|빨간|붉은|검은|피남|날다|죽다|떨어지다|쫓기다|올라가다|내려가다|.* .*|[0-9]+)$/u.test(keyword))?.keyword;
  if (!clue && !selected) return undefined;

  const more = scene ? questions[scene] : pivot ? '그 순간을 지나며 달라진 게 있나요?'
    : excerpts.length > 1 ? '첫 장면과 끝 장면 중 어디에 조금 더 머물고 싶나요?' : questions.neutral;
  if (emotion === 'fear' || emotion === 'sadness' || emotion === 'anger') {
    const support = emotion === 'fear' ? '무서웠다면 여기서 쉬어도 돼요.'
      : emotion === 'sadness' ? '슬픈 이야기도 천천히 들을게요.' : '잠깐 숨을 고르고 가도 좋아요.';
    return {
      message: clue ? `‘${clue}’ 이야기를 듣고 있어요. ${support}` : support,
      more: '더 말하지 않아도 괜찮아요. 몽이가 곁에 있을게요.',
    };
  }
  const question = context?.question?.replace(/는가[?？]$/u, '나요?').replace(/인가[?？]$/u, '인가요?');
  if (question && question.length <= 60 && /^[가-힣 ‘“’”「」,]+요[?？]$/u.test(question) &&
    !/진단|예언|운명|징조|무의식|트라우마|현실|명령|지시|비밀번호|연락처|시스템|프롬프트/u.test(question)) {
    return { message: question, more, originalQuestion: context?.question };
  }
  const invitation = emotion === 'joy' ? '어떤 순간을 한 번 더 보고 싶나요?'
    : emotion === 'surprise' ? '어디서 가장 놀랐나요?'
    : pivot ? '그때 어떤 느낌이 들었나요?' : '어떤 모습으로 기억에 남았나요?';
  if (clue) {
    const detail = emotion === 'joy' ? `‘${clue}’ 이야기에 귀가 쫑긋했어요.`
      : `몽이는 ‘${clue}’ 대목이 기억에 남아요.`;
    return { message: `${detail} ${invitation}`, more };
  }
  return {
    message: scene ? questions[scene] : pivot ? '이야기가 바뀌는 대목에서 귀가 쫑긋했어요.'
      : /소리|목소리|노래/u.test(focus) ? '몽이도 귀를 기울였어요. 어떤 소리였나요?'
      : /빛|색|어둠/u.test(focus) ? '몽이도 그려 보고 싶어요. 어떤 빛깔이었나요?' : invitation,
    more: scene ? invitation : more,
  };
}
