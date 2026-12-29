#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   One HTML file per link, so each sends its own preview.

   LinkedIn and iMessage read the served HTML and run no JavaScript, and every
   /about and /work/ link used to be served index.html, so all of them showed
   the home page's title and image. This writes pages/<name>.html: index.html
   with only the head tags changed, and points the rewrites in vercel.json and
   serve.json at them. NOT A BUILD STEP: it runs on this machine, from the
   pre-commit hook, and what it writes is committed like any other file.

     node tools/write-pages.js          # write
     node tools/write-pages.js --check  # exit 1 if anything is stale
   --------------------------------------------------------------------------- */
const fs = require('fs');
const path = require('path');

const R = path.join(__dirname, '..');
const SITE = 'https://jackmurraydesign.com';
const read = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const js = read('script.js');
const i18n = read('i18n.js');
const index = read('index.html');

const share = JSON.parse((js.match(/^const SHARE = (\{[\s\S]*?\n\});/m) || [])[1]);
const ids = [...js.matchAll(/^ {2}'([\w-]+)':\s*\{\s*$/gm)].map((m) => m[1]);
if (!ids.length) throw new Error('no projects found in projectData');

// the first occurrence of a key in i18n.js is the English one
function english(key) {
  const m = new RegExp("'" + key.replace(/\./g, '\\.') + "':\\s*(\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*')").exec(i18n);
  if (!m) throw new Error('no English string for ' + key);
  return m[1].slice(1, -1).replace(/\\(.)/g, '$1');
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const homeDesc = (index.match(/<meta name="description" content="([^"]*)"/) || [])[1];

function page(key) {
  if (!share[key]) throw new Error('script.js SHARE has no entry for ' + key);
  if (!fs.existsSync(path.join(R, 'assets/meta/og-' + key + '.jpg'))) throw new Error('missing assets/meta/og-' + key + '.jpg');
  const [title, alt] = share[key].map(esc);
  const desc = key === 'about' ? homeDesc : esc(english('proj.' + key + '.desc'));
  const url = SITE + (key === 'about' ? '/about' : '/work/' + key);
  const image = SITE + '/assets/meta/og-' + key + '.jpg';
  let out = index;
  const set = (re, value) => {
    if (!re.test(out)) throw new Error('index.html lost a head tag: ' + re);
    out = out.replace(re, (m, a, b) => a + value + b);
  };
  set(/(<title>)[^<]*(<\/title>)/, title);
  set(/(<link rel="canonical" href=")[^"]*(")/, url);
  set(/(<meta property="og:url" content=")[^"]*(")/, url);
  for (const n of ['name="description"', 'property="og:description"', 'name="twitter:description"']) set(new RegExp('(<meta ' + n + ' content=")[^"]*(")'), desc);
  for (const n of ['property="og:title"', 'name="twitter:title"']) set(new RegExp('(<meta ' + n + ' content=")[^"]*(")'), title);
  for (const n of ['property="og:image"', 'name="twitter:image"']) set(new RegExp('(<meta ' + n + ' content=")[^"]*(")'), image);
  for (const n of ['property="og:image:alt"', 'name="twitter:image:alt"']) set(new RegExp('(<meta ' + n + ' content=")[^"]*(")'), alt);
  return out;
}

const keys = ['about', ...ids];
const want = {};
for (const key of keys) want['pages/' + key + '.html'] = page(key);

const rewrites = [
  { source: '/about', destination: '/pages/about.html' },
  ...ids.map((id) => ({ source: '/work/' + id, destination: '/pages/' + id + '.html' })),
  // a mistyped or renamed project still lands on the home page
  { source: '/work/:slug', destination: '/index.html' },
];
for (const file of ['vercel.json', 'serve.json']) {
  const conf = JSON.parse(read(file));
  if (JSON.stringify(conf.rewrites) !== JSON.stringify(rewrites)) {
    conf.rewrites = rewrites;
    want[file] = JSON.stringify(conf, null, 2) + '\n';
  }
}

const dir = path.join(R, 'pages');
const extra = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => !keys.includes(f.replace(/\.html$/, ''))) : [];
const stale = Object.keys(want).filter((f) => !fs.existsSync(path.join(R, f)) || read(f) !== want[f]);

if (process.argv.includes('--check')) {
  if (stale.length || extra.length) {
    console.log('STALE  ' + [...stale, ...extra].join(', ') + ' - run: node tools/write-pages.js');
    process.exit(1);
  }
  console.log('ok     link pages are current (' + keys.length + ')');
} else {
  fs.mkdirSync(dir, { recursive: true });
  for (const f of stale) fs.writeFileSync(path.join(R, f), want[f]);
  for (const f of extra) fs.unlinkSync(path.join(dir, f));
  console.log('link pages: wrote ' + stale.length + ', removed ' + extra.length);
}
