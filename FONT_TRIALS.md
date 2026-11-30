# Font trials (Nov 29-30, 2026)

Why: Space Grotesk reads as "AI-generated / vibe coded", so we tried replacements.

## Where it stands

- **Display (name, section headings, case-study headings): Archivo Black.** Kept.
- **Secondary text: IBM Plex Sans.** Jack's pick so far. Live on the hero role line, badge, "View projects" button and nav links, and now the Pot Clip page body.
- **Rest of the site's body text: still Space Grotesk.** Move it to Plex once Jack likes the Pot Clip page.
- **Bradley page: untouched** (Space Grotesk) until that redesign is finished.

## Everything we tried

| Font | Used for | Notes |
|---|---|---|
| Satoshi | hero role line, hero column, nav, Pot Clip body | Clean, geometric, quiet. Jack: "not bad". Claude's #2. Free licence allows web. |
| Archivo (variable, 85% width on bold) | same surfaces | Jack: "I like it but go to Archivo again" (after Urbanist). Felt wide when bold, so the bold hero labels used 85% width. Matches Archivo Black. Claude's #3. |
| Switzer | same surfaces | Tried briefly; not kept. |
| Archivo Narrow | same surfaces | Tried briefly; not kept. |
| Barlow Condensed | same surfaces | Tried briefly; not kept. |
| Urbanist | same surfaces | Jack: "I like it". Went back to Archivo after. |
| **IBM Plex Sans** | Pot Clip page + hero secondary | **Claude's #1**: readable, structured, squared shapes suit the hard-edged look. **Jack leaning toward it.** Its lowercase is large, so Pot Clip paragraphs are 17px (not 18). |
| Mona Sans | Pot Clip switcher | Too close to Archivo to be worth switching. |
| Space Grotesk | Pot Clip switcher | The one being replaced. Most recognisable. |
| Bricolage Grotesque ExtraBold | hero name, Pot Clip headings, section headings | **Jack: "I like it a lot."** Close to Archivo Black but a bit rounder and friendlier. Jack chose Archivo Black for the main type anyway. Worth remembering for later. |
| Spline Sans | Pot Clip switcher | Friendly and round, too soft for the site. |
| SF Pro | Pot Clip switcher (briefly) | Dropped: Apple does not allow it on websites. |

## Where the work lives

- The Pot Clip page has a font switcher (top right) to compare faces. Delete the `csFontTrial` block in `script.js`, `#csFonts` in `index.html` and the `data-font` rules in `styles.css` when done.
- Font files for every face tried are in `assets/fonts/`. Delete the unused ones at the end.
- Bricolage hero / heading versions are in git history (commits "Hero trial" and "section headings").
- Not re-measured for the new faces: the loading skeleton bars for the hero.
