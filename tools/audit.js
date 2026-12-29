#!/usr/bin/env node
/* tools/audit.js - the static half of the site audit. Run it before any
 * commit that touches more than one file:
 *
 *     node tools/audit.js
 *
 * WHY IT IS A FILE. This has been written from scratch three times as a
 * throwaway, and each time it found something and then vanished - the same
 * fate the occupancy scan and the loudness measurement had before they
 * moved into tools/field-check.js. The run on 2026-11-11 found 76 dead
 * i18n keys (19 per language): translations for four placeholder projects
 * that were deleted long ago, two filter categories with no projects, two
 * dialog labels superseded by aria-labelledby, and lang.name, which the
 * language menu never used because a language name should always appear in
 * its own language and so is hardcoded in the markup.
 *
 * TWO FALSE POSITIVES ARE HANDLED EXPLICITLY, because both have nearly got
 * live code deleted:
 *   - CSS comments name classes that are not selectors, so comments are
 *     stripped before any "is this class used" question;
 *   - classes built from template literals (shape-circle, layout-masonry,
 *     size-tall) never appear as whole words anywhere.
 * The same applies to i18n: proj.<id>.* and cat.<CATEGORY> are composed at
 * runtime, so the live ids and categories are read out of projectData and
 * fed to the check rather than guessed at.
 *
 * What it does NOT cover, because it needs a running page: contrast,
 * horizontal overflow, console errors, focus order, and any count that
 * only exists after JS runs (.reveal is 19 at runtime and 16 in markup).
 * Drive the page for those. tools/field-check.js covers the hero field.
 */
const fs = require('fs');
const path = require('path');
const R = require('path').join(__dirname, '..') + '/';
const read = f => fs.readFileSync(R + f, 'utf8');
const exists = f => fs.existsSync(R + f);

