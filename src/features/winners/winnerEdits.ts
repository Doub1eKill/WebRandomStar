/**
 * Pure edits on the winner list (the control window sends the result with setWinners).
 */
import { MAX_WINNERS, WinnerAnnouncement, WinnerEntry } from '@/types/session.ts';

export interface AwardChoice {
  /** Short button label. */
  label: string;
  /** What goes on screen (" · " starts the smaller second line). */
  value: string;
}

export interface AwardGroup {
  title: string;
  /** Shown under the group, e.g. the announcing order. */
  note?: string;
  awards: AwardChoice[];
}

/** Per category: runner-up 2 first, then the winner, and runner-up 1 receives last (show order). */
const finals = (category: string): AwardChoice[] => [
  { label: 'รองชนะเลิศอันดับ 2', value: `รางวัลรองชนะเลิศอันดับ 2 · ประเภท${category}` },
  { label: 'ชนะเลิศ', value: `รางวัลชนะเลิศ · ประเภท${category}` },
  { label: 'รองชนะเลิศอันดับ 1', value: `รางวัลรองชนะเลิศอันดับ 1 · ประเภท${category}` }
];

const FINALS_NOTE = 'ลำดับประกาศ: รองฯ 2 → ชนะเลิศ → รองฯ 1 (รับทีหลัง)';

/** The event's rounds and awards (from the operator, 2026-11-29), in announcing order. */
export const AWARD_GROUPS: AwardGroup[] = [
  {
    title: 'รอบประกาศ Top 3',
    awards: [
      { label: 'ขวัญใจสโมสรนักศึกษา', value: 'รางวัลขวัญใจสโมสรนักศึกษา' },
      { label: 'ขวัญใจอดีตนายกสโมสรฯ ปี 67', value: 'รางวัลขวัญใจอดีตนายกสโมสรนักศึกษา · ปี 67' },
      { label: 'Top 3 เดือน', value: 'Top 3 เดือน' },
      { label: 'Top 3 ดาว', value: 'Top 3 ดาว' },
      { label: 'Top 3 ดาวปฏิภาณ', value: 'Top 3 ดาวปฏิภาณ' },
      { label: 'Popular Vote', value: 'รางวัล Popular Vote' }
    ]
  },
  { title: 'ประกาศผู้ชนะ · ประเภทเดือน', note: FINALS_NOTE, awards: finals('เดือน') },
  { title: 'ประกาศผู้ชนะ · ประเภทดาว', note: FINALS_NOTE, awards: finals('ดาว') },
  { title: 'ประกาศผู้ชนะ · ประเภทดาวปฏิภาณ', note: FINALS_NOTE, awards: finals('ดาวปฏิภาณ') },
  { title: 'อื่น ๆ', awards: [{ label: 'THE WINNER', value: 'THE WINNER' }] }
];

/** Every award text, for the suggestion list of the award fields (any text can be typed). */
export const AWARD_SUGGESTIONS: string[] = AWARD_GROUPS.flatMap(g => g.awards.map(a => a.value));

export const isWinner = (winners: WinnerEntry[], contestantId: string): boolean =>
  winners.some(w => w.contestantId === contestantId);

/** Add the contestant at the end (no-op when full), or take them off when already listed. */
export function toggleWinner(winners: WinnerEntry[], contestantId: string): WinnerEntry[] {
  if (isWinner(winners, contestantId)) return winners.filter(w => w.contestantId !== contestantId);
  if (winners.length >= MAX_WINNERS) return winners;
  return [...winners, { contestantId, award: '' }];
}

export function removeWinner(winners: WinnerEntry[], contestantId: string): WinnerEntry[] {
  return winners.filter(w => w.contestantId !== contestantId);
}

/** Move a winner one place left (-1) or right (+1) on the stage; ends stay put. */
export function moveWinner(winners: WinnerEntry[], contestantId: string, delta: -1 | 1): WinnerEntry[] {
  const from = winners.findIndex(w => w.contestantId === contestantId);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= winners.length) return winners;
  const out = winners.slice();
  [out[from], out[to]] = [out[to], out[from]];
  return out;
}

export function setWinnerAward(winners: WinnerEntry[], contestantId: string, award: string): WinnerEntry[] {
  return winners.map(w => (w.contestantId === contestantId ? { ...w, award } : w));
}

/** Drop winners whose contestant no longer exists (deleted from the list). */
export function knownWinners(winners: WinnerEntry[], contestantIds: ReadonlySet<string>): WinnerEntry[] {
  return winners.filter(w => contestantIds.has(w.contestantId));
}

/** Is the prepared heading and list exactly what is on the winner screen now? */
export function isSameAsAnnounced(headline: string, winners: WinnerEntry[], announcement?: WinnerAnnouncement): boolean {
  if (!announcement || announcement.headline !== headline || announcement.winners.length !== winners.length) return false;
  return announcement.winners.every((w, i) => w.contestantId === winners[i].contestantId && w.award === winners[i].award);
}
