// Builds mockup.tsx into boards.html, one self-contained page (like design/driftwood-backs/build.mjs).
import { readFile, writeFile, rm } from 'node:fs/promises';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const dir = new URL('.', import.meta.url).pathname;
const STYLE = `
:root { --bg: #EFEEEB; --surface: #FBFAF9; --ink: #333537; --sub: #606366; --accent: #3B7A74; --line: #E0DDD8;
  --display: Fredoka, Nunito, system-ui, sans-serif; --body: Nunito, system-ui, sans-serif; color-scheme: light }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg: #31302F; --surface: #3B3A39; --ink: #F0EEEA; --sub: #C5C1BB; --accent: #A0D6CE; --line: #4B4947; color-scheme: dark } }
:root[data-theme="dark"] { --bg: #31302F; --surface: #3B3A39; --ink: #F0EEEA; --sub: #C5C1BB; --accent: #A0D6CE; --line: #4B4947; color-scheme: dark }
* { box-sizing: border-box }
body { margin: 0; background: var(--bg); color: var(--ink); font-family: var(--body) }
.app { padding: 16px 16px 40px }
main { max-width: 760px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px }
h1 { font-family: var(--display); font-weight: 600; font-size: 28px; margin: 4px 0 0 }
h2 { font-family: var(--display); font-weight: 600; font-size: 21px; margin: 18px 0 0 }
.intro, .note { margin: 0; color: var(--sub); font-size: 15px; line-height: 1.45 }
.note b { color: var(--ink) }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(272px, 1fr)); gap: 14px; padding: 12px; border-radius: 18px; background: var(--surface); border: 2px solid var(--line) }
figure { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; padding: 10px 6px 8px; border-radius: 14px }
figure svg { filter: drop-shadow(0 1px 2px rgba(0,0,0,.18)) }
.intro b { color: var(--ink) }
figcaption { font-size: 13px; color: var(--sub); line-height: 1.3 }
figcaption b { color: var(--ink) }
@media (max-width: 400px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)) } figure > svg:first-child { width: 100%; height: auto } }
`;
const out = `${dir}.build`;
await build({
  configFile: false, logLevel: 'warn', plugins: [react()],
  define: { 'process.env.NODE_ENV': '"production"' },
  build: { outDir: out, emptyOutDir: true, cssCodeSplit: false, lib: { entry: `${dir}mockup.tsx`, formats: ['iife'], name: 'mockup', fileName: () => 'mockup.js' } },
});
const js = await readFile(`${out}/mockup.js`, 'utf8');
let css = '';
try { css = await readFile(`${out}/style.css`, 'utf8'); } catch { /* none */ }
await rm(out, { recursive: true });
await writeFile(`${dir}boards.html`, `<title>Go Boards</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600&family=Nunito:wght@400;700&display=swap">
<style>${STYLE}${css}
</style>
<div id="root"></div><script>${js.replace(/<\/script/g, '<\\/script')}</script>
`);
console.log('wrote boards.html', Math.round(js.length / 1024), 'KB');
