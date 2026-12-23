# Bradley Redesign images

All in `assets/projects/bradley-redesign/`. Each is a low-res stand-in, 1440px
wide. The final versions will be 2880px wide with the same filenames.

| File | Now | Status |
|---|---|---|
| `cost-try-1.jpg` | 1440 × 600 | stand-in |
| `cost-try-2.jpg` | 1440 × 600 | stand-in |
| `cost-try-3.jpg` | 1440 × 600 | stand-in |
| `original-full.jpg` | 1440 × 2486 | stand-in |
| `redesign-full.jpg` | 1440 × 6502 | stand-in |
| `redesign-hero.jpg` | 1440 × 990 | stand-in |
| `section-1-hero.jpg` | 1440 × 893 | stand-in |
| `section-2-study.jpg` | 1440 × 895 | stand-in |
| `section-3-need.jpg` | 1440 × 424 | stand-in |
| `section-4-quote.jpg` | 1440 × 442 | stand-in |
| `section-5-studios.jpg` | 1440 × 903 | stand-in |
| `section-6-careers.jpg` | 1440 × 843 | stand-in |
| `section-7-faculty.jpg` | 1440 × 702 | stand-in |
| `section-8-cost.jpg` | 1440 × 555 | stand-in |
| `section-9-apply.jpg` | 1440 × 404 | stand-in |
| `team-full.jpg` | 1440 × 8516 | stand-in |
| `team-hero.jpg` | 1440 × 1000 | stand-in |

## Home page card

| File | Now | Status |
|---|---|---|
| `thumb.jpg` (and `thumb-800.jpg`) | 1400 × 1050 | placeholder cover, made from `redesign-full.jpg` |

## When the finals arrive

- Remake each `.webp` copy. The page serves the webp first, so a new jpg alone changes nothing for most visitors.
- Update `w` and `h` in `BD_PIC` in `script.js`.
- `team-full` would be about 17,000px tall at 2880 wide. WebP stops at 16,383px, so it needs a different plan (a narrower export, or jpg only). Phones also struggle to draw an image that large, so a narrower export is the safer choice.
