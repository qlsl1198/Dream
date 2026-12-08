export type DreamExcerpt = { id: string; text: string };
const TURN = /(?:^|\s)(?:그러다(?:가)?|그런데|그러자|그때|갑자기|하지만|그러더니|결국|잠시 뒤)(?:\s|,)/u;
const FORGETTING = /^(?:꿈은?\s*)?(?:(?:내용이?\s*|장면이?\s*|아무것도\s*|잘\s*|하나도\s*)*(?:기억(?:이\s*)?\s*(?:안\s*(?:나|남|나요|난다|납니다)|나지\s*않(?:아|아요|는다|습니다))|생각(?:이\s*)?\s*안\s*(?:나|나요|난다|납니다)))[.!?\s]*$/u;
const MAX_EXCERPT_LENGTH = 105;

function excerpt(text: string): string {
  if (text.length <= MAX_EXCERPT_LENGTH) return text;
  const start = text.slice(0, MAX_EXCERPT_LENGTH + 1);
  const boundary = start.lastIndexOf(' ');
  return start.slice(0, boundary >= 48 ? boundary : MAX_EXCERPT_LENGTH).trim();
}

export function getDreamNarrative(content: string): DreamExcerpt[] {
  const text = content.trim();
  if (FORGETTING.test(text) || (text.match(/[\p{L}\p{N}]/gu)?.length ?? 0) < 8) return [];
  const clauses = text.split(/(?<=[.!?。！？])\s+|\n+/u)
    .flatMap(line => {
      const turn = line.match(TURN)?.index;
      if (turn !== undefined && turn >= 12) return [line.slice(0, turn), line.slice(turn)];
      return [line];
    })
    .map(line => line.trim())
    .filter(line => (line.match(/[\p{L}\p{N}]/gu)?.length ?? 0) >= 6);

  const last = clauses.length - 1;
  const turn = clauses.findIndex((line, index) => index > 0 && index < last && TURN.test(line));
  const middle = last > 1 ? clauses[turn > 0 ? turn : Math.ceil(last / 2)] : undefined;
  const picks = [clauses[0], middle, last > 0 ? clauses[last] : undefined];
  return [...new Set(picks.filter((line): line is string => !!line).map(excerpt))]
    .map((text, index) => ({ id: String.fromCharCode(65 + index), text }));
}
