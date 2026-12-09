# Mascot opening intro

`src/components/MascotIntro.tsx` + `src/components/mascot-intro.css`, mounted in `app/layout.tsx`.

- ~30s, 6 scenes: walk-in (5s) → Hi (5s) → breathe/meditate (6s) → music (5s) → laptop work (5s) → welcome + "Enter your Vault" (waits for a click).
- Uses ONLY the approved stills in `public/mascot/` (master anchor, `welcome`, `listening`, `working`). Nothing is drawn on or edited into the figure (anchor sha256 unchanged). Motion = CSS transform on the image; extra "layers" (ground, rings, equalizer, notes, code lines, speech bubble) sit around the figure.
- Shown once per Asia/Dhaka day (`localStorage` key `kayes-intro-seen`). "Replay welcome" button on Home. Skip button and Esc close it. `prefers-reduced-motion` = one static card. Background is `inert` while open.
- No audio, no network calls, no new dependencies.

## Honest limits
- There are no walking, meditating or headphones poses in the approved set. Those scenes are the standing/listening stills animated (glide + bob, breathing scale, head-bob). A real walk cycle, seated meditation or headphones need NEW poses.
- New poses = image generation from Kayes's photo (third-party service, credits, drift risk). Not done without Kayes's go-ahead. Add them under `public/mascot/poses/` and point the scene's `img` at them.
