import { act } from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, Mounted, renderHook } from './helpers/render.tsx';
import { applyCueOrder, buildShowCues, matchKey, moveCue, SHOW_CUE_SPECS, showTrackId } from '@/data/showMusic.ts';
import { ShowMusicPage, formatTime, nextCueAfter } from '@/pages/control/ShowMusicPage.tsx';
import { ControlMusicContext } from '@/pages/control/controlMusic.ts';
import { MusicPlayerEngine } from '@/features/music/musicPlayerEngine.ts';
import { startMusicHost, useRemoteMusic, MusicRemote } from '@/features/music/musicRemote.ts';
import { DEFAULT_MUSIC_STATE, MusicTrack } from '@/types/music.ts';
import { MusicLibrary } from '@/features/music/useMusicLibrary.ts';
import { saveMusicStateToStorage } from '@/features/music/musicStorage.ts';

/** The files in the user's music/ folder on 2026-11-29 (Intro was not there yet). */
const USER_FILES: Record<string, string> = Object.fromEntries([
  'Bye.mov',
  'Ellie Goulding - Love Me Like You Do (DSharp Violin Cover).mp3',
  'I Wanna Be Yours.mp3',
  'Imagine Dragons - Bones (Official Music Video).mp3',
  'Khalid - Better (Violin Cover) DSharp.mp3',
  'Miss Universe Top 5 Announcement Soundtrack.mp3',
  'Opening.mp4',
  'YOUNGOHM - แค่เธอแค่เธอ ft. KT KRATAE (Official Video).mp3'
].map(name => [`/music/${name}`, `/assets/${encodeURIComponent(name)}`]));

