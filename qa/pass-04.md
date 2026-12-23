# Keystone visual review · Pass 04

## Recordings

- [Desktop walkthrough](pass-04-desktop.mp4) at 1280 × 800. The pointer in the recording mirrors real mouse events because Chrome omits the system pointer from screen captures.
- [Mobile walkthrough](pass-04-mobile.mp4) at an emulated 392 × 844 viewport with touch input.
- [Page connection at full detail](pass-04-macro.mp4). This 12-second crop samples the existing WebGL scene at fixed time steps, two simulation updates per video frame. The page background below the canvas is solid navy in this isolated view. Use this clip to inspect surface continuity.
- [Real-time detail capture](pass-04-connection.mp4). This 17-second browser capture includes the page underneath the scene. The screen recorder sampled 11.7 frames per second at high resolution. Both detail clips include reversals.

Both walkthroughs use the same timing. The first five seconds show the entrance and input response. The book opens and the paper unwinds from 5 to 14 seconds. Academics starts at 18 seconds, faculty at 30 seconds and results at 39 seconds. The last three seconds show a rapid return to the hero.

## What changed

The page and ribbon share eleven edge positions, the animated page transform and the stock shader. The next two rows of the page establish the outgoing slope and curvature. A smooth blend carries this surface into the longer, twisting paper path. The shadow follows the projected path as the sheet rolls. An inked closing rule marks the settled end.

The faculty profile carries the same image into the dialog, preserving the crop during travel. Closing restores the photograph, rail offset, page scroll and keyboard focus. Results switch in two phases. A new selection cancels the pending group change. Screen readers receive the final score independently of the visible count. Reduced motion bypasses the moving image and counters.

The design adapts the masking techniques in Codrops’ [double-image hover study](https://tympanus.net/codrops/2023/03/01/double-image-hover-effects-with-clip-path-animations/) and [directional clipping study](https://tympanus.net/codrops/2023/03/14/fullscreen-clip-animation/). The [shared-element example](https://tympanus.net/codrops/2026/07/30/building-an-infinite-gsap-scroll-gallery-with-parallax-and-flip-transitions/) informed the portrait movement. This implementation uses native browser animations.

## Browser measurements

Chrome 159 on Windows with Intel HD Graphics 620, measured without video capture. Values show browser animation callbacks per second. They do not measure display scanout. Phone-sized tests use the same computer’s GPU. The comparison is with the saved Pass 03 run.

| Sequence | Pass 03 desktop | Pass 04 desktop | Desktop 95th percentile | Pass 04 phone viewport |
| --- | ---: | ---: | ---: | ---: |
| Book opening | 59.0 | 58.5 | 16.9 ms | 59.8 |
| Paper and About | 58.5 | 59.0 | 17.0 ms | 60.0 |
| Academics approach | 59.5 | 60.0 | 17.2 ms | 59.5 |
| Class changes | 60.0 | 60.0 | 17.0 ms | 60.0 |
| Fast reverse | 60.0 | 60.0 | 17.1 ms | 60.0 |

Desktop was 1440 × 900 at device scale 1. Phone emulation was 392 × 844 at scale 2. The longest desktop frame was 83.4 ms during the paper sequence. Two opening frames and one paper frame exceeded 34 ms. The measurements preceded a final adjustment to how the ribbon casts its shadow.

| Entrance | Initial desktop | Two repeat runs | Reduced motion, same desktop | Touch viewport |
| --- | ---: | ---: | ---: | ---: |
| Faculty | 52.4 | 54.4 and 58.2 | 60.0 and 60.0 | 57.5 |
| Results | 46.7 | 54.5 and 58.8 | 52.0 and 60.0 | 58.8 |

Each repeat includes the jump into the section and 1.6 seconds of animation time with images decoded. The results entrance was the most variable. Its initial 95th percentile was 50 ms, with 33.4 and 17.6 ms on repeat. The following section moved by zero pixels during both entrances and after rapid result changes. These short samples vary with system load.

## Verification

The production build, type check, lint and seven automated tests passed. Browser checks covered widths of 360, 390, 768, 1280, 1440 and 1920 pixels. The exact signature and class layout were stable across all six. The browser checks exercised keyboard navigation, focus restoration, interrupted profile opening, rapid class and year changes, touch input and reduced motion. Automated accessibility scans reported 50 passed rules, zero violations and one inconclusive rule on each of desktop and mobile. This is not a full accessibility certification.

The ribbon is a procedurally deformed surface with approximated paper transmission, edge fibres and a projected soft shadow. At very shallow angles the paper can look thin. Neither a full paper mechanics simulation nor ray-traced lighting runs in the browser. The demonstration data, Academy Life gallery and backend scope are unchanged.

[Layout checks](pass-04/layout.json) · [Interaction checks](pass-04/exhibition.json) · [Motion comparison](pass-04/compare.json) · [Scene timings](motion-profile.json) · [Browser report](report.json)
