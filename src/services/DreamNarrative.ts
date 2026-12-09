import turningPointModel from '../data/dreamTurningPointModel.json';
import { findTurningPoint, turningPointScore } from '../utils/dreamTurningPoint';

export type DreamExcerpt = { id: string; text: string; turningPoint: boolean };
const TURN = /(?=\s+(?:그러다(?:가)?|그런데|그러자|그때|갑자기|하지만|그러더니|결국|잠시 뒤|그 다음(?:에)?|대신|이어서)(?:\s|,))/u;
const UNPUNCTUATED_END = /(?<=(?:했어요|였어요|있었어요|없었어요|됐어요|갔어요|봤어요|했음|했어|봤어|갔어|이었다|했다|없었다|있었다))\s+(?=[가-힣])/u;
const FORGETTING = /^(?:꿈은?\s*)?(?:(?:내용(?:은|이)?\s*|장면(?:은|이)?\s*|아무것도\s*|잘\s*|하나도\s*)*(?:기억(?:이\s*)?\s*(?:안\s*(?:나|남|나요|난다|납니다)|나지\s*않(?:아|아요|는다|습니다))|생각(?:이\s*)?\s*안\s*(?:나|나요|난다|납니다)))[.!?\s]*$/u;
const MAX_EXCERPT_LENGTH = 120;

function excerpt(text: string): string {
  if (text.length <= MAX_EXCERPT_LENGTH) return text;
  const end = text.slice(-MAX_EXCERPT_LENGTH);
  const boundary = end.indexOf(' ');
  // Keep the terminating action and its polarity, rather than truncating their inflections.
  return (boundary >= 0 && boundary < 25 ? end.slice(boundary + 1) : end).trim();
}

export function getDreamClauses(content: string): string[] {
  const text = content.trim();
  if (FORGETTING.test(text) || (text.match(/[\p{L}\p{N}]/gu)?.length ?? 0) < 8) return [];
  return text.split(/(?<=[.!?。！？])\s+|\n+/u)
    .flatMap(line => line.split(UNPUNCTUATED_END))
    .flatMap(line => line.length > MAX_EXCERPT_LENGTH ? line.split(TURN) : [line])
    .map(line => line.trim())
    .filter(line => (line.match(/[\p{L}\p{N}]/gu)?.length ?? 0) >= 6);
}

export function getDreamNarrative(content: string): DreamExcerpt[] {
  const clauses = getDreamClauses(content);
  const last = clauses.length - 1;
  const pivot = findTurningPoint(clauses, turningPointModel);
  const interior = clauses.map((clause, index) => ({ index, score: turningPointScore(clause, turningPointModel) }))
    .filter(({ index }) => index > 0 && index < last && index !== pivot)
    .sort((a, b) => b.score - a.score);
  const middle = pivot >= 2 ? pivot - 1 : interior[0]?.index;
  const positions = [...new Set([0, pivot, middle ?? -1, last])].filter(index => index >= 0 && index <= last)
    .sort((a, b) => a - b);
  const picks = new Map<string, boolean>();
  for (const index of positions) {
    const text = excerpt(clauses[index]);
    picks.set(text, index === pivot || picks.get(text) === true);
  }
  return [...picks].map(([text, turningPoint], index) => ({
    id: String.fromCharCode(65 + index), text, turningPoint,
  }));
}
