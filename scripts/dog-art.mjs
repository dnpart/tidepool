// Turns the owner's pug and terrier (drawn in Boxy SVG, uploaded Dec 2 as design/art-export/Terrier.svg, every part
// titled) into src/art/dogArt.ts. Run with `npm run art:dog` (needs Playwright's Chromium).
//
// Boxy writes some transforms as CSS (transform-origin, transform-box), so the page works each shape's full transform
// out in Chromium; shapes keep their numbers as drawn. Both dogs share one scale, so they keep their sizes as drawn,
// centered on x 32 and standing on y 60 like every other character (viewBox 0 -8 64 68).
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
// Read the committed copy so later uploads of the file can't break the import
const SOURCE = 'a23710c:design/art-export/Terrier.svg';
const OUT = new URL('../src/art/dogArt.ts', import.meta.url);
/** The terrier, ears to feet, stands this tall. */
const TERRIER_HEIGHT = 60;

/** Runs in the page: each shape of each dog with its titles, full transform, geometry and resolved paint. */
function read() {
  const svg = document.querySelector('svg');
  const titleOf = (el) => [...el.children].find((c) => c.tagName === 'title')?.textContent?.trim().toLowerCase() ?? null;
  const root = svg.getCTM().inverse();
  const paint = (v) => {
    const c = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/.exec(v);
    return c ? `#${[c[1], c[2], c[3]].map((n) => Math.round(+n).toString(16).padStart(2, '0')).join('').toUpperCase()}` : v;
  };
  const dogs = {};
  for (const group of [...svg.children].filter((el) => el.tagName === 'g')) {
    const dog = titleOf(group);
    const shapes = [...group.querySelectorAll('path, rect, ellipse')].map((el) => {
      // Titles from the shape up to (not including) the dog, innermost first
      const titles = [];
      for (let p = el; p && p !== group; p = p.parentElement) {
        const t = titleOf(p);
        if (t) titles.push(t);
      }
      const m = root.multiply(el.getCTM());
      const cs = getComputedStyle(el);
      const attr = (n) => +el.getAttribute(n);
      const geometry = el.tagName === 'path' ? { d: el.getAttribute('d') }
        : el.tagName === 'rect' ? { x: attr('x'), y: attr('y'), width: attr('width'), height: attr('height'), rx: attr('rx') || 0, ry: attr('ry') || attr('rx') || 0 }
          : { cx: attr('cx'), cy: attr('cy'), rx: attr('rx'), ry: attr('ry') };
      const b = el.getBBox();
      const corners = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]]
        .map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
      // A stroke widens the box by half its width
      const sw = cs.fill === 'none' ? parseFloat(cs.strokeWidth) / 2 : 0;
      const xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1]);
      return {
        titles, tag: el.tagName, geometry, m: [m.a, m.b, m.c, m.d, m.e, m.f],
        box: [Math.min(...xs) - sw, Math.min(...ys) - sw, Math.max(...xs) + sw, Math.max(...ys) + sw],
        fill: paint(cs.fill), stroke: paint(cs.stroke), strokeWidth: parseFloat(cs.strokeWidth), linecap: cs.strokeLinecap,
      };
    });
    dogs[dog] = shapes;
  }
  return dogs;
}

const svgText = execFileSync('git', ['show', SOURCE], { encoding: 'utf8' });
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(svgText);
const dogs = await page.evaluate(read);
await browser.close();

const boundsOf = (shapes) => [
  Math.min(...shapes.map((s) => s.box[0])), Math.min(...shapes.map((s) => s.box[1])),
  Math.max(...shapes.map((s) => s.box[2])), Math.max(...shapes.map((s) => s.box[3])),
];
const tb = boundsOf(dogs.terrier);
const scale = TERRIER_HEIGHT / (tb[3] - tb[1]);
const r = (v, n = 4) => Math.round(v * 10 ** n) / 10 ** n;

/** Role names: the shape's own title, else its group's (each arm's two shapes, the pug's eye and its shine). */
function roleOf(s) {
  const role = s.titles[0];
  if (role === 'eye' && s.fill === '#FFFFFF') return 'shine';
  return role === 'ears' ? 'ear' : role;
}

const out = {};
const anchors = {};
for (const [dog, shapes] of Object.entries(dogs)) {
  const b = boundsOf(shapes);
  // Centered on the body's middle (not the tail), standing on y 60
  const body = shapes.find((s) => roleOf(s) === 'body');
  const cx = (body.box[0] + body.box[2]) / 2;
  const lay = ([a, bb, c, d, e, f]) => [a * scale, bb * scale, c * scale, d * scale, (e - cx) * scale + 32, (f - b[3]) * scale + 60].map((v) => r(v));
  const at = (x, y) => [r((x - cx) * scale + 32, 2), r((y - b[3]) * scale + 60, 2)];
  const boxIn = (bx) => [...at(bx[0], bx[1]), ...at(bx[2], bx[3])];
  let arm = 0, eye = 0;
  out[dog] = shapes.map((s) => {
    const role = roleOf(s);
    // Arms come in pairs of shapes: number them by group
    const extra = role === 'arm' ? { which: arm++ < 2 ? 0 : 1 } : {};
    if (role === 'eye') extra.which = eye++;
    if (role === 'shine') extra.which = eye - 1;
    return {
      role, ...extra, tag: s.tag, ...s.geometry, m: lay(s.m), box: boxIn(s.box),
      ...(s.fill === 'none' ? { stroke: s.stroke, strokeWidth: s.strokeWidth, linecap: s.linecap } : { fill: s.fill }),
    };
  });
  const head = shapes.filter((s) => roleOf(s) === 'head');
  anchors[dog] = { head: boxIn(boundsOf(head)), body: boxIn(body.box), all: boxIn(b) };
}

const file = `// Made by scripts/dog-art.mjs from the owner's pug and terrier in design/art-export/Terrier.svg (commit a23710c).
// Don't edit by hand. Each shape as drawn, with one transform into the viewBox 0 -8 64 68: both dogs at one scale,
// centered on x 32 by their bodies and standing on y 60.

export type DogKind = 'terrier' | 'pug';
export interface DogShape {
  role: string;
  /** Arms and eyes: 0 is the one drawn first. */
  which?: number;
  tag: 'path' | 'rect' | 'ellipse';
  m: [number, number, number, number, number, number];
  d?: string;
  x?: number; y?: number; width?: number; height?: number;
  cx?: number; cy?: number; rx?: number; ry?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  linecap?: string;
  /** Left, top, right, bottom in the viewBox. */
  box: [number, number, number, number];
}

/** In drawing order. */
export const DOG_SHAPES: Record<DogKind, DogShape[]> = {
${Object.entries(out).map(([dog, shapes]) => `  ${dog}: [\n${shapes.map((s) => `    ${JSON.stringify(s)},`).join('\n')}\n  ],`).join('\n')}
};

/** Boxes (left, top, right, bottom) of each dog's head, body and whole drawing. */
export const DOG_ANCHORS: Record<DogKind, { head: number[]; body: number[]; all: number[] }> = ${JSON.stringify(anchors)};
`;
await writeFile(OUT, file);
console.log(`scale ${r(scale)}`, Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.map((s) => s.role + (s.which ?? '')).join(' ')])), anchors);
