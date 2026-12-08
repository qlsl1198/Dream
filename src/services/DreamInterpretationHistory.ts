import { matchSymbolEvidence } from '../data/dreamSymbols';
import { DreamStorage } from './DreamStorage';
import { FeedbackService } from './FeedbackService';

const RECENT_RECORD_LIMIT = 60;
const MAX_RECURRING_SYMBOLS = 3;

export async function getInterpretationHistory(
  evidence: ReturnType<typeof matchSymbolEvidence>,
  emotion: string,
  excludeDreamId?: string
) {
  const recurring = new Map(evidence.map(({ symbol }) => [
    symbol.id, { name: symbol.name, count: 0, sameEmotion: 0 },
  ]));
  let helpful = 0;
  let unhelpful = 0;

  if (recurring.size) {
    const [records, feedback] = await Promise.all([
      DreamStorage.getDreams().catch(() => []),
      FeedbackService.getInterpretationFeedback(),
    ]);
    const latestVotes = new Map(feedback.map(vote => [vote.dreamId, vote]));
    const recentRecords = records.filter(record => record.id !== excludeDreamId).slice(0, RECENT_RECORD_LIMIT);
    for (const record of recentRecords) {
      let related = false;
      for (const { symbol } of matchSymbolEvidence(record.content)) {
        const stats = recurring.get(symbol.id);
        if (!stats) continue;
        stats.count++;
        if (emotion && record.emotion === emotion) stats.sameEmotion++;
        related = true;
      }
      if (!related || !record.interpretation || record.interpretationStale) continue;
      const vote = latestVotes.get(record.id);
      if (!vote || vote.interpretedAt !== record.interpretedAt) continue;
      if (vote.isAccurate) helpful++;
      else unhelpful++;
    }
  }

  return {
    recurring: [...recurring.values()]
      .filter(symbol => symbol.count > 0)
      .sort((a, b) => b.count - a.count || b.sameEmotion - a.sameEmotion)
      .slice(0, MAX_RECURRING_SYMBOLS),
    needsDifferentApproach: unhelpful > helpful,
  };
}

export type InterpretationHistory = Awaited<ReturnType<typeof getInterpretationHistory>>;