const html = read('index.html');
const cssRaw = read('styles.css');
const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, ' ');
const js = read('script.js');
const i18n = read('i18n.js');
const notFound = read('404.html');
// the six live project ids and the categories they use - the i18n check
// needs them, because proj.<id>.* and cat.<CATEGORY> are looked up as
// 'proj.' + id and never appear as literals anywhere
const LIVE_IDS = [...new Set([...js.matchAll(/^ {2}'([\w-]+)':\s*\{\s*$/gm)].map(m => m[1]))];
const LIVE_CATS = [...new Set([...js.matchAll(/category:\s*'([^']+)'/g)].map(m => m[1]))];
let problems = 0;
const say = (label, ok, detail) => {
  if (!ok) problems++;
  console.log((ok ? '  ok   ' : '  FAIL ') + label + (detail ? '  ' + detail : ''));
};

console.log('\n— leftovers in source');
for (const [name, needle] of [['debugger', /\bdebugger\b/], ['console.log', /console\.log\(/],
                              ['TODO/FIXME', /\b(TODO|FIXME|XXX)\b/]]) {
  const hits = ['index.html', 'styles.css', 'script.js', 'i18n.js'].filter(f => needle.test(read(f)));
  say(name, hits.length === 0, hits.join(' '));
}

console.log('\n— dead CSS classes');
{
  const classes = new Set();
  for (const m of css.matchAll(/\.([a-zA-Z][\w-]*)/g)) classes.add(m[1]);
  const elsewhere = html + js + i18n;
  const dead = [...classes].filter(c => {
    if (new RegExp('\\b' + c + '\\b').test(elsewhere)) return false;
    /* Built from a template literal: shape-circle, layout-masonry and
       size-tall never appear as whole words - they are written
       `shape-${def.type}`. Missing this is how an earlier audit nearly
       deleted four live rules. */
    const prefix = c.replace(/-[^-]+$/, '-');
    return prefix === c || (!elsewhere.includes('`' + prefix) && !elsewhere.includes(prefix + '$'));
  });
  say('every class is referenced', dead.length === 0, dead.join(' '));
  console.log('       ' + classes.size + ' classes');
}

console.log('\n— unused CSS custom properties');
{
  const declared = new Set();
  for (const m of cssRaw.matchAll(/^\s*(--[\w-]+)\s*:/gm)) declared.add(m[1]);
  const unused = [...declared].filter(v => (cssRaw + js + html).split('var(' + v).length - 1 === 0);
  say('every custom property is used', unused.length === 0, unused.join(' '));
  console.log('       ' + declared.size + ' properties');
}

console.log('\n— uncalled functions in script.js');
{
  const declared = [...js.matchAll(/^\s*(?:async\s+)?function\s+(\w+)/gm)].map(m => m[1]);
  const uncalled = declared.filter(f => js.split(new RegExp('\\b' + f + '\\b')).length - 1 <= 1);
  say('every function is called', uncalled.length === 0, uncalled.join(' '));
  console.log('       ' + declared.length + ' functions');
}

console.log('\n— i18n');
{
  const langs = ['en', 'es', 'ja', 'it'];
  const blocks = {};
  const slices = {};
  for (const lang of langs) {
    const a = i18n.indexOf('\n    ' + lang + ': {');
    let b = i18n.indexOf('\n    },', a);
    if (b < 0) b = i18n.indexOf('\n    }', a);        // the last block has no trailing comma
    slices[lang] = i18n.slice(a, b);
    blocks[lang] = [...slices[lang].matchAll(/^      '([^']+)'\s*:/gm)].map(m => m[1]);
  }
  const counts = langs.map(l => blocks[l].length);
  say('key counts equal', new Set(counts).size === 1, counts.join(' / '));
  for (const l of langs.slice(1)) {
    const missing = blocks.en.filter(k => !blocks[l].includes(k));
    const extra = blocks[l].filter(k => !blocks.en.includes(k));
    say('parity en vs ' + l, !missing.length && !extra.length,
      (missing.length ? 'missing ' + missing.join(',') : '') + (extra.length ? ' extra ' + extra.join(',') : ''));
  }
  for (const l of langs) {
    const d = [...new Set(blocks[l].filter((k, i) => blocks[l].indexOf(k) !== i))];
    if (d.length) say('duplicate keys in ' + l, false, d.join(','));
  }
  const used = new Set();
  const markup = html + js + notFound;
  for (const m of markup.matchAll(/data-i18n(?:-\w+)?="([\w.]+)"/g)) used.add(m[1]);
  for (const m of notFound.matchAll(/I18N\.t\('([\w.]+)'\)/g)) used.add(m[1]);
  // keys composed at runtime
  for (const id of LIVE_IDS) for (const k of ['desc', 'type', 'role', 'body']) used.add('proj.' + id + '.' + k);
  for (const k of blocks.en) if (/^proj\.[\w-]+\.alt\.\d+$/.test(k) && LIVE_IDS.some(id => k.startsWith('proj.' + id + '.'))) used.add(k);
  for (const c of LIVE_CATS) used.add('cat.' + c);
  for (const m of js.matchAll(/T\.t\('([\w.]+)'\)/g)) used.add(m[1]);
  for (const m of js.matchAll(/setAttribute\('data-i18n'[^)]*'([\w.]+)'\)/g)) used.add(m[1]);
  const missingKeys = [...used].filter(k => !blocks.en.includes(k));
  say('every referenced key exists', missingKeys.length === 0, missingKeys.join(' '));
  const unusedKeys = blocks.en.filter(k => !used.has(k) && !markup.includes("'" + k + "'") && !markup.includes('"' + k + '"'));
  say('every key is referenced', unusedKeys.length === 0, unusedKeys.join(' '));
  /* THE DISCLAIMER CANNOT DRIFT. pot-clip carries a real trademark and is
     not a client project; the paragraph that says so is the last one of
     proj.<id>.body, which is what the markup fallback and the JSON-LD
     description are built from. The case-study layout hides .project-body,
     so it needs that paragraph as a key of its own - and two copies of a
     safety-critical string in four languages is eight chances to edit one
     and not the other. Checked here rather than written down as a step
     somebody has to remember. */
  const valueOf = (lang, key) => {
    const pat = new RegExp("^      '" + key.replace(/\./g, '\\.') + "': (\".*\"),$", 'm');
    const m = slices[lang].match(pat);
    return m ? JSON.parse(m[1]) : null;
  };
  for (const id of LIVE_IDS) {
    /* THE SAME TEMPERED-LAZY BUG THIS FILE HAS NOW SHIPPED THREE TIMES:
       a lazy run between a record's start and a field inside it does not
       stop at the end of the record, so operator-coaching matched its own
       opening brace and then pot-clip's disclaimer six projects later and
       reported four languages wrong. If you match one record out of many,
       forbid the record's own start token inside the run. */
    const m = js.match(new RegExp(
      "^  '" + id + "':(?:(?!^  ')[\\s\\S])*?^      disclaimer: '([\\w.-]+)'", 'm'));
    if (!m) continue;
    const bad = [];
    for (const lang of langs) {
      const body = valueOf(lang, 'proj.' + id + '.body');
      const disc = valueOf(lang, m[1]);
      if (!body || !disc) { bad.push(lang + ' (key missing)'); continue; }
      if (body.split('\n\n').pop() !== disc) bad.push(lang);
    }
    say(id + ": the disclaimer matches the write-up's last paragraph",
      bad.length === 0, bad.join(' '));
  }
  console.log('       ' + counts[0] + ' keys x 4 languages');
}

console.log('\n— the project list agrees everywhere');
{
  const inData = [...new Set([...js.matchAll(/^ {2}'([\w-]+)':\s*\{\s*$/gm)].map(m => m[1]))];
  const sitemap = read('sitemap.xml');
  const llms = read('llms.txt');
  const jsonLd = (html.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/) || [''])[0];
  const sets = {
    projectData: inData,
    sitemap: [...new Set([...sitemap.matchAll(/\/work\/([\w-]+)/g)].map(m => m[1]))],
    llmsTxt: [...new Set([...llms.matchAll(/\/work\/([\w-]+)/g)].map(m => m[1]))],
    jsonLd: [...new Set([...jsonLd.matchAll(/\/work\/([\w-]+)/g)].map(m => m[1]))],
  };
  const sig = o => o.slice().sort().join(',');
  for (const [k, v] of Object.entries(sets)) say(k + ' (' + v.length + ')', sig(v) === sig(sets.projectData), sig(v));

  // THE FIFTH FILE. index.html writes the six projects out inside #gallery -
  // titles, one-line descs and the full write-ups - so the document says what
  // the work is before renderGallery() replaces it with the real cards. That
  // makes it a copy of projectData and of i18n.js's English block, and a copy
  // drifts: a renamed project or a reworded write-up leaves the pre-script
  // page telling a reader something the page itself no longer says, and the
  // readers it exists for are the ones that never run the script and so can
  // never be corrected by it.
  // Checked by RE-DERIVING it rather than by comparing fields. The block is
  // generated by tools/write-fallback.js, so the honest question is not
  // "do the titles still match" but "is this what the generator would write
  // today" - which covers the paragraphing and anything added later for free.
  const { execFileSync } = require('child_process');
  let fbOk = true, fbMsg = '';
  try {
    execFileSync(process.execPath, [path.join(__dirname, 'write-fallback.js'), '--check'],
                 { stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    fbOk = false;
    fbMsg = String(e.stdout || e.message).trim();
  }
  say('gallery-fallback is what write-fallback.js would write', fbOk, fbMsg);

  // every link is served its own head tags, from a generated copy of index.html
  let pagesOk = true, pagesMsg = '';
  try {
    execFileSync(process.execPath, [path.join(__dirname, 'write-pages.js'), '--check'], { stdio: 'pipe' });
  } catch (e) { pagesOk = false; pagesMsg = String(e.stdout || e.message).trim(); }
  say('every link has a current page', pagesOk, pagesMsg);

  // Its ids still go through the same comparison as everything else, so a
  // project missing from the list is reported beside a project missing from
  // the sitemap rather than only as "stale".
  const fb = (html.match(/<ul class="gallery-fallback">[\s\S]*?<\/ul>/) || [''])[0];
  sets.galleryFallback = [...new Set([...fb.matchAll(/href="\/work\/([\w-]+)"/g)].map(m => m[1]))];
  say('galleryFallback (' + sets.galleryFallback.length + ')',
      sig(sets.galleryFallback) === sig(sets.projectData), sig(sets.galleryFallback));

  // Every project with a write-up has it here. A body that exists in i18n.js
  // and not in the markup is the silent half of this: the list still looks
  // complete, and the one project whose process a reader most wants is the
  // one that went missing.
  // Split on </li> rather than matching one with a regex. The obvious
  // pattern - <li> ... /work/<id> ... </li> - runs PAST the item it found
  // into the next one, so a project whose write-up had been deleted borrowed
  // its neighbour's and the check read 6/6 on markup that was missing a
  // write-up. Caught by deleting one and watching this say ok.
  const lis = fb.split('</li>');
  const withBody = inData.filter(id => new RegExp("'proj\\." + id + "\\.body':").test(i18n));
  const inFb = withBody.filter(id => {
    const li = lis.find(s => s.includes('/work/' + id + '"'));
    return !!li && /class="gallery-fallback-body"/.test(li);
  });
  say('every write-up is in the markup (' + inFb.length + '/' + withBody.length + ')',
      inFb.length === withBody.length,
      withBody.filter(id => !inFb.includes(id)).join(' '));

  // And that nobody has to remember any of the above. .githooks/pre-commit
  // regenerates the block on every commit, which is the real fix - Jack, on
  // being told to run the tool by hand: "I wont remember that so make sure it
  // auto does it." But core.hooksPath is LOCAL git config: it is not in the
  // repository and does not survive a fresh clone, so the one failure mode is
  // a checkout where the hook silently is not running. This is the thing that
  // notices.
  {
    let hooksPath = '';
    try {
      hooksPath = execFileSync('git', ['config', 'core.hooksPath'], { cwd: R, stdio: ['ignore', 'pipe', 'ignore'] })
                    .toString().trim();
    } catch (e) { /* unset: git exits 1 */ }
    const installed = hooksPath === '.githooks' && fs.existsSync(path.join(R, '.githooks/pre-commit'));
    say('the pre-commit hook is installed', installed,
        installed ? '' : 'run:  git config core.hooksPath .githooks');
  }

  // AND THAT THE FIVE AGREE ON WHAT EACH PROJECT IS CALLED, not just on which
  // projects exist. The ids matched for months while the JSON-LD and llms.txt
  // called one project "Adaptive Coaching Interface" and the site called it
  // something else - so anything reading this site was handed two
  // names for its strongest project and no way to tell they were one thing.
  // Found by reading a crawler's summary of the site and noticing it would
  // not commit to a name, which is not a check anyone can run twice.
  // Compared case-insensitively on purpose: the card is set in caps because
  // the TYPE is uppercase, and that is a styling decision rather than a
  // different name. What must not differ is the words.
  {
    const ldBlock = (html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) || [, '{}'])[1];
    const ld = [];
    (function walk(n) {
      if (Array.isArray(n)) return n.forEach(walk);
      if (n && typeof n === 'object') {
        if (typeof n.url === 'string' && n.url.includes('/work/')) {
          ld.push({ id: n.url.split('/work/')[1].replace(/\/$/, ''), name: n.name || '', description: n.description || '' });
        }
        Object.values(n).forEach(walk);
      }
    })(JSON.parse(ldBlock));

    const title = (id) => {
      const at = js.indexOf("  '" + id + "': {");
      const m = /title: (["'])((?:[^"'\\]|\\.|(?!\1)["'])*)\1/.exec(js.slice(at, at + 6000));
      return m ? m[2] : '';
    };
    const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();

    const clash = ld.filter((e) => norm(e.name) !== norm(title(e.id)))
                    .map((e) => e.id + ': JSON-LD "' + e.name + '" vs site "' + title(e.id) + '"');
    say('the JSON-LD calls each project what the site calls it', clash.length === 0, clash.join(' | '));

    const llmsMiss = ld.filter((e) => !new RegExp('\\*\\*' + title(e.id).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\*\\*', 'i').test(llms))
                       .map((e) => e.id + ' (' + title(e.id) + ')');
    say('llms.txt calls each project what the site calls it', llmsMiss.length === 0, llmsMiss.join(' | '));

    // AND THAT EACH JSON-LD CARD CARRIES ITS OWN PROJECT'S WRITE-UP.
    // This is not covered by the staleness check above, and the difference is
    // the whole reason it exists: --check proves index.html matches what the
    // GENERATOR produces, not that the generator is right. When the generator
    // was first taught to write these, a lazy run in its entry regex started
    // at the FIRST CreativeWork and ran forward to whichever url it was asked
    // for - so the Oasis write-up landed on the coaching card, and
    // --check would have called that current, because it was exactly what the
    // generator wrote. This compares two independently written places in the
    // file instead, so a generator bug has somewhere to show up.
    const fbBlock = (html.match(/<ul class="gallery-fallback">[\s\S]*?<\/ul>/) || [''])[0];
    const liChunks = fbBlock.split('</li>');
    const unesc = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    const wrong = [];
    for (const e of ld) {
      const li = liChunks.find((s) => s.includes('/work/' + e.id + '"')) || '';
      const paras = [...li.matchAll(/class="gallery-fallback-body">([^<]*)</g)].map((m) => unesc(m[1]));
      if (!paras.length) continue;
      if ((e.description || '') !== paras.join('\n\n')) wrong.push(e.id);
    }
    say('each JSON-LD card carries its own write-up', wrong.length === 0, wrong.join(' '));
  }
}

console.log('\n— WebP invariant (every inline jpg has a webp sibling)');
{
  const miss = []; let n = 0;
  const walk = d => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.jpg') && !e.name.endsWith('-full.jpg')) {
        n++;
        if (!fs.existsSync(p.replace(/\.jpg$/, '.webp'))) miss.push(p.replace(R, ''));
      }
    }
  };
  for (const d of ['assets/projects', 'assets/about']) if (fs.existsSync(R + d)) walk(R + d);
  say(n + ' inline jpgs each have a webp', miss.length === 0, miss.join(' '));
}

console.log('\n— asset ?v= hashes match the files');
{
  /* The mesh has carried a ?v= for a long time and model-check.js asserts
     it; the case-study photographs joined after a re-crop reached Jack
     looking unchanged, because /assets/ is served with a week of
     stale-while-revalidate. tools/asset-rev.js writes them and the
     pre-commit hook runs it, so this is a belt-and-braces check rather
     than the mechanism - but a hook only runs where core.hooksPath is set,
     which is local config and does not survive a clone. */
  const { execFileSync } = require('child_process');
  let ok = true, detail = '';
  try {
    execFileSync(process.execPath, [R + 'tools/asset-rev.js', '--check'], { stdio: 'pipe' });
  } catch (e) {
    ok = false;
    detail = String(e.stdout || '').trim().split('\n').join(' | ');
  }
  const n = (js.match(/\?v=[0-9a-f]+/g) || []).length;
  say('every ?v= is its file\'s current hash (' + n + ')', ok, detail);
}
console.log('\n— every asset projectData points at exists');
{
  /* A RENAME DONE HALFWAY IS SILENT. Re-cropping a photograph at a path
     that is already live is a cache bug (see the note in CLAUDE.md), so the
     fix is a new filename - and a new filename in projectData with the old
     file still on disk, or the file moved and the reference missed, breaks
     an image that nothing else here would notice. <picture> only falls back
     when a browser cannot DECODE a type, never when a file 404s.
       Comments are stripped first: SECTION 03's header documents the entry
     shapes with '/assets/projects/x/01.jpg' as an example, and a checker
     that cannot tell code from prose would fail on the documentation. Line
     comments only where the // opens the line, so a '//' inside a string is
     left alone. */
  const code = js.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const refs = [...new Set([...code.matchAll(/'(\/assets\/[^']+)'/g)]
    .map(m => m[1].split('?')[0]))];
  const missing = refs.filter(p => !exists(p.slice(1)));
  say('every path resolves to a file (' + refs.length + ')',
    missing.length === 0, missing.join(' '));
  // and the webp sibling every <picture> assumes, for the same reason
  const noWebp = refs.filter(p => p.endsWith('.jpg') && !p.endsWith('-full.jpg'))
    .filter(p => !exists(p.slice(1).replace(/\.jpg$/, '.webp')));
  say('each one has its webp sibling', noWebp.length === 0, noWebp.join(' '));
}
console.log('\n— asset paths are root-relative (they resolve against /work/ on a deep link)');
{
  /* srcset is in this list because it was NOT, and that is exactly how the
     one live instance survived: <source srcset="assets/about/..."> inside the
     about portrait's <picture>. src and href were both checked, srcset was
     not, so this said "0 found" with a relative path sitting in the markup.
     It matters more on a <source> than anywhere else - a <picture> falls back
     when a browser cannot DECODE a type, not when a file 404s, so a source
     that resolves against /work/ is a broken image rather than a quiet
     downgrade to the jpg. */
  const rel = (js.match(/["']assets\//g) || []).length
            + (html.match(/(src|href|srcset)="assets\//g) || []).length;
  say('no relative assets/ paths', rel === 0, rel + ' found');
}

console.log('\n— hover and focus pairs');
{
  /* CLAUDE.md: "a walk of the resting DOM misses them, and this is now the
     source of every contrast bug this project has shipped". --warn-ink on
     --highlight sat at 3.55:1 unnoticed; --paper on the card hover's coral
     fill went unseen for months. The live audit cannot visit :hover, so the
     pairs are resolved from the stylesheet instead: every rule that sets
     BOTH a colour and a ground, measured in both themes.
     Comments are already stripped from `css`, which matters here - a
     comment that happens to mention :hover otherwise drags the rule after
     it into the list. */
  const tok = (block) => {
    const a = css.indexOf(block);
    const body = css.slice(a, css.indexOf('\n}', a));
    const out = {};
    for (const m of body.matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{3,8})/g)) out[m[1]] = m[2];
    return out;
  };
  const LIGHT = tok(':root {');
  const DARK = Object.assign({}, LIGHT, tok(':root[data-theme="dark"]'));
  const rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

  const pairs = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim().replace(/\s+/g, ' ');
    if (!/:hover|:focus/.test(sel)) continue;
    const fg = /(?:^|[;\s])color:\s*var\((--[\w-]+)\)/.exec(m[2]);
    const bg = /background(?:-color)?:\s*var\((--[\w-]+)\)/.exec(m[2]);
    if (fg && bg) pairs.push({ sel, fg: fg[1], bg: bg[1] });
  }
  const low = [];
  let unresolved = 0;
  for (const p of pairs) {
    for (const [name, T] of [['light', LIGHT], ['dark', DARK]]) {
      const f = T[p.fg], b = T[p.bg];
      if (!f || !b) { unresolved++; continue; }   // rgba() tokens, measured in the live walk instead
      const r = ratio(rgb(f), rgb(b));
      if (r < 4.5) low.push(p.sel.slice(0, 40) + ' ' + name + ' ' + r.toFixed(2) + ':1 (' + p.fg + ' on ' + p.bg + ')');
    }
  }
  say(pairs.length + ' token pairs across hover/focus rules', low.length === 0, low.join(' | '));
  if (unresolved) console.log('       ' + unresolved + ' pair(s) use a non-hex token and are left to the live walk');
}

console.log('\n— styles.css braces balance');
{
  /* A stray "}" at the top level is silently ignored by every browser, so
     nothing looks broken - and that is exactly the problem. One sat after
     @keyframes tl-ripple-fade for at least five commits and its only effect
     was to make a naive brace count come out even, which hid a genuinely
     unclosed .hero-grid for a whole render cycle: the rule swallowed
     .badge-available and the page fell apart below the hero.
     Counted with a real tokenizer rather than a regex, because braces inside
     comments and quoted strings are not braces. */
  let depth = 0, line = 1, i = 0, mode = 'css', quote = '';
  const stray = [];
  while (i < cssRaw.length) {
    const ch = cssRaw[i], two = cssRaw.substr(i, 2);
    if (ch === '\n') line++;
    if (mode === 'css') {
      if (two === '/*') { mode = 'comment'; i += 2; continue; }
      if (ch === '"' || ch === "'") { mode = 'str'; quote = ch; i++; continue; }
      if (ch === '{') depth++;
      else if (ch === '}') { depth--; if (depth < 0) { stray.push('line ' + line); depth = 0; } }
    } else if (mode === 'comment') {
      if (two === '*/') { mode = 'css'; i += 2; continue; }
    } else {
      if (ch === '\\') { i += 2; continue; }
      if (ch === quote) mode = 'css';
    }
    i++;
  }
  const bad = [];
  if (depth !== 0) bad.push(depth + ' rule(s) left open');
  if (stray.length) bad.push('unmatched } at ' + stray.join(', '));
  if (mode !== 'css') bad.push('file ends inside a ' + mode);
  say('every rule opens and closes', bad.length === 0, bad.join(' | '));
}

console.log('\n— script.js section order');
{
  const nums = [...js.matchAll(/SECTION (\d+) ·/g)].map(m => +m[1]);
  const sorted = nums.every((n, i) => i === 0 || n >= nums[i - 1]);
  say('banners run in order, boot block last', sorted && nums[nums.length - 1] === Math.max(...nums),
    nums.join(','));
}

console.log(problems ? '\n' + problems + ' PROBLEM(S)\n' : '\nstatic audit clean\n');
process.exit(problems ? 1 : 0);
