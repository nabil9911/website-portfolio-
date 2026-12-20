// Swallows over the roof of the garden drawing. They rest where the artist drew
// them; now and then the flock takes off to the right, flapping, and later
// glides back in from the left to the same spots.
const svg = document.querySelector<SVGSVGElement>('.birds');
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const NS = 'http://www.w3.org/2000/svg';

type Bird = { g: SVGGElement; wings: SVGPathElement; shine: SVGPathElement; hx: number; hy: number; s: number; rot: number; delay: number; phase: number };

// Home positions in drawing pixels (1672 × 941): shoulder point, scale, tilt.
const homes = [
  { hx: 1046, hy: 295.5, s: 1, rot: 0, delay: 0 },
  { hx: 1089, hy: 314.5, s: 0.74, rot: 3, delay: 0.42 },
  { hx: 1060, hy: 330.5, s: 0.66, rot: -2, delay: 0.7 },
];

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const ease = (t: number) => t * t * (3 - 2 * t);

// Seen from above: a beating wing foreshortens, so "spread" runs 0..1.
// Returns the wing shapes and the pale pencil streak along each wing.
function wingPaths(spread: number) {
  const f = Math.max(0.12, spread);
  const tipX = -11.5 + 3.5 * (1 - f);
  let fill = '', shine = '';
  for (const k of [-1, 1]) {
    const ty = k * 13 * f;
    fill += `M1.2 ${k * 0.5}Q-1 ${ty * 0.96} ${tipX} ${ty}Q-4.2 ${ty * 0.5} -4.4 ${k * 1}Z`;
    shine += `M-1.6 ${k * 1.4}Q-3.2 ${ty * 0.62} ${tipX + 3} ${ty * 0.9}`;
  }
  return [fill, shine];
}

function bezier(p: number[][], t: number) {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0], a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1]];
}

function place(b: Bird, x: number, y: number, angle: number, spread: number) {
  b.g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(2)}) scale(${b.s})`);
  const [fill, shine] = wingPaths(spread);
  b.wings.setAttribute('d', fill);
  b.shine.setAttribute('d', shine);
}

if (svg) {
  const birds: Bird[] = homes.map((h) => {
    const g = document.createElementNS(NS, 'g');
    const path = (d: string, cls = '') => {
      const p = document.createElementNS(NS, 'path');
      if (d) p.setAttribute('d', d);
      if (cls) p.setAttribute('class', cls);
      return p;
    };
    const wings = path(''), shine = path('', 'shine');
    g.append(
      path('M-9-.5-20.5-3.8M-9 .5-20.5 3.8', 'tail'),
      wings,
      shine,
      path('M6.2 0Q3.4-1.8-.5-1.7L-10-.5V.5L-.5 1.7Q3.4 1.8 6.2 0Z'),
      path('M4.5.5Q0 1-7 .3', 'belly'),
    );
    svg.append(g);
    const b = { g, wings, shine, ...h, phase: Math.random() * 6 };
    place(b, b.hx, b.hy, b.rot, 1);
    return b;
  });

  // Fly one leg for the whole flock: each bird follows its own curve, flapping,
  // and settles into the resting glide when `settle` is set.
  function fly(paths: number[][][], duration: number, shape: (t: number) => number, settle: boolean) {
    return new Promise<void>((done) => {
      let clock = 0, last = performance.now();
      const step = (now: number) => {
        const dt = Math.min(now - last, 250) / 1000;
        clock += dt;
        last = now;
        let finished = true;
        birds.forEach((b, i) => {
          const raw = Math.min(Math.max((clock - b.delay) / duration, 0), 1);
          if (raw < 1) finished = false;
          const t = shape(raw);
          const [x, y] = bezier(paths[i], t);
          const [nx, ny] = bezier(paths[i], Math.min(t + 0.01, 1));
          let angle = (Math.atan2(ny - y, nx - x) * 180) / Math.PI;
          // Bursts of wingbeats with short glides between them.
          b.phase += dt * 30;
          const burst = Math.sin(clock * 2.3 + i * 1.7) > -0.45;
          let spread = burst ? 0.5 + 0.5 * Math.cos(b.phase) : 1;
          if (settle) {
            const calm = ease(Math.min(Math.max((raw - 0.78) / 0.22, 0), 1));
            spread = spread + (1 - spread) * calm;
            angle = angle + (b.rot - angle) * calm;
          }
          place(b, x, y, angle, raw === 1 && settle ? 1 : spread);
        });
        if (finished) done();
        else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  const idle = () => document.hidden || root.classList.contains('inside') || reduce.matches;
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  async function cycle() {
    await wait(rand(7000, 12000));
    for (;;) {
      while (idle()) await wait(4000);
      // Take off to the right and climb out of the picture.
      await fly(
        birds.map((b, i) => [[b.hx, b.hy], [b.hx + 160, b.hy + 6], [b.hx + 430, b.hy - 90], [1790 + i * 40, b.hy - 230]]),
        4.2,
        (t) => t * t * (1.6 - 0.6 * t),
        false,
      );
      await wait(rand(8000, 15000));
      while (idle()) await wait(4000);
      // Come back across the sky from the left and glide into place.
      await fly(
        birds.map((b, i) => [[-140 - i * 50, b.hy + 120], [380, b.hy + 150], [b.hx - 420, b.hy - 40], [b.hx, b.hy]]),
        8.5,
        (t) => 1 - (1 - t) * (1 - t),
        true,
      );
      await wait(rand(25000, 45000));
    }
  }
  cycle();
}
