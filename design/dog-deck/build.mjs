// Builds the two pages with Vite, each one self-contained: mockup.tsx into dogs.html (the owner's mockup) and share.tsx
// into share.html (the Driftwood palette page the owner shares with the person choosing it).
import { readFile, writeFile, rm } from 'node:fs/promises';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const dir = new URL('.', import.meta.url).pathname;

const STYLE = `
:root { --bg: #EDF0EE; --surface: #FAFBFA; --ink: #2E3A3C; --sub: #5A6668; --accent: #2E7980; --on-accent: #FFFFFF; --soft: #D5EAE8; --line: #DAE1DF;
  --display: Fredoka, Nunito, system-ui, sans-serif; --body: Nunito, system-ui, sans-serif; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg: #2C3436; --surface: #364144; --ink: #EEF4F3; --sub: #BCC9C9;
  --accent: #8ACFD0; --on-accent: #1E2729; --soft: #33494B; --line: #475452; color-scheme: dark } }
:root[data-theme="dark"] { --bg: #2C3436; --surface: #364144; --ink: #EEF4F3; --sub: #BCC9C9; --accent: #8ACFD0; --on-accent: #1E2729; --soft: #33494B; --line: #475452; color-scheme: dark }
* { box-sizing: border-box }
body { margin: 0; background: var(--bg); color: var(--ink); font-family: var(--body) }
.app { position: relative; background: var(--bg); color: var(--ink); min-height: 100vh; padding-block: 16px 40px; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); transition: background 250ms }
main { position: relative; z-index: 1; max-width: 620px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px }
h1 { font-family: var(--display); font-weight: 600; font-size: 28px; line-height: 1.15; margin: 4px 0 0; text-wrap: balance }
h2 { font-family: var(--display); font-weight: 600; font-size: 21px; margin: 18px 0 0 }
h3 { font-size: 16px; margin: 6px 0 0 }
.intro, .note { margin: 0; color: var(--sub); font-size: 15px; line-height: 1.45 }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; position: sticky; top: env(safe-area-inset-top, 0px); z-index: 5; background: var(--bg); padding: 6px 0 }
.label { font-size: 13px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: var(--sub) }
.chips { display: flex; flex-wrap: wrap; gap: 6px }
.chip { min-height: 40px; padding: 0 14px; border-radius: 999px; border: 2px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-weight: 700; font-size: 14px; cursor: pointer }
.chip[aria-checked="true"] { background: var(--accent); border-color: var(--accent); color: var(--on-accent) }
.chip:focus-visible, .btn:focus-visible, .choice:focus-visible, textarea:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px }
.panel { padding: 12px; border-radius: 18px; background: var(--surface); border: 2px solid var(--line); display: flex; flex-direction: column; gap: 8px }
/* the dogs stand on the palette's own surface, so it shows how they look on it */
.panel.stage { background: var(--surface) }
.panel.board { align-items: center }
.panel.board svg { max-width: 100%; height: auto }
.friendRow b { font-size: 14px }
.poses { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 2px; margin: 4px 0 10px }
.poses.five { grid-template-columns: repeat(5, minmax(0, 1fr)); margin: 0 }
figure { margin: 0; text-align: center; min-width: 0 }
figcaption { font-size: 11px; font-weight: 700; color: var(--sub) }
.cards { display: flex; flex-direction: column; gap: 8px }
.cardRow, .table { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px }
.cardRow svg, .table svg { width: 100%; height: auto }
.table { padding: 10px; border-radius: 18px; background: var(--soft) }
.homes { display: grid; grid-template-columns: 1fr 1fr; gap: 10px }
.phone { position: relative; overflow: hidden; border-radius: 22px; background: var(--bg); color: var(--ink); border: 2px solid var(--line); min-height: 330px }
.phoneIn { position: relative; padding: 12px; display: flex; flex-direction: column; gap: 8px }
.greet { display: flex; align-items: center; gap: 6px; background: var(--surface); border-radius: 16px; padding: 6px 8px; border: 1.5px solid var(--line) }
.greet b, .gameRow b { display: block; font-family: var(--display); font-weight: 600; font-size: 16px }
.greet span, .gameRow small { display: block; color: var(--sub); font-size: 12px; line-height: 1.3 }
.gameRow { display: flex; gap: 8px; align-items: center; background: var(--surface); border-radius: 14px; padding: 6px 8px; border: 1.5px solid var(--line) }
.icon { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 12px; background: var(--soft); flex: none }
.btn { min-height: 44px; padding: 0 18px; border: 0; border-radius: 999px; background: var(--accent); color: var(--on-accent); font: inherit; font-weight: 700; font-size: 15px; cursor: pointer }
.btn:disabled { opacity: .5; cursor: default }
.sky { position: absolute; inset: 0; pointer-events: none }
.swatches { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; margin-bottom: 6px }
.swatches span { display: flex; flex-direction: column; gap: 2px; font-size: 10px; color: var(--sub); text-align: center }
.swatches i { display: block; height: 30px; border-radius: 8px; border: 1px solid rgba(0,0,0,.12) }
.print { opacity: 0; animation-name: print; animation-fill-mode: both; animation-timing-function: linear; transform-box: fill-box; transform-origin: center }
@keyframes print { 0% { opacity: 0; transform: scale(.6) } 4% { opacity: 1; transform: scale(1) } 70% { opacity: 1 } 100% { opacity: 0; transform: scale(1) } }
.splash { opacity: 0; animation: splash 700ms ease-out both; transform-box: fill-box; transform-origin: center }
@keyframes splash { 0% { opacity: 0; transform: scale(.5) } 20% { opacity: 1 } 100% { opacity: 0; transform: scale(1.25) } }
.bubble { opacity: 0; animation: bubble 1600ms ease-out both }
@keyframes bubble { 0% { opacity: 0; transform: translateY(0) } 20% { opacity: 1 } 100% { opacity: 0; transform: translateY(-18px) } }
.pageTrails { position: fixed; inset: 0; pointer-events: none; z-index: 0 }
.trails { position: absolute; inset: 0; width: 100%; height: 100% }
.skyPrint { opacity: 0; animation: skyPrint 5200ms linear both }
@keyframes skyPrint { 0% { opacity: 0 } 4% { opacity: 1 } 55% { opacity: 1 } 100% { opacity: 0 } }
.playRow { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px; border-radius: 14px; background: var(--soft) }
.pick h2 { margin: 0 }
.choices { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px }
.choice { display: flex; flex-direction: column; gap: 6px; align-items: stretch; padding: 8px; border-radius: 14px; border: 2px solid var(--line); background: var(--bg); color: var(--ink); font: inherit; cursor: pointer; text-align: center }
.choice[aria-checked="true"] { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent) }
.strip { display: flex; height: 22px; border-radius: 6px; overflow: hidden; border: 1px solid rgba(0,0,0,.12) }
.strip i { flex: 1 }
textarea { width: 100%; font: inherit; font-size: 15px; color: var(--ink); background: var(--bg); border: 2px solid var(--line); border-radius: 12px; padding: 8px 10px; resize: vertical }
.saveRow { display: flex; flex-wrap: wrap; align-items: center; gap: 10px }
.sendText { display: block; margin-top: 6px; padding: 8px 10px; border-radius: 10px; background: var(--soft); color: var(--ink); font-weight: 700; user-select: all }
.picks ul { margin: 6px 0 0; padding-left: 18px; display: flex; flex-direction: column; gap: 4px }
.picks .sub { color: var(--sub) }
@media (max-width: 520px) { .homes { grid-template-columns: 1fr } .poses { grid-template-columns: repeat(4, minmax(0, 1fr)) } .poses.five { grid-template-columns: repeat(3, minmax(0, 1fr)) } .cardRow, .table { gap: 4px } }
@media (prefers-reduced-motion: reduce) { .glide { transition: none !important } }
`;

