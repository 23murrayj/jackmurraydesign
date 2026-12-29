# Bradley Redesign images

All in `assets/projects/bradley-redesign/`. Nothing on the page is a stand-in now.

| File | Size | Note |
|---|---|---|
| `journey-map-thumb.jpg` | 1861 × 1230 | cropped from Jack's screenshot of the board |
| `wireframe-program.jpg` | 980 × 1859 | |
| `wireframe-homepage.jpg` | 655 × 1401 | a sharper export would be welcome |
| `figma-working-file.jpg` | 2400 × 1439 | |
| `original-full.jpg` | 2000 × 3452 | |
| `team-full.jpg` | 2000 × 11758 | also cut in three on the page; the white strip under the footer is cropped off |
| `redesign-full.jpg` | 2000 × 8928 | |
| `team-hero.jpg`, `redesign-hero.jpg` | 2160 wide | |
| `section-1-hero.jpg` to `section-9-apply.jpg` | 2160 wide | |
| `section-10-footer.jpg` | 2000 × 533 | cut from `redesign-full.jpg`, y 8395 down |
| `phones.webp` | 2400 × 1600 | the large view |
| `phone-hero.webp`, `phone-cost.webp`, `phone-apply.webp` | 900 × 1666 | the three on the page, transparent with shadow |
| `mock-mac.webp`, `mock-page.webp`, `mock-phone.webp` | | the opening mockup |

## If a picture is replaced

- Remake the `.webp` copy. The page serves the webp first, so a new jpg alone changes nothing for most visitors.
- Update `w` and `h` in `BD_PIC` in `script.js`. The `?v=` hash updates itself on commit.
- The markers, the team page's cuts and the side-by-side notes are placed by percentages in `renderBradleyStudy`.
