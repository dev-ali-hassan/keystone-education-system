# Keystone visual review · Pass 02

[Desktop recording](./pass-02-desktop.mp4) · [Mobile recording](./pass-02-mobile.mp4) · [Opening](./desktop-turn.png) · [Paper](./desktop-paper.png) · [About](./about.png) · [Academics](./academics.png)

Both recordings use the local production build in Chrome. Each lasts 33 seconds. The desktop viewport is 1280 × 800. The mobile view uses 392 × 844 CSS pixels at 1.5× resolution with touch emulation. The small white pointer and tap marker appear only in the recordings.

| Time | What to review |
| --- | --- |
| 0–5 s | Entrance, slow and quick changes of pointer direction on desktop, horizontal touch drag on mobile |
| 5–10 s | Receding pedestal, front board rotation, individual leaves turning and the illustrated spread |
| 10–17 s | Paper lifting from the lower margin and passing the copy, photograph and figures |
| 17–26 s | All five classes and their animated scientific models |
| 26–33 s | Quick return through the book, forward scroll to About, reverse to the cover |

## Rendering and performance

The entire sequence uses one WebGL canvas. The leather normal and roughness texture, foil relief and moving studio reflections are shaded in real time. The plinth reflection and soft shadows use approximations calculated from the scene geometry, so there is no separate shadow map to resize or reflection pass to render. The paper uses a deforming mesh with turned edges, front and reverse shading, and simulated transmission. The three stamp masks use one byte per pixel instead of four, saving approximately 17 MiB including mipmaps on desktop.

The renderer caps its initial drawing buffer by device pixel ratio and pixel count. It samples frames in groups of 60, reduces resolution in steps under sustained load and waits for five healthy groups before increasing resolution. It stops continuous rendering when hidden, paused or beyond the narrative. When reduced motion is requested, the book and scientific models use still images.

[Browser checks](./report.json) include frame timing for the settled hero. [Motion measurements](./motion-profile.json) cover the opening, scrolling, class changes and reversal separately. Both measure browser animation callbacks. They do not measure physical display refresh or guarantee a frame rate on other devices. Recording and timing run separately because video capture adds work.

## Repeating the review

With the production server running locally on port 3100, run these commands from the project directory in PowerShell. Capture uses Chrome and FFmpeg. The still models can be regenerated with `node scripts/studies.mjs`.

```powershell
$env:TARGET_URL = 'http://127.0.0.1:3100'
npm.cmd run qa
node scripts/profile-motion.mjs
node scripts/record.mjs
node scripts/record.mjs --mobile
```

The demonstration content remains local. The review covers the hero through Academics.
