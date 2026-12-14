# 🔄 Project Hand-Off Summary
> Generated: 2026-11-28

## 1. [Project Overview & Tech Stack]
**WebRandomStar** คือเว็บแอปสำหรับงานประกวดบนเวที (ชื่อบนจอ "SCI TECH THE · CHARM OF TRANSITION Ambassador 2026") ใช้สุ่มคำสำคัญหรือคำถามให้ผู้เข้าแข่งขัน แล้วแสดงผลบนจอเวที โดยมีหน้าควบคุม (backstage) แยกอีกหน้าต่างหนึ่ง
- Repo: `Doub1eKill/WebRandomStar` (**PUBLIC**) โฟลเดอร์ในเครื่อง `C:\Star` branch หลัก `main` ตอนนี้ origin มีแค่ `main`
- Stack: React 19, Vite 6, TypeScript, Vitest 4 + happy-dom 21, react-router 7 (HashRouter), lucide-react, Web Audio API
- Routes: `#/` = เวที (Stage) ส่วนหน้าควบคุมคือ `#/control/live | words | questions | timer | music | contestants | history | appearance`
- สถาปัตยกรรม:
  - หน้าต่างเวทีเป็นตัว host ของ session ส่วนหน้าควบคุมสื่อสารกับเวทีผ่าน BroadcastChannel
  - state เปลี่ยนผ่าน reducer `features/session/sessionReducer.ts` ซึ่งไม่มี side effect และส่ง effect ออกมาให้ runtime ทำ
  - ข้อมูลเก็บใน localStorage ผ่าน `createRepository` ส่วนไฟล์เพลงเก็บใน IndexedDB
- CI: GitHub Actions job `verify` (test + lint + build)

