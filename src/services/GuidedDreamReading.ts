import type { DreamExcerpt } from './DreamNarrative';
import { hasEventPolarityConflict } from '../utils/dreamEventPolarity';

const UNSUPPORTED = /(?:징조|예언|예고하|병을 앓|진단(?:됩니다|이에요|입니다)|반드시 .*일어|현실에서 실제로|무의식이 보내는|억압된 욕망|확실히 증명)/u;
const PRIVATE_MOTIVE = /(?:욕구|의지|의도|태도|주저|성격|트라우마|무의식|현실(?:에서|의|과|에| 속))/gu;
const EMOTION_CLAIM = /(?:실망|죄책감|안도감|기대감|기대로 바뀌|고립감|절망|당황|공포|분노|기쁨|슬픔|두려움|불안)/gu;
const UNSTATED_OUTCOME = /(?:노력|기록|표현|대응|선택|그리기)(?:이|가|에|을)?\s+(?:실패|좌절)/u;
const CLAIMED_OBEDIENCE = /(?:명령|지시|요구)[^.!?。！？]{0,12}(?:따르|따랐|실행했)|시키는 대로 (?:했|움직였)/u;
const RECORDED_OBEDIENCE = /(?:명령|지시|요구)[^.!?。！？]{0,12}(?:따랐|따라서 움직였|실행했)|시키는 대로 (?:했|움직였)/u;
const COMMON = /^(?:그리고|그러나|장면|순간|이번|원문|느낌|때문|나타|달라|어떤|무엇|있었|있다|한다|했다|했다는|보였|것은|해요|사람|당신)/u;

function anchors(text: string): Set<string> {
  const stems = (text.normalize('NFC').match(/[가-힣]{2,}/gu) ?? [])
    .filter(word => !COMMON.test(word))
    .map(word => word.replace(/(?:에서|에게|으로|까지|부터|에는|이|가|을|를|은|는|에|도|과|와)$/u, ''))
    .filter(word => word.length >= 2);
  return new Set(stems.map(word => word.slice(0, Math.min(3, word.length))));
}

export function readGuidedDreamAnalysis(raw: string, excerpts: DreamExcerpt[], recordedEmotion = '', original?: string) {
  let fields: unknown;
  try {
    fields = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof fields !== 'object' || !fields) return null;
  const { primaryEvidence, secondaryEvidence, interpretation, question } = fields as Record<string, unknown>;
  if (typeof primaryEvidence !== 'string' || typeof secondaryEvidence !== 'string' ||
    typeof interpretation !== 'string' || typeof question !== 'string') return null;

  const primary = excerpts.find(excerpt => excerpt.id === primaryEvidence.trim());
  const secondaryId = secondaryEvidence.trim();
  const secondary = excerpts.find(excerpt => excerpt.id === secondaryId && excerpt !== primary);
  if (!primary || (secondaryId && !secondary)) return null;
  const proposed = interpretation.trim();
  const followUp = question.trim().replace(/([?？])[.。]+$/u, '$1');
  if (proposed.length > 350 || /[\r\n]/u.test(proposed) || UNSUPPORTED.test(proposed)) return null;

  const cited = excerpts.filter(excerpt => excerpt === primary || excerpt === secondary);
  const source = excerpts.map(excerpt => excerpt.text);
  const events = original ? [original] : source;
  const allEvidenceText = source.join(' ');
  const reading = proposed.split(/(?<=[.!?。！？])\s+/u)
    .filter(sentence => !hasEventPolarityConflict(events, sentence) &&
      (sentence.match(PRIVATE_MOTIVE) ?? []).every(word => allEvidenceText.includes(word)) &&
      (sentence.match(EMOTION_CLAIM) ?? []).every(word => allEvidenceText.includes(word) || recordedEmotion === word) &&
      (!UNSTATED_OUTCOME.test(sentence) || UNSTATED_OUTCOME.test(allEvidenceText)) &&
      (!CLAIMED_OBEDIENCE.test(sentence) || RECORDED_OBEDIENCE.test(allEvidenceText)))
    .join(' ');
  if (reading.length < 32) return null;

  const readingAnchors = anchors(reading);
  const citedAnchors = anchors(cited.map(excerpt => excerpt.text).join(' '));
  if (![...readingAnchors].some(word => citedAnchors.has(word))) return null;

  // If the model mentioned another actual scene in its reading, show that source too.
  const corroborating = excerpts.find(excerpt => !cited.includes(excerpt) &&
    [...anchors(excerpt.text)].filter(word => readingAnchors.has(word) && !citedAnchors.has(word)).length >= 2);
  const evidence = excerpts.filter(excerpt => cited.includes(excerpt) || excerpt === corroborating);
  const keywords = anchors(evidence.map(excerpt => excerpt.text).join(' '));
  const validQuestion = followUp.length >= 10 && followUp.length <= 160 &&
    /[?？]$/u.test(followUp) && !/[\r\n]/u.test(followUp) && !UNSUPPORTED.test(followUp) &&
    !hasEventPolarityConflict(events, followUp) &&
    (!CLAIMED_OBEDIENCE.test(followUp) || RECORDED_OBEDIENCE.test(allEvidenceText)) &&
    [...anchors(followUp)].some(word => keywords.has(word));
  return { primary, evidence, reading, followUp: validQuestion ? followUp : '' };
}