describe('show cues from the music/ folder', () => {
  it('keeps the running order the user gave', () => {
    const cues = buildShowCues(USER_FILES);
    expect(cues.map(c => c.moment)).toEqual([
      'เปิดงาน', 'เดิน', 'Keyword / ตอบคำถาม', 'โหวต', 'หลังโหวต', 'ประกาศผล', 'เชิญมง', 'รับมง', 'ไฟนอลวอค'
    ]);
    expect(cues.map(c => c.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('matches each cue to its file by the start of the name, videos included', () => {
    const byId = Object.fromEntries(buildShowCues(USER_FILES).map(c => [c.id, c.fileName]));
    expect(byId).toEqual({
      opening: 'Opening.mp4',
      walk: 'YOUNGOHM - แค่เธอแค่เธอ ft. KT KRATAE (Official Video).mp3',
      intro: undefined,
      vote: 'Imagine Dragons - Bones (Official Music Video).mp3',
      'after-vote': 'Bye.mov',
      results: 'Miss Universe Top 5 Announcement Soundtrack.mp3',
      'crown-invite': 'Ellie Goulding - Love Me Like You Do (DSharp Violin Cover).mp3',
      crowning: 'Khalid - Better (Violin Cover) DSharp.mp3',
      'final-walk': 'I Wanna Be Yours.mp3'
    });
  });

  it('a missing file leaves the cue listed, without a track, under its expected title', () => {
    const intro = buildShowCues(USER_FILES).find(c => c.id === 'intro')!;
    expect(intro.track).toBeUndefined();
    expect(intro.title).toBe('Intro');
  });

  it('builds a playable track with a stable id and the served URL', () => {
    const opening = buildShowCues(USER_FILES)[0];
    expect(opening.track).toMatchObject({
      id: showTrackId('opening'),
      title: 'Opening',
      sourceType: 'url',
      url: '/assets/Opening.mp4',
      loop: false
    });
  });

  it('prefers the plain file when several start the same way', () => {
    const cues = buildShowCues({ '/music/Intro (1).mp3': '/a', '/music/Intro.mp3': '/b' });
    expect(cues.find(c => c.id === 'intro')!.track!.url).toBe('/b');
  });

  it('ignores case, spaces and punctuation, and Thai decomposed text', () => {
    expect(matchKey('Khalid - "Better" (Violin Cover) | DSharp')).toBe(matchKey('Khalid - Better (Violin Cover) DSharp'));
    expect(matchKey('YOUNGOHM'.toLowerCase())).toBe('youngohm');
    const decomposed = 'แค่เธอ'.normalize('NFD');
    expect(matchKey(decomposed)).toBe(matchKey('แค่เธอ'));
  });

  it('with no files every cue is missing (tests never read the real folder)', () => {
    expect(buildShowCues({}).every(c => !c.track)).toBe(true);
    expect(SHOW_CUE_SPECS).toHaveLength(9);
  });

  it('applyCueOrder follows a saved order, keeps new cues, ignores unknown ids', () => {
    const cues = buildShowCues(USER_FILES);
    const ordered = applyCueOrder(cues, ['final-walk', 'nope', 'opening']);
    expect(ordered.slice(0, 3).map(c => c.id)).toEqual(['final-walk', 'opening', 'walk']);
    expect(ordered.map(c => c.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(ordered).toHaveLength(9);
    expect(moveCue(ordered, 'opening', -1).slice(0, 2)).toEqual(['opening', 'final-walk']);
    expect(moveCue(ordered, 'final-walk', -1)[0]).toBe('final-walk');
  });

  it('formatTime and nextCueAfter', () => {
    expect(formatTime(83.4)).toBe('1:23');
    expect(formatTime(NaN)).toBe('0:00');
    const cues = buildShowCues(USER_FILES);
    expect(nextCueAfter(cues, null)!.id).toBe('opening');
    // Intro is missing, so after "walk" comes "vote".
    expect(nextCueAfter(cues, showTrackId('walk'))!.id).toBe('vote');
    expect(nextCueAfter(cues, showTrackId('final-walk'))).toBeUndefined();
  });
});

class FakeAudio {
  src = ''; currentTime = 0; duration = 0; loop = false; muted = false; volume = 1; preload = ''; paused = true;
  private handlers: Record<string, (() => void)[]> = {};
  static all: FakeAudio[] = [];
  constructor() { FakeAudio.all.push(this); }
  addEventListener(type: string, fn: () => void) { (this.handlers[type] ||= []).push(fn); }
  fire(type: string) { (this.handlers[type] || []).forEach(fn => fn()); }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
}

const song = (id: string): MusicTrack => ({
  id, title: id, sourceType: 'url', url: `/assets/${id}.mp3`, duration: 0, defaultVolume: 1, loop: false, createdAt: 0
});

async function flushChannel() {
  await act(async () => {
    for (let i = 0; i < 5; i++) await new Promise(r => setImmediate(r));
  });
}

describe('Loop: player and remote', () => {
  let stopHost: (() => void) | null = null;
  beforeEach(() => {
    localStorage.clear();
    FakeAudio.all = [];
    vi.stubGlobal('Audio', FakeAudio);
  });
  afterEach(() => {
    stopHost?.();
    stopHost = null;
    vi.unstubAllGlobals();
  });

  it('setLoop repeats the playing song at once, and an ended song only stops when not looping', async () => {
    const player = new MusicPlayerEngine();
    await player.playTrack(song('vote'), { fadeInDuration: 0 });
    const active = FakeAudio.all.find(a => a.src.includes('vote'))!;
    expect(player.getState().isLooping).toBe(false);
    expect(active.loop).toBe(false);

    player.setLoop(true);
    expect(player.getState().isLooping).toBe(true);
    expect(active.loop).toBe(true);
    active.fire('ended');
    expect(player.getState().isPlaying).toBe(true);

    player.setLoop(false);
    active.fire('ended');
    expect(player.getState().isPlaying).toBe(false);
  });

  it('play with loop overrides the track, and setLoop crosses windows', async () => {
    const player = new MusicPlayerEngine();
    const cue = song('show-walk');
    stopHost = startMusicHost(player, { getTracks: () => [cue], reloadTracks: async () => [cue] });
    const remote = renderHook(() => useRemoteMusic());
    await flushChannel();

    act(() => remote.result.current.remote.playTrack(cue, { loop: true }));
    await flushChannel();
    expect(player.getState()).toMatchObject({ currentTrackId: 'show-walk', isPlaying: true, isLooping: true });
    expect(remote.result.current.musicState.isLooping).toBe(true);

    act(() => remote.result.current.remote.setLoop(false));
    await flushChannel();
    expect(player.getState().isLooping).toBe(false);
    remote.unmount();
  });

  it('a phase track keeps its own loop flag when no loop is given', async () => {
    const player = new MusicPlayerEngine();
    await player.playTrack({ ...song('ambient'), loop: true }, { fadeInDuration: 0 });
    expect(player.getState().isLooping).toBe(true);
  });
});

describe('Show music page', () => {
  let view: Mounted | null = null;
  const calls: { name: string; args: unknown[] }[] = [];
  const stageMusic = new Proxy({} as MusicRemote, {
    get: (_t, name: string) => (...args: unknown[]) => { calls.push({ name, args }); }
  });
  const library: MusicLibrary = { tracks: [], reload: async () => [], addTrack: async () => {}, deleteTrack: async () => {}, resetPresets: async () => {} };
  const cues = buildShowCues(USER_FILES);

  const render = () => {
    view = mount(
      <ControlMusicContext.Provider value={{ musicState: DEFAULT_MUSIC_STATE, stageMusic, library }}>
        <ShowMusicPage cues={cues} />
      </ControlMusicContext.Provider>
    );
  };
  const $$ = (sel: string) => Array.from(view!.container.querySelectorAll(sel));
  const button = (text: string) => $$('button').find(b => b.textContent?.includes(text)) as HTMLButtonElement;

  beforeEach(() => { localStorage.clear(); calls.length = 0; });
  afterEach(async () => { await flushChannel(); view?.unmount(); view = null; });

  it('lists the nine cues in order, the missing one disabled', () => {
    render();
    const rows = $$('.sm-cue');
    expect(rows).toHaveLength(9);
    expect(rows[0].textContent).toContain('เปิดงาน');
    expect(rows[8].textContent).toContain('ไฟนอลวอค');
    const introRow = rows[2];
    expect(introRow.classList.contains('is-missing')).toBe(true);
    expect(introRow.textContent).toContain('ไม่พบไฟล์');
    expect((introRow.querySelector('.sm-cue-play') as HTMLButtonElement).disabled).toBe(true);
  });

  const loopOf = (label: string) => $$('button').find(b => b.getAttribute('aria-label') === `วนซ้ำ ${label}`) as HTMLButtonElement;
  const playRow = (i: number) => act(() => { ($$('.sm-cue')[i].querySelector('.sm-cue-play') as HTMLButtonElement).click(); });

  it('Loop is chosen per song: a looped song repeats every time it plays, and it is remembered', () => {
    localStorage.setItem('show_music_loop_v1', 'on'); // the old page-wide switch is ignored
    render();
    expect($$('.sm-cue-loop')).toHaveLength(8); // Intro has no file, so no switch
    expect(loopOf('2. เดิน').getAttribute('aria-pressed')).toBe('false');
    act(() => { loopOf('2. เดิน').click(); });
    expect(loopOf('2. เดิน').getAttribute('aria-pressed')).toBe('true');
    expect(JSON.parse(localStorage.getItem('show_music_loop_cues_v1')!)).toEqual(['walk']);
    expect(localStorage.getItem('show_music_loop_v1')).toBeNull();

    playRow(1);
    expect(calls.at(-1)).toEqual({ name: 'playTrack', args: [cues[1].track, { loop: true }] });
    playRow(3);
    expect(calls.at(-1)).toEqual({ name: 'playTrack', args: [cues[3].track, { loop: false }] });

    // Nothing is playing in this test window, so the now-playing Loop button is off.
    expect(button('วนซ้ำเพลงนี้').disabled).toBe(true);

    view!.unmount();
    render();
    expect(loopOf('2. เดิน').getAttribute('aria-pressed')).toBe('true');
    expect(loopOf('4. โหวต').getAttribute('aria-pressed')).toBe('false');
  });

  it('switching Loop on the playing song applies at once, from its row or the now-playing button', () => {
    saveMusicStateToStorage({ ...DEFAULT_MUSIC_STATE, currentTrackId: showTrackId('vote'), isPlaying: true });
    render();
    act(() => { loopOf('4. โหวต').click(); });
    expect(calls.at(-1)).toEqual({ name: 'setLoop', args: [true] });
    expect(button('วนซ้ำเพลงนี้').getAttribute('aria-pressed')).toBe('true');

    act(() => { button('วนซ้ำเพลงนี้').click(); });
    expect(calls.at(-1)).toEqual({ name: 'setLoop', args: [false] });
    expect(loopOf('4. โหวต').getAttribute('aria-pressed')).toBe('false');

    // Another song's switch does not touch the playing one.
    calls.length = 0;
    act(() => { loopOf('1. เปิดงาน').click(); });
    expect(calls).toEqual([]);
  });

  it('cues can be moved up and down; numbers and the order are kept after a reload', () => {
    render();
    const moments = () => $$('.sm-cue-moment').map(e => e.textContent);
    const moveButton = (label: string) => $$('button').find(b => b.getAttribute('aria-label') === label) as HTMLButtonElement;

    expect(moveButton('เลื่อนขึ้น: เปิดงาน').disabled).toBe(true);
    expect(moveButton('เลื่อนลง: ไฟนอลวอค').disabled).toBe(true);
    expect(button('คืนค่าลำดับเดิม').disabled).toBe(true);

    act(() => { moveButton('เลื่อนลง: เปิดงาน').click(); });
    expect(moments().slice(0, 2)).toEqual(['เดิน', 'เปิดงาน']);
    expect($$('.sm-cue-no').slice(0, 2).map(e => e.textContent)).toEqual(['1', '2']);
    act(() => { moveButton('เลื่อนขึ้น: ไฟนอลวอค').click(); });
    expect(moments().slice(-2)).toEqual(['ไฟนอลวอค', 'รับมง']);

    // Remembered: a new page shows the same order, and "next" follows it.
    view!.unmount();
    render();
    expect(moments().slice(0, 2)).toEqual(['เดิน', 'เปิดงาน']);
    expect(button('เพลงถัดไป').textContent).toContain('1. เดิน');

    act(() => { button('คืนค่าลำดับเดิม').click(); });
    expect(moments()[0]).toBe('เปิดงาน');
    expect(localStorage.getItem('show_music_order_v1')).toBeNull();
  });

  it('each song with a file has its own volume, read from the saved player state', () => {
    saveMusicStateToStorage({ ...DEFAULT_MUSIC_STATE, trackVolumes: { [showTrackId('walk')]: 0.4 } });
    render();
    const sliders = $$('.sm-cue-volume input') as HTMLInputElement[];
    expect(sliders).toHaveLength(8); // Intro has no file, so no slider
    const walk = sliders.find(s => s.getAttribute('aria-label') === 'ระดับเสียง 2. เดิน')!;
    expect(walk.value).toBe('40');
    expect(sliders.find(s => s.getAttribute('aria-label') === 'ระดับเสียง 1. เปิดงาน')!.value).toBe('100');

    act(() => {
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      setValue.call(walk, '55');
      walk.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(calls.at(-1)).toEqual({ name: 'setTrackVolume', args: [showTrackId('walk'), 0.55] });
  });

  it('warns that phase auto-music can replace a cue, and can switch it off', () => {
    render();
    expect(view!.container.textContent).toContain('เพลงอัตโนมัติตามช่วงเวทีเปิดอยู่');
    act(() => { button('ปิดเพลงอัตโนมัติ').click(); });
    expect(calls.at(-1)).toEqual({ name: 'setAutoSyncWithStage', args: [false] });
  });
});
