/// <reference types="vite/client" />
/**
 * The show's music cues, read from the `music/` folder at the project root when the app is built.
 *
 * Like `Photo/` and `Winner/`, the folder is NOT in Git (commercial songs, public repository).
 * The running order and the moment each song is for are fixed here; each cue finds its file by the
 * start of the file name, so "Khalid - Better (Violin Cover) DSharp.mp3" or a re-downloaded copy
 * with a different suffix still matches. Video files (.mp4/.mov) play their sound track only.
 * A cue whose file is missing is listed as missing; add the file and rebuild.
 */
import { MusicTrack } from '@/types/music.ts';

export interface ShowCueSpec {
  id: string;
  /** When in the show this song plays (shown as the cue's heading). */
  moment: string;
  /** Title shown when the file is missing (what to put in music/). */
  expectedTitle: string;
  /** The file name must start with this (compared without spaces, punctuation or case). */
  match: string;
}

/** The order the user gave (2026-11-29). */
export const SHOW_CUE_SPECS: ShowCueSpec[] = [
  { id: 'opening', moment: 'เปิดงาน', expectedTitle: 'Opening', match: 'Opening' },
  { id: 'walk', moment: 'เดิน', expectedTitle: 'YOUNGOHM - แค่เธอแค่เธอ ft. KT KRATAE', match: 'YOUNGOHM' },
  { id: 'intro', moment: 'Keyword / ตอบคำถาม', expectedTitle: 'Intro', match: 'Intro' },
  { id: 'vote', moment: 'โหวต', expectedTitle: 'Imagine Dragons - Bones', match: 'Imagine Dragons - Bones' },
  { id: 'after-vote', moment: 'หลังโหวต', expectedTitle: 'Bye', match: 'Bye' },
  { id: 'results', moment: 'ประกาศผล', expectedTitle: 'Miss Universe Top 5 Announcement Soundtrack', match: 'Miss Universe Top 5' },
  { id: 'crown-invite', moment: 'เชิญมง', expectedTitle: 'Ellie Goulding - Love Me Like You Do (DSharp Violin Cover)', match: 'Ellie Goulding - Love Me Like You Do' },
  { id: 'crowning', moment: 'รับมง', expectedTitle: 'Khalid - "Better" (Violin Cover) | DSharp', match: 'Khalid - Better' },
  { id: 'final-walk', moment: 'ไฟนอลวอค', expectedTitle: 'I Wanna Be Yours', match: 'I Wanna Be Yours' }
];

export interface ShowCue {
  id: string;
  /** 1-based position in the running order. */
  order: number;
  moment: string;
  /** The file's name without extension, or the expected title when the file is missing. */
  title: string;
  /** The file in music/ ("Opening.mp4"), or undefined when it is missing. */
  fileName?: string;
  /** A player track for this cue, or undefined when the file is missing. */
  track?: MusicTrack;
}

/** Letters and digits only, lower case, NFC: "Khalid - \"Better\"" -> "khalidbetter". */
export function matchKey(name: string): string {
  return name.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]/gu, '');
}

function fileNameOf(path: string): string {
  return (path.split('/').pop() || path).normalize('NFC');
}

function withoutExtension(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '');
}

/** The track id a cue plays under (stable, so the stage can resolve it). */
export const showTrackId = (cueId: string) => `show-${cueId}`;

/**
 * Pair each cue with its file. `files` maps a path in music/ to its served URL. When several
 * files match one cue, the shortest name wins (the plain title over "… (1).mp3"), then A–Z.
 */
export function buildShowCues(files: Record<string, string>, specs: ShowCueSpec[] = SHOW_CUE_SPECS): ShowCue[] {
  const entries = Object.keys(files)
    .map(path => ({ path, fileName: fileNameOf(path) }))
    .map(f => ({ ...f, key: matchKey(withoutExtension(f.fileName)) }))
    .sort((a, b) => a.key.length - b.key.length || a.fileName.localeCompare(b.fileName));

  return specs.map((spec, index) => {
    const wanted = matchKey(spec.match);
    const file = wanted ? entries.find(f => f.key.startsWith(wanted)) : undefined;
    const base: ShowCue = { id: spec.id, order: index + 1, moment: spec.moment, title: spec.expectedTitle };
    if (!file) return base;
    const title = withoutExtension(file.fileName);
    return {
      ...base,
      title,
      fileName: file.fileName,
      track: {
        id: showTrackId(spec.id),
        title,
        artist: spec.moment,
        sourceType: 'url',
        url: files[file.path],
        duration: 0,
        defaultVolume: 1,
        loop: false,
        createdAt: 0
      }
    };
  });
}

/**
 * The cues in a custom running order (cue ids, as saved by the show-music page). Cues missing
 * from `order` keep their default place after the ordered ones; unknown ids are ignored.
 * `order` numbers (1, 2, 3…) follow the new order.
 */
export function applyCueOrder(cues: ShowCue[], order: string[]): ShowCue[] {
  const rank = new Map(order.map((id, i) => [id, i] as const));
  const sorted = [...cues].sort((a, b) => {
    const ra = rank.get(a.id) ?? order.length + cues.indexOf(a);
    const rb = rank.get(b.id) ?? order.length + cues.indexOf(b);
    return ra - rb;
  });
  return sorted.map((cue, i) => ({ ...cue, order: i + 1 }));
}

/** Move the cue `id` one place up (-1) or down (+1); returns the new order of ids. */
export function moveCue(ordered: ShowCue[], id: string, delta: -1 | 1): string[] {
  const ids = ordered.map(c => c.id);
  const from = ids.indexOf(id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= ids.length) return ids;
  [ids[from], ids[to]] = [ids[to], ids[from]];
  return ids;
}

// Tests never read the real folder, so they behave the same with or without the songs.
const MUSIC_FILES: Record<string, string> = import.meta.env.MODE === 'test'
  ? {}
  : import.meta.glob<string>('/music/*.{mp3,m4a,aac,wav,ogg,flac,mp4,mov,webm,MP3,M4A,AAC,WAV,OGG,FLAC,MP4,MOV,WEBM}', { eager: true, query: '?url', import: 'default' });

export const SHOW_CUES: ShowCue[] = buildShowCues(MUSIC_FILES);

/** The cues that have a file, as player tracks (the stage resolves "play" commands with these). */
export const SHOW_MUSIC_TRACKS: MusicTrack[] = SHOW_CUES.flatMap(c => (c.track ? [c.track] : []));
