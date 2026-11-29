/**
 * Remote "Show music" page (2026-11-29): the show's songs in running order, one tap per cue.
 * The songs come from the `music/` folder (src/data/showMusic.ts) and play on the stage window's
 * player like every other track, so starting a cue fades out whatever was playing and a reload
 * of this window does not stop the music. The Loop button repeats the playing song at once and
 * stays on for the next cue until it is switched off.
 */
import React, { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, ListMusic, Pause, Play, Repeat, RotateCcw, SkipForward, Square, Volume2 } from 'lucide-react';
import { useRemoteMusic } from '@/features/music/musicRemote.ts';
import { SHOW_CUES, ShowCue, applyCueOrder, moveCue } from '@/data/showMusic.ts';
import { trackLevel } from '@/types/music.ts';
import { useControlMusic } from './controlMusic.ts';
import './livePage.css';
import './showMusicPage.css';

const LOOP_KEY = 'show_music_loop_v1';

function loadLoopPref(): boolean {
  try {
    return localStorage.getItem(LOOP_KEY) === 'on';
  } catch {
    return false;
  }
}

function saveLoopPref(on: boolean): void {
  try {
    localStorage.setItem(LOOP_KEY, on ? 'on' : 'off');
  } catch {
    // private mode / quota: the button still works for this session
  }
}

const ORDER_KEY = 'show_music_order_v1';

