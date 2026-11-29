import { act, useState } from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { mount, Mounted } from './helpers/render.tsx';
import { isSpinPhase, useMusicStageRouter } from '@/features/music/useMusicStageRouter.ts';
import { MusicPlayerEngine } from '@/features/music/musicPlayerEngine.ts';
import { AppState } from '@/types/session.ts';
import { DEFAULT_MUSIC_STATE, MusicState, PRESET_MUSIC_TRACKS } from '@/types/music.ts';

/** Records what the router asks the player to do. */
function fakePlayer() {
  const calls: string[] = [];
  const player = {
    playTrack: (track: { id: string }) => { calls.push(`play:${track.id}`); return Promise.resolve(); },
    stop: () => { calls.push('stop'); }
  } as unknown as MusicPlayerEngine;
  return { player, calls };
}

let view: Mounted | null = null;
let setPhase: (s: AppState) => void = () => {};
let setMusic: (m: MusicState) => void = () => {};

function Host({ player, initial }: { player: MusicPlayerEngine; initial: AppState }) {
  const [phase, sp] = useState<AppState>(initial);
  const [music, sm] = useState<MusicState>(DEFAULT_MUSIC_STATE);
  setPhase = sp;
  setMusic = sm;
  useMusicStageRouter(phase, music, PRESET_MUSIC_TRACKS, player);
  return null;
}

afterEach(() => { view?.unmount(); view = null; });

describe('phase music waits for the first spin (2026-11-29)', () => {
  it('opening the stage on idle plays nothing and stops nothing', () => {
    const { player, calls } = fakePlayer();
    view = mount(<Host player={player} initial="idle" />);
    expect(calls).toEqual([]);
  });

  it('the first spin starts phase music; after that every phase plays its track again', () => {
    const { player, calls } = fakePlayer();
    view = mount(<Host player={player} initial="idle" />);
    act(() => setPhase('pre-spin'));
    expect(calls).toEqual(['play:preset-spin-tension']);
    act(() => setPhase('question'));
    expect(calls.at(-1)).toBe('play:preset-question-focus');
    act(() => setPhase('idle'));
    expect(calls.at(-1)).toBe('play:preset-ambient-luxury');
  });

  it('a stage reloaded mid-question stays silent until the next spin', () => {
    const { player, calls } = fakePlayer();
    view = mount(<Host player={player} initial="question" />);
    act(() => setPhase('answered'));
    act(() => setPhase('idle'));
    expect(calls).toEqual([]);
    act(() => setPhase('word-spin'));
    expect(calls).toEqual(['play:preset-spin-tension']);
  });

  it('turning auto-music off still stops the music, as before', () => {
    const { player, calls } = fakePlayer();
    view = mount(<Host player={player} initial="idle" />);
    act(() => setMusic({ ...DEFAULT_MUSIC_STATE, autoSyncWithStage: false }));
    expect(calls).toEqual(['stop']);
  });

  it('isSpinPhase', () => {
    expect(['pre-spin', 'word-spin', 'word-decelerate', 'word-lock'].every(s => isSpinPhase(s as AppState))).toBe(true);
    expect(['idle', 'question', 'answered'].some(s => isSpinPhase(s as AppState))).toBe(false);
  });
});