## 2. [Completed Milestones]
ทุกข้อด้านล่าง merge เข้า `main` แล้ว และลบ branch แล้ว (ล่าสุดคือ `main` ที่ `d75a846`)
- แผน refactor ครบทุก Phase และปรับดีไซน์ฝั่ง Control (PR #2)
- ย้ายแท็บ Timer ไปไว้ข้าง Stage และทำให้วงล้อหมุนด้วยความเร็วคงที่ (PR #3)
- เปลี่ยนคำสำคัญเป็นชุดใหม่ 20 คำ (PR #5)
- แก้ AeroShards ไม่ขึ้น และแก้ชื่อ TINE → THE (PR #6)
- เอาระบบหมวดหมู่ออกจากระบบทั้งหมด (PR #7)
- ปุ่มรีเซ็ตคำถามที่ใช้แล้ว (PR #8) และคำสำคัญที่ใช้แล้ว พร้อมแก้บั๊กโหมดคำสำคัญ (PR #9)
- สุ่มต่อได้หลังกด Done (PR #10) และกด Done แล้วเวทีรีเซ็ตเอง โดยเปลี่ยนปุ่ม Reset เป็นปุ่ม "คืนคำที่สุ่มแล้วทั้งหมด" (PR #11)
- ฉากหลัง Stage ใหม่ มงกุฎคริสตัล และพระจันทร์ (PR #12, ทำในอีก session)
- เอาเพลงช่วง "ตอบเสร็จสิ้น" และเพลงระบบ Fanfare ออก เหลือเพลงระบบ 3 เพลง (PR #13)
- **ระดับเสียงแยกรายเสียง (PR #14):**
  - ทุกเพลงในคลังมีแถบเลื่อน 0–100% ค่าเก็บใน `MusicState.trackVolumes` และส่งผ่าน remote action `setTrackVolume`
  - เสียงเอฟเฟกต์ 7 เสียงมีแถบเลื่อนพร้อมปุ่มทดสอบในหน้า Timer เก็บเป็นฟิลด์ใหม่ใน `TimerSoundSettings`
- **การ์ดรูปผู้เข้าแข่งขัน + ชื่อเล่น (PR #15):**
  - แอปอ่านรูปจาก `C:\Star\Photo` ตอน build ไฟล์ตั้งชื่อแบบ `ชื่อเล่น_ชื่อจริง_นามสกุล.jpg`
  - แสดงบนเวที หน้าผู้เข้าแข่งขัน หน้า Live และ dropdown
  - `Photo/` อยู่ใน `.gitignore`
- **หมายเลขผู้เข้าแข่งขัน + แก้ไขในแอป (PR #16):**
  - เลขอ่านจาก `Photo/numbers.txt` ผู้ใช้เลือกแบบตัวเลขอย่างเดียว ไม่มี "ST" และไม่มีเลข 04
  - แก้เลข ชื่อเล่น ชื่อ ตำแหน่ง และคณะได้จากหน้าต่างจัดการผู้เข้าแข่งขัน จากปุ่มดินสอบนการ์ด และในหน้า Live
- สถานะล่าสุด: เทสต์ผ่าน 331 ตัว, lint ผ่าน, build ผ่าน

## 3. [Current Task & Blockers]
- **ไม่มีงานค้าง** และไม่มี branch หรือ PR ที่เปิดอยู่
- ข้อควรรู้ (ไม่ใช่บั๊ก):
  - **รายชื่อที่บันทึกไว้แล้วจะไม่ถูกทับ:** ถ้าเบราว์เซอร์ที่ใช้งานจริงมีรายชื่อผู้เข้าแข่งขันบันทึกไว้ใน localStorage อยู่แล้ว เลขหรือรูปใหม่จาก `Photo/` จะไม่ทับ ต้องกด "คืนค่าเริ่มต้น 12 ท่าน" ในหน้าต่างจัดการผู้เข้าแข่งขันหนึ่งครั้ง
  - **Chrome ต้องคลิกก่อนถึงจะมีเสียง:** ต้องคลิกแท็บเวทีหนึ่งครั้ง ไม่อย่างนั้น AudioContext จะถูก suspend และไม่มีเสียง
  - **คณะและตำแหน่งยังว่าง:** ยังไม่มีข้อมูลคณะและตำแหน่งดาว/เดือนของผู้เข้าแข่งขัน การ์ดจึงไม่แสดงสองส่วนนี้ กรอกได้ในแอป
  - **repo ไม่เปิด auto-merge:** ต้อง merge เองเมื่อผู้ใช้สั่ง
  - **ยังไม่ได้ฟังเสียงจริง:** ยังไม่ได้ฟังใน Chrome ว่าแถบระดับเสียงแต่ละเสียงทำให้ความดังเปลี่ยนจริง

## 4. [Key Context & Code Snippets]
**ขั้นตอนทำงานที่ผู้ใช้คาดหวัง (ทำแบบนี้ทุกครั้ง):**
1. ผู้ใช้สั่งงานเป็นภาษาไทย ให้ตอบเป็นภาษาไทย
2. แยก branch ใหม่จาก `main` แล้วลงมือทำ
3. ตรวจด้วย `npx tsc -b`, `npx vitest run`, `npm run lint`, `npm run build` และเช็คในเบราว์เซอร์ผ่าน `vite preview`
4. รายงานผล แล้ว**รอผู้ใช้กด "Create PR"** อย่า commit เอง
5. เมื่อผู้ใช้กด Create PR ให้ commit โค้ดก่อน แล้ว commit อัปเดต `Handoff.md` แยกเป็นอีก commit จากนั้น push และเปิด PR แบบ ready (ไม่ใช่ draft)
6. ถ้าผู้ใช้สั่ง "Turn on Auto-fix" ให้เปิด Auto-fix ของ PR
7. ถ้าผู้ใช้สั่ง "merge":
   - เช็คก่อนว่า CI `verify` ผ่านบน head commit ของ PR
   - merge แบบ merge commit: `gh pr merge N --merge --match-head-commit <sha>`
8. ถ้าผู้ใช้สั่ง "Clean up now" หรือ "เก็บกวาดเลย":
   - แก้ `Handoff.md` บน `main` ให้เป็นสถานะ merged แล้ว commit และ push
   - ลบ branch ทั้งในเครื่อง (`git branch -d`) และบน origin (`git push origin --delete`)

**ความเป็นส่วนตัว (สำคัญมาก):**
- repo เป็น public ห้าม commit รูปหรือชื่อจริงของผู้เข้าแข่งขัน รวมถึงห้ามใส่ใน PR body และ `Handoff.md`
- เทสต์ใช้ชื่อสมมติเท่านั้น
- ก่อน commit ให้สแกน staged diff หาทุกส่วนของชื่อไฟล์ใน `Photo/`
- ห้ามเผยแพร่ `dist/` ที่ build บนเครื่องที่มีรูป เพราะรูปจะถูกรวมอยู่ใน build

**Handoff.md (root ของ repo):**
- ภาษาไทย ใช้ CRLF line endings มีตารางแถวละงาน
- บรรทัดสถานะขึ้นต้นด้วย `- **สถานะ:**` และถ้าไม่มีงานค้างจะลงท้ายด้วย "ตอนนี้ไม่มีงานค้าง"
- แก้ด้วยสคริปต์ Python ที่รักษา CRLF และรันด้วย `PYTHONIOENCODING=utf-8`

**ข้อสังเกตสภาพแวดล้อม (Windows):**
- PowerShell 5.1 ส่ง commit message ผ่าน stdin ไม่ได้ ให้เขียนข้อความลงไฟล์แล้วใช้ `git commit -F <file>`
- preview ตั้งค่าไว้ใน `.claude/launch.json` ชื่อ "vite-preview" ใช้ port 4173
- browser pane ที่ซ่อนอยู่จะถูกจำกัด requestAnimationFrame ถ้าจะวัดแอนิเมชัน ให้ทดสอบใน Chrome

**ไฟล์สำคัญที่แก้ล่าสุด:**
- `src/data/contestantPhotos.ts`: อ่าน `Photo/*.jpg` และ `Photo/numbers.txt` ด้วย `import.meta.glob` ตอน build ในโหมด test จะไม่อ่าน
- `src/data/defaultContestants.ts`:
  - `PLACEHOLDER_CONTESTANTS` คือรายชื่อตัวอย่าง 10 คน
  - `DEFAULT_CONTESTANTS` ใช้รายชื่อจากรูปถ้ามีรูป ไม่อย่างนั้นใช้รายชื่อตัวอย่าง
  - `upgradePlaceholderList()` เปลี่ยนรายชื่อที่บันทึกไว้เป็นรายชื่อจากรูป เฉพาะเมื่อรายชื่อนั้นยังเป็นตัวอย่างเดิมเป๊ะ
- `src/features/contestants/ContestantManagerModal.tsx` และ `contestantEdits.ts`: เพิ่มและแก้ไขผู้เข้าแข่งขัน
- `src/features/contestants/ContestantAvatar.tsx`: รูปผู้เข้าแข่งขันในหน้าควบคุม ถ้าไม่มีรูปจะแสดงเลขแทน
- `src/features/stage/overlay/ContestantBadge.tsx`: การ์ดบนเวที
- `src/types/question.ts`: `Contestant` มีฟิลด์เพิ่ม `nickname?` และ `photoKey?`
- `src/types/music.ts`: เพิ่ม `trackVolumes?` และ `trackLevel()`
- `src/types/timer.ts`: เพิ่ม `warningVolume`, `finishVolume`, `spinStartVolume`, `spinTickVolume`, `wordLockVolume`, `revealVolume`
- `src/features/audio/audioEngine.ts`: แยก gain bus ต่อเอฟเฟกต์ และมี `setEffectVolumes()`

รูปแบบ `Photo/numbers.txt` (ตัวอย่างนี้ใช้ชื่อสมมติ ไฟล์จริงอยู่บนเครื่องผู้ใช้เท่านั้น):
```text
# หมายเลขผู้เข้าแข่งขัน: บรรทัดละคน "ชื่อเล่น หมายเลข" (ชื่อเล่นต้องตรงกับชื่อไฟล์รูป)
เอ 01
บี 02
ซี 05
```

ตัวอ่านเลข (คัดจาก `src/data/contestantPhotos.ts`):
```ts
export function parseNumbersFile(text: string): Record<string, number> {
  const numbers: Record<string, number> = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(/^(.*?)[\s:=,-]*(?:ST)?\s*(\d+)$/i);
    if (!m) continue;
    const nickname = m[1].trim().normalize('NFC');
    if (nickname) numbers[nickname] = parseInt(m[2], 10);
  }
  return numbers;
}
```

ระดับเสียงของแต่ละเพลง (คัดจาก `src/types/music.ts`):
```ts
export function trackLevel(track: MusicTrack, trackVolumes: Record<string, number> = {}): number {
  const set = trackVolumes[track.id];
  if (typeof set === 'number' && !isNaN(set)) return Math.max(0, Math.min(1, set));
  return track.sourceType === 'preset' ? 1 : track.defaultVolume;
}
```

## 5. [Prompt for the Next AI]
```text
คุณกำลังทำงานต่อในโปรเจกต์ WebRandomStar ที่ C:\Star (repo public: Doub1eKill/WebRandomStar, branch main)
ซึ่งเป็นแอป React 19 + Vite 6 + TypeScript สำหรับงานประกวดบนเวที
ก่อนเริ่ม ให้อ่าน Handoff.md ที่ root ของ repo และ git log ล่าสุด ตอนนี้ไม่มีงานค้าง ให้รอคำสั่งงานใหม่จากผู้ใช้

กติกา:
- ตอบเป็นภาษาไทย
- ทุกงานให้แยก branch ใหม่จาก main แล้วตรวจด้วย npx tsc -b, npx vitest run, npm run lint, npm run build
  และเช็คใน vite preview ก่อนรายงาน
- อย่า commit จนกว่าผู้ใช้จะกด Create PR
- ตอนเปิด PR ให้ commit โค้ดก่อน แล้ว commit อัปเดต Handoff.md แยกอีก commit และเปิด PR แบบ ready
- merge เฉพาะเมื่อผู้ใช้สั่ง: เช็คก่อนว่า CI verify ผ่านบน head commit
  แล้วใช้ gh pr merge --merge --match-head-commit <sha>
- เมื่อผู้ใช้สั่ง "Clean up now" ให้อัปเดต Handoff.md บน main เป็น merged แล้วลบ branch ทั้งในเครื่องและบน origin

ข้อห้ามด้านความเป็นส่วนตัว:
- ห้าม commit อะไรจากโฟลเดอร์ Photo/ (รูปและ numbers.txt)
- ห้ามใส่ชื่อจริงของผู้เข้าแข่งขันใน commit, PR, Handoff.md หรือเทสต์ ให้ใช้ชื่อสมมติแทน
- ก่อน commit ให้สแกน staged diff หาทุกส่วนของชื่อไฟล์ใน Photo/ ทุกครั้ง
```