function loadOrder(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(ORDER_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function saveOrder(ids: string[]): void {
  try {
    if (ids.length) localStorage.setItem(ORDER_KEY, JSON.stringify(ids));
    else localStorage.removeItem(ORDER_KEY);
  } catch {
    // private mode / quota: the order still applies for this session
  }
}

/** 83.4 -> "1:23" */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** The cue after `current` that has a file, or the first one when nothing (or the last) is playing. */
export function nextCueAfter(cues: ShowCue[], currentId: string | null): ShowCue | undefined {
  const playable = cues.filter(c => c.track);
  const at = playable.findIndex(c => c.track!.id === currentId);
  return at >= 0 ? playable[at + 1] : playable[0];
}

export const ShowMusicPage: React.FC<{ cues?: ShowCue[] }> = ({ cues: defaultCues = SHOW_CUES }) => {
  const { stageMusic } = useControlMusic();
  // Progress bar: this page needs playback progress (PF5).
  const { musicState } = useRemoteMusic({ withProgress: true });
  const [loop, setLoop] = useState(loadLoopPref);
  // The operator's own running order (saved); numbers and "next" follow it.
  const [orderIds, setOrderIds] = useState(loadOrder);
  const cues = applyCueOrder(defaultCues, orderIds);
  const isCustomOrder = cues.some((c, i) => c.id !== defaultCues[i]?.id);

  const move = (id: string, delta: -1 | 1) => {
    const next = moveCue(cues, id, delta);
    setOrderIds(next);
    saveOrder(next);
  };

  const resetOrder = () => {
    setOrderIds([]);
    saveOrder([]);
  };

  const currentId = musicState.currentTrackId;
  const currentCue = cues.find(c => c.track && c.track.id === currentId);
  const isPlaying = musicState.isPlaying;
  const missing = cues.filter(c => !c.track);
  const next = nextCueAfter(cues, currentCue ? currentId : null);
  const progress = musicState.duration > 0 ? Math.min(100, (musicState.currentTime / musicState.duration) * 100) : 0;
  // A song that ran to its end (Loop off) is finished, not paused.
  const hasEnded = !isPlaying && !!currentId && musicState.duration > 0 && musicState.currentTime >= musicState.duration - 0.5;
  const stateLabel = isPlaying ? 'กำลังเล่น' : hasEnded ? 'จบเพลงแล้ว' : currentId ? 'หยุดชั่วคราว' : 'หยุด';

  const playCue = (cue: ShowCue) => {
    if (!cue.track) return;
    if (cue.track.id === currentId) {
      if (isPlaying) stageMusic.pause();
      else stageMusic.resume();
      return;
    }
    stageMusic.playTrack(cue.track, { loop });
  };

  const toggleLoop = () => {
    const nextLoop = !loop;
    setLoop(nextLoop);
    saveLoopPref(nextLoop);
    // Applies to the song playing now too (any track the stage is playing).
    if (currentId) stageMusic.setLoop(nextLoop);
  };

  return (
    <div className="sm-page">
      {/* Now playing + transport */}
      <section className="live-card sm-now" aria-label="เพลงที่กำลังเล่น">
        <div className="live-card-title">
          <span className="card-title-icon" aria-hidden="true"><Volume2 size={16} /></span>
          <span>กำลังเล่นบนเวที</span>
        </div>

        <div className="sm-now-body" aria-live="polite">
          {currentCue ? (
            <div className="sm-now-text">
              <div className="sm-now-moment">{currentCue.order}. {currentCue.moment}</div>
              <div className="sm-now-title">{currentCue.title}</div>
            </div>
          ) : currentId && isPlaying ? (
            <div className="sm-now-title sm-muted">เพลงจากแท็บเพลงประกอบ (ไม่อยู่ในรายการนี้)</div>
          ) : (
            <div className="sm-now-title sm-muted">ยังไม่มีเพลงเล่นอยู่ กดเพลงในรายการด้านล่างเพื่อเริ่ม</div>
          )}
          <span className={`sm-state ${isPlaying ? 'is-playing' : ''}`}>{stateLabel}</span>
        </div>

        <div className="sm-progress" aria-hidden="true">
          <div className="sm-progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="sm-times">
          <span>{formatTime(musicState.currentTime)}</span>
          <span>{musicState.duration > 0 ? formatTime(musicState.duration) : '--:--'}</span>
        </div>

        <div className="sm-transport">
          <button
            type="button"
            className="sm-btn sm-btn--primary"
            disabled={!currentId}
            onClick={() => (isPlaying ? stageMusic.pause() : stageMusic.resume())}
          >
            {isPlaying ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
            <span>{isPlaying ? 'หยุดชั่วคราว' : hasEnded ? 'เล่นอีกครั้ง' : 'เล่นต่อ'}</span>
          </button>
          <button
            type="button"
            className="sm-btn"
            disabled={!currentId}
            onClick={() => stageMusic.stop({ fadeOutDuration: 1.5 })}
          >
            <Square size={16} aria-hidden="true" />
            <span>หยุด (ค่อย ๆ เบาลง)</span>
          </button>
          <button
            type="button"
            className={`sm-btn sm-loop ${loop ? 'is-on' : ''}`}
            aria-pressed={loop}
            onClick={toggleLoop}
            title="เปิดแล้ว เพลงที่เล่นอยู่จะวนซ้ำ และเพลงถัดไปที่กดจะวนซ้ำด้วยจนกว่าจะปิด"
          >
            <Repeat size={16} aria-hidden="true" />
            <span>วนซ้ำ (Loop): {loop ? 'เปิด' : 'ปิด'}</span>
          </button>
          <button
            type="button"
            className="sm-btn"
            disabled={!next}
            onClick={() => next && playCue(next)}
          >
            <SkipForward size={16} aria-hidden="true" />
            <span>{next ? `เพลงถัดไป: ${next.order}. ${next.moment}` : 'เพลงถัดไป'}</span>
          </button>
        </div>
      </section>

      {/* Phase auto-music would replace a cue when the stage changes phase */}
      {musicState.autoSyncWithStage ? (
        <div className="sm-notice is-warning" role="note">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>
            เพลงอัตโนมัติตามช่วงเวทีเปิดอยู่: เมื่อเวทีเปลี่ยนช่วง (เช่นเริ่มหมุนคำ) เพลงของช่วงนั้นจะเล่นแทนเพลงในรายการนี้
          </span>
          <button
            type="button"
            className="sm-btn sm-btn--small"
            onClick={() => stageMusic.setAutoSyncWithStage(false)}
            title="เพลงที่เล่นอยู่จะหยุดด้วย"
          >
            ปิดเพลงอัตโนมัติ
          </button>
        </div>
      ) : (
        <div className="sm-notice" role="note">
          <span>เพลงอัตโนมัติตามช่วงเวทีปิดอยู่: เพลงจะเปลี่ยนเฉพาะเมื่อกดในหน้านี้หรือแท็บเพลงประกอบ</span>
          <button type="button" className="sm-btn sm-btn--small" onClick={() => stageMusic.setAutoSyncWithStage(true)}>
            เปิดเพลงอัตโนมัติ
          </button>
        </div>
      )}

      {/* Running order */}
      <section className="live-card" aria-label="ลำดับเพลงประจำงาน">
        <div className="live-card-title sm-list-title">
          <span className="card-title-icon" aria-hidden="true"><ListMusic size={16} /></span>
          <span>ลำดับเพลงประจำงาน</span>
          <button
            type="button"
            className="sm-btn sm-btn--small sm-reset-order"
            disabled={!isCustomOrder}
            onClick={resetOrder}
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>คืนค่าลำดับเดิม</span>
          </button>
        </div>
        <p className="sm-hint sm-hint--top">ใช้ปุ่มลูกศรขึ้น/ลงเพื่อจัดลำดับเพลงเอง ระบบจำลำดับไว้ และปุ่ม "เพลงถัดไป" จะเล่นตามลำดับนี้</p>

        <ol className="sm-cues">
          {cues.map((cue, index) => {
            const isCurrent = !!cue.track && cue.track.id === currentId;
            const rowPlaying = isCurrent && isPlaying;
            return (
              <li
                key={cue.id}
                className={`sm-cue ${isCurrent ? 'is-current' : ''} ${cue.track ? '' : 'is-missing'}`}
                aria-current={isCurrent ? 'true' : undefined}
              >
                <div className="sm-cue-move">
                  <button
                    type="button"
                    className="sm-move-btn"
                    disabled={index === 0}
                    onClick={() => move(cue.id, -1)}
                    aria-label={`เลื่อนขึ้น: ${cue.moment}`}
                    title="เลื่อนขึ้น"
                  >
                    <ChevronUp size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="sm-move-btn"
                    disabled={index === cues.length - 1}
                    onClick={() => move(cue.id, 1)}
                    aria-label={`เลื่อนลง: ${cue.moment}`}
                    title="เลื่อนลง"
                  >
                    <ChevronDown size={16} aria-hidden="true" />
                  </button>
                </div>
                <span className="sm-cue-no" aria-hidden="true">{cue.order}</span>
                <div className="sm-cue-text">
                  <span className="sm-cue-moment">{cue.moment}</span>
                  <span className="sm-cue-title">{cue.title}</span>
                  {!cue.track && <span className="sm-cue-missing">ไม่พบไฟล์ในโฟลเดอร์ music</span>}
                </div>
                {cue.track && (() => {
                  // Per-song loudness, kept by the stage player (same setting as the music library's).
                  const track = cue.track;
                  const level = Math.round(trackLevel(track, musicState.trackVolumes) * 100);
                  return (
                    <label className="sm-cue-volume" title="ระดับเสียงของเพลงนี้ (ปรับระหว่างเล่นได้)">
                      <Volume2 size={14} aria-hidden="true" />
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={level}
                        onChange={e => stageMusic.setTrackVolume(track.id, Number(e.target.value) / 100)}
                        aria-label={`ระดับเสียง ${cue.order}. ${cue.moment}`}
                      />
                      <span className="sm-cue-volume-value">{level}%</span>
                    </label>
                  );
                })()}
                <button
                  type="button"
                  className={`sm-btn sm-cue-play ${rowPlaying ? 'is-playing' : ''}`}
                  disabled={!cue.track}
                  onClick={() => playCue(cue)}
                  aria-label={`${rowPlaying ? 'หยุดชั่วคราว' : 'เล่น'} ${cue.order}. ${cue.moment}: ${cue.title}`}
                >
                  {rowPlaying ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
                  <span>{rowPlaying ? 'หยุด' : isCurrent ? 'เล่นต่อ' : 'เล่น'}</span>
                </button>
              </li>
            );
          })}
        </ol>

        {missing.length > 0 && (
          <p className="sm-hint">
            ไม่พบไฟล์ {missing.length} เพลง: ใส่ไฟล์ไว้ที่ <code>C:\Star\music</code> โดยตั้งชื่อขึ้นต้นตามชื่อเพลง
            แล้วเปิดระบบใหม่ด้วย <code>start-stage.bat</code> (ระบบอ่านไฟล์ตอน build)
          </p>
        )}
        <p className="sm-hint">
          เสียงออกจากหน้าเวที ระดับเสียงรวมปรับได้ที่แท็บเพลงประกอบ ไฟล์วิดีโอ (.mp4 / .mov) จะเล่นเฉพาะเสียง
        </p>
      </section>
    </div>
  );
};

export default ShowMusicPage;
