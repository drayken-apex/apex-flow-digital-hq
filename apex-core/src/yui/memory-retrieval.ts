// Deterministic, model-independent memory retrieval.
// This is lightweight keyword relevance ranking, NOT semantic vector search.
import type { MemoryRecord } from "./runtime.js";

export type RankedMemory = MemoryRecord & { stale: boolean; relevance: number };
const STOP = new Set("a an and are as at be by can do does for from has have how i in is it my of on or our should that the their there these this to us was what when where which who why will with would you your".split(" "));
function terms(text: string): string[] {
  return [...new Set((text.toLowerCase().match(/[a-z0-9_-]{3,}/g) ?? []).filter((t) => !STOP.has(t)))].slice(0, 70);
}
export function selectRelevantMemories(
  memories: Array<MemoryRecord & { stale: boolean }>,
  question: string,
  limit = 12,
): RankedMemory[] {
  const keys = terms(question);
  const capped = Math.max(0, Math.min(30, Math.floor(limit)));
  return memories
    .filter((r) => !r.stale && r.content && r.subject && r.source)
    .map((r) => {
      const subject = r.subject.toLowerCase();
      const content = r.content.toLowerCase();
      let hits = 0;
      for (const key of keys) {
        if (subject.includes(key)) hits += 5;
        else if (content.includes(key)) hits += 1.5;
      }
      const importance = Math.max(0, Math.min(1, Number(r.importance) || 0));
      const confidence = Math.max(0, Math.min(1, Number(r.confidence) || 0));
      // A relevant specific fact wins over high-importance but unrelated data.
      return { ...r, relevance: hits * 10 + importance * 2 + confidence };
    })
    .sort((a, b) => b.relevance - a.relevance || b.observed_at.localeCompare(a.observed_at))
    .slice(0, capped);
}
