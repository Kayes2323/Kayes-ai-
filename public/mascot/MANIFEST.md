# KAYES AI Mascot — Expression Sheet + Pose Set — MANIFEST

**Source anchor (FINAL, approved 2026-12-07):** `../complete/public/mascot/master-anchor.webp`
(sha256 `e64c9a4cdb95fe58b211998c8c0f10fabff22bac4aaca4e6a37f573a60a9723c`)
**Character Bible:** `~/workspace/your_files/kayes-mascot-final-pack/character-bible.md` (LOCKED identity — every asset below was generated from the anchor as the reference image; only the expression or the pose was changed).
**Generated:** 2026-12-08. **Result: 12 / 12 PASS, 0 dropped, 0 regenerations needed.** Every image was visually checked against the 5-item Character Bible checklist (1. face matches anchor at a glance, 2. neat side-parted hair, 3. white shirt + cream trousers + left-wrist watch, 4. slim tall 5'7" proportions, 5. same semi-realistic render style). No text, watermark, extra people or extra fingers in any image. No original photographs used anywhere.

## Expressions — `expressions/`

| File | Use (per Bible placement) | QC |
|---|---|---|
| `expressions/happy.webp` | Onboarding — friendly smile; also correct-answer / welcome moments | PASS — warm open smile, eyes crinkled, same pose/outfit/watch as anchor |
| `expressions/thinking.webp` | Empty dashboard — thinking; also waiting / working-through-a-question | PASS — hand to chin, thoughtful gaze slightly up, face/outfit unchanged |
| `expressions/listening.webp` | Listening exercise — attentive listening | PASS — slight head tilt, attentive warm look, same pose as anchor |
| `expressions/confused.webp` | Stuck / needs-help state; gentle puzzled look when the user is lost | PASS — raised eyebrow, slight tilt, puzzled but gentle, all else unchanged |
| `expressions/proud.webp` | Correct answer; mission completed — confident success | PASS — confident smile, chest out, arms crossed, watch on left wrist |
| `expressions/encouraging.webp` | Wrong answer — encouraging; try-again moments | PASS — warm reassuring smile, left-hand thumbs-up, watch visible |

## Poses — `poses/`

| File | Use (per Bible placement) | QC |
|---|---|---|
| `poses/welcome.webp` | Splash screen — welcome pose | PASS — one hand raised in a friendly wave, warm smile, 5 fingers, face/outfit unchanged |
| `poses/pointing.webp` | Explaining / directing attention to content | PASS — pointing to the side, teaching gesture, face in three-quarter view still matches anchor |
| `poses/teaching.webp` | Vocabulary explanation — teaching | PASS — open palm-up presenting hand, friendly explaining expression |
| `poses/working.webp` | Study / work session; dashboard working state | PASS — seated at desk with laptop, focused, same shirt/trousers/watch; face and hair match |
| `poses/celebrating.webp` | Streak / milestone — celebrating | PASS — both arms raised, joyful smile, watch on left wrist |
| `poses/problem-solving.webp` | Problem-solving / mission in progress; confident thinking | PASS — arms crossed, one hand on chin, thoughtful confident look |

## Notes

- The Bible's "Waiting/loading → Calm" slot has no dedicated asset in this set; reuse the anchor (default pose) or `expressions/listening.webp` for loading states until a calm variant is requested.
- `problem-solving.webp` and `thinking.webp` are intentionally distinct: thinking = hand to chin, gaze up, one hand in pocket; problem-solving = arms crossed with one hand on chin, facing forward.
- All 12 files are WebP, full-body, plain light background, matching the anchor's framing.
