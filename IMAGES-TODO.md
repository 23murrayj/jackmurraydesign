# Bradley Redesign images

All in `assets/projects/bradley-redesign/`. The redesign images are final. The
rest are 1440px stand-ins.

| File | Now | Status |
|---|---|---|
| `cost-try-1.jpg` | 1440 × 600 | stand-in |
| `cost-try-2.jpg` | 1440 × 600 | stand-in |
| `cost-try-3.jpg` | 1440 × 600 | stand-in |
| `original-full.jpg` | 1440 × 2486 | stand-in |
| `redesign-full.jpg` | 2000 × 8928 | final |
| `redesign-hero.jpg` | 2160 × 1485 | final |
| `section-1-hero.jpg` | 2160 × 1478 | final |
| `section-2-study.jpg` | 2160 × 1134 | final |
| `section-3-need.jpg` | 2160 × 551 | final |
| `section-4-quote.jpg` | 2160 × 671 | final |
| `section-5-studios.jpg` | 2160 × 1349 | final |
| `section-6-careers.jpg` | 2160 × 1268 | final |
| `section-7-faculty.jpg` | 2160 × 1056 | final |
| `section-8-cost.jpg` | 2160 × 950 | final |
| `section-9-apply.jpg` | 2160 × 609 | final |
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