async function page(entry, file, title) {
  const out = `${dir}.build-${entry}`;
  await build({
    configFile: false,
    logLevel: 'warn',
    plugins: [react()],
    define: { 'process.env.NODE_ENV': '"production"' },
    build: { outDir: out, emptyOutDir: true, cssCodeSplit: false, lib: { entry: `${dir}${entry}.tsx`, formats: ['iife'], name: entry, fileName: () => `${entry}.js` } },
  });
  const js = await readFile(`${out}/${entry}.js`, 'utf8');
  let css = '';
  try { css = await readFile(`${out}/style.css`, 'utf8'); } catch { /* no module css */ }
  await rm(out, { recursive: true });
  await writeFile(`${dir}${file}`, `<title>${title}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600&family=Nunito:wght@400;700&display=swap">
<style>${STYLE}${css}
</style>
<div id="root"></div><script>${js.replace(/<\/script/g, '<\\/script')}</script>
`);
  console.log(`wrote ${file}`, Math.round(js.length / 1024), 'KB');
}

await page('mockup', 'dogs.html', 'Pug + Terrier');
await page('share', 'share.html', 'Driftwood Palette');

// The same page on the Tidepool site (public/driftwood.html, served at /tidepool/driftwood.html), for someone without
// Claude: a full document of its own, with no saving (picks are told to the owner instead)
const shared = await readFile(`${dir}share.html`, 'utf8');
await writeFile(new URL('../../public/driftwood.html', import.meta.url), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
${shared.slice(0, shared.indexOf('<div id="root">'))}</head>
<body>
${shared.slice(shared.indexOf('<div id="root">'))}</body>
</html>
`);
console.log('wrote public/driftwood.html');
