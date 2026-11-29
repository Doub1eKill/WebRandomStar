export type AudioSourceType = 'local_blob' | 'url' | 'preset';

export type StagePhaseTarget = 'ambient' | 'spin' | 'question' | 'none';

export interface MusicTrack {
  id: string;
  title: string;
  artist?: string;
  sourceType: AudioSourceType;
  url?: string;
  blob?: Blob;
  duration: number; // in seconds
  defaultVolume: number; // 0.0 - 1.0
  loop: boolean;
  targetPhase?: StagePhaseTarget;
  createdAt: number;
  isPreset?: boolean;
}

export interface PhaseTrackMapping {
  ambient: string | null;   // Track ID for Stage Idle / Ambient
  spin: string | null;      // Track ID for Word Spin tension
  question: string | null;  // Track ID for Question thinking / Timer
  // No `answered` slot (2026-11-27): Done returns straight to idle, so there is no celebration
  // music; the fanfare preset was removed too. Saved mappings that still carry `answered` are ignored.
}

export interface MusicState {
  currentTrackId: string | null;
  isPlaying: boolean;
  volume: number; // Master volume 0.0 - 1.0
  isMuted: boolean;
  currentTime: number;
  duration: number;
  autoSyncWithStage: boolean;
  phaseTrackMapping: PhaseTrackMapping;
  /**
   * Per-track loudness set in the track library (0–1), by track id. Optional: states saved
   * before 2026-11-27 have none. A track without an entry uses trackLevel()'s default.
   */
  trackVolumes?: Record<string, number>;
  /** Whether the current track repeats when it ends (the show-music page's Loop button). */
  isLooping?: boolean;
}

export const PRESET_MUSIC_TRACKS: MusicTrack[] = [
  {
    id: 'preset-ambient-luxury',
    title: 'Royalty Ambient Pad (ประกายแสงราตรี)',
    artist: 'Antigravity Sound System',
    sourceType: 'preset',
    url: '',
    duration: 180,
    defaultVolume: 0.6,
    loop: true,
    targetPhase: 'ambient',
    createdAt: 1700000000000,
    isPreset: true
  },
  {
    id: 'preset-spin-tension',
    title: 'Suspense Pulse (ลุ้นระทึกหมุนคำ)',
    artist: 'Antigravity Sound System',
    sourceType: 'preset',
    url: '',
    duration: 60,
    defaultVolume: 0.75,
    loop: true,
    targetPhase: 'spin',
    createdAt: 1700000000000,
    isPreset: true
  },
  {
    id: 'preset-question-focus',
    title: 'Focus Chrono Flow (สมาธิคิดคำตอบ)',
    artist: 'Antigravity Sound System',
    sourceType: 'preset',
    url: '',
    duration: 120,
    defaultVolume: 0.65,
    loop: true,
    targetPhase: 'question',
    createdAt: 1700000000000,
    isPreset: true
  }
];

export const DEFAULT_MUSIC_STATE: MusicState = {
  currentTrackId: null,
  isPlaying: false,
  volume: 0.75,
  isMuted: false,
  currentTime: 0,
  duration: 0,
  autoSyncWithStage: true,
  phaseTrackMapping: {
    ambient: 'preset-ambient-luxury',
    spin: 'preset-spin-tension',
    question: 'preset-question-focus'
  },
  trackVolumes: {},
  isLooping: false
};

/**
 * How loud a track plays relative to the master volume: its trackVolumes entry if set, otherwise
 * its own defaultVolume. Presets used to ignore defaultVolume (their arpeggio sets its own level),
 * so they default to 1 to sound exactly as before.
 */
export function trackLevel(track: MusicTrack, trackVolumes: Record<string, number> = {}): number {
  const set = trackVolumes[track.id];
  if (typeof set === 'number' && !isNaN(set)) return Math.max(0, Math.min(1, set));
  return track.sourceType === 'preset' ? 1 : track.defaultVolume;
}
