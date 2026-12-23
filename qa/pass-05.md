# Keystone · Motion and layout review 05

## Watch the browser recordings

[Desktop at 1280 × 800](pass-05-desktop.mp4) · [Emulated touch viewport at 392 × 844](pass-05-mobile.mp4)

| Recording time | What to look for |
| --- | --- |
| 0–5 seconds | Original hero, pointer response and touch rotation |
| 5–8 seconds | Small scroll movements. At six seconds the book has turned slightly with the cover still down |
| 8–18 seconds | Cover lift and page movement with stops partway through the turn |
| 18–26 seconds | The paper extends from the settled spread and turns past the photograph |
| 27–38 seconds | Program selector and five academic objects |
| 39–49 seconds | Numbered portraits, desktop hover, profile expansion and return |
| 50–58 seconds | Empty blue stage, first-place reveal and solo hold |
| 59–63 seconds | Second and third place enter in order |
| 63–69 seconds | Reverse to first place, then restore the full composition |
| 70–76 seconds | Class and year changes with a short reveal |
| 76–81 seconds | Fast reverse to the hero |

The walkthroughs use the live page with scripted scroll positions, pointer movement, button clicks and filter changes. Chrome omits the native pointer from its video stream, so the recording mirrors the pen at the pointer location. The browser checks use a separate 135-pixel wheel input at 1440 × 900. [View the settled position after that input](pass-05/1440/hero-0.15.jpg).

## Scroll choreography

One viewport height is the visible height of the browser. The About section starts 2.2 viewport heights below the start. During the first 18% of a viewport, rotation leads the opening. From 18% to 145%, the cover moves with a gradual start, a steady middle and a gradual stop. The paper begins feeding at 145.8%. A damped response follows the absolute scroll offset, with no wheel interception.

The results stage uses a GSAP ScrollTrigger timeline with a CSS sticky container. First place begins at 15% and its score settles near 45%. Both side portraits wait until about 60%. Second place leads third by 8 percentage points. The complete group is visible after 92%. Once a filter is chosen the selected group appears on a shorter timeline. Returning above the section resets the arrival sequence. Reduced motion removes the scroll hold, portrait travel and score counting.

## Paper and layout

The sheet shares eleven vertices and two neighbouring rows of the moving page. A transported frame follows the spline. A limit on rotation per unit of length and a bowed cross section control the width through bends. Two narrow side strips give the cut edges depth. The lighting uses surface normals calculated from the deformed vertices. The diagrams use the length along the unrolled sheet so the scroll response can move the surface without sliding its ink.

This is an interactive approximation of lightweight paper. The path and twists are authored. Light transmission and the cast shadow are approximations, and sharp turns can still show perspective compression. No physical phone or tablet was used for testing.

## Timing on Intel HD Graphics 620

The browser animation callback rate was measured without recording. The touch viewport used the same graphics hardware at twice its CSS resolution.

| Sequence | Desktop 1440 × 900 | Touch viewport 392 × 844 |
| --- | ---: | ---: |
| Opening | 56.9 FPS | 59.3 FPS |
| Paper and About | 54.0 FPS | 59.5 FPS |
| Academics approach | 58.5 FPS | 60.0 FPS |
| Class changes | 58.6 FPS | 58.4 FPS |
| Fast reverse | 59.4 FPS | 60.0 FPS |

The desktop paper sequence was the heaviest part. The adaptive renderer temporarily reduced its internal buffer from 1440 × 900 to 1238 × 774. Its 95th-percentile frame interval was 33.3 ms. Two opening frames and two paper frames exceeded 34 ms. The longest opening frame took 133 ms. Screen recording adds overhead, and playback is encoded at 30 FPS.

[Scene measurements](motion-profile.json) · [Browser and accessibility checks](report.json) · [Portrait, podium and filter checks](pass-05/exhibition.json)

## Checks and limitations

The production build and all nine tests passed. The automated browser suite covered 360, 390, 768, 1280, 1440 and 1920 pixel widths. Desktop and mobile accessibility scans each returned 50 passed rules, zero violations and one inconclusive rule. Further manual accessibility testing is still useful.

The focused test exercised the portrait at its visible location, checked that the original photograph moved, interrupted a second opening with Escape, and verified the selected teacher's focus and original scroll position. It also checked the CSS selection rules for headings, portraits, controls, body copy and contact details. Rapid changes of class and year ended on the expected student group. The following section stayed in place during both entrances and after filtering.

| Focused test | Faculty | Results |
| --- | ---: | ---: |
| Desktop 1440 × 900 | 42.3 FPS | 45.4 FPS |
| Touch viewport 390 × 844 | 56.2 FPS | 59.7 FPS |
| Reduced motion 1280 × 800 | 59.4 FPS | 59.0 FPS |

The desktop entrance test includes a jump directly into the faculty section and a three-second traversal of the achievement stage. Frame pacing on this integrated GPU was less consistent than in the 3D scene, especially during the first portrait reveals. These are short browser measurements, not a guarantee of sustained performance.

### Still frames

[Opening](pass-05/1440/hero-0.88.jpg) · [Page connection after resize](pass-05/1440/join-resize.jpg) · [Faculty](pass-05/1440/hover.jpg) · [Profile](pass-05/1440/profile.jpg) · [Empty stage](pass-05/1440/stage-0.115.jpg) · [First place](pass-05/1440/stage-0.5.jpg) · [Side reveal](pass-05/1440/stage-0.71.jpg) · [Full group](pass-05/1440/stage-0.98.jpg) · [Changed group](pass-05/390/switched.jpg)
