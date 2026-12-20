// Contact post box: open the little door, then take the letter inside.
const box = document.querySelector<HTMLDialogElement>('dialog.postbox')!;
const stage = box.querySelector<HTMLElement>('.stage')!;
const leaf = box.querySelector<HTMLElement>('.leaf')!;
const front = box.querySelector<HTMLElement>('.door-shut')!;
const doorPin = box.querySelector<HTMLButtonElement>('.door-pin')!;
const letterPin = box.querySelector<HTMLButtonElement>('.letter-pin')!;
const shut = box.querySelector<HTMLButtonElement>('.shut')!;
const hint = box.querySelector<HTMLElement>('.postbox-hint')!;
const scene = box.querySelector<HTMLElement>('.scene')!;
const letterClose = box.querySelector<HTMLButtonElement>('.letter-close')!;
const copy = box.querySelector<HTMLButtonElement>('.letter-copy')!;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

const hints = {
  closed: 'Knock on the little door to open it.',
  open: 'There’s a letter inside. Take it.',
};
let moving = false;
let timers: number[] = [];
const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, reduce.matches ? 0 : ms));
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

async function swing(open: boolean) {
  if (moving || stage.dataset.state !== (open ? 'closed' : 'open')) return;
  moving = true;
  stage.dataset.state = 'swing';
  const turn = ['rotateY(0deg)', 'rotateY(-180deg)'];
  const shade = ['brightness(1)', 'brightness(.72)', 'brightness(.72)'];
  const timing: KeyframeAnimationOptions = { duration: reduce.matches ? 0 : 1150, easing: 'cubic-bezier(.55,0,.2,1)', fill: 'forwards' };
  if (!open) { turn.reverse(); shade.reverse(); }
  front.animate(shade.map((filter, i) => ({ filter, offset: i / 2 })), timing);
  await leaf.animate(turn.map((transform) => ({ transform })), timing).finished;
  leaf.getAnimations().concat(front.getAnimations()).forEach((a) => a.cancel());
  stage.dataset.state = open ? 'open' : 'closed';
  hint.textContent = open ? hints.open : hints.closed;
  moving = false;
  (open ? letterPin : doorPin).focus({ preventScroll: true });
}

function openLetter() {
  clearTimers();
  // The envelope flies up from where it lies in the box.
  const from = letterPin.getBoundingClientRect(), to = scene.getBoundingClientRect();
  scene.style.setProperty('--fx', `${from.left + from.width / 2 - (to.left + to.width / 2)}px`);
  scene.style.setProperty('--fy', `${from.top + from.height / 2 - (to.top + to.height / 2)}px`);
  box.dataset.letter = 'rise';
  later(700, () => (box.dataset.letter = 'flap'));
  later(1200, () => {
    box.dataset.letter = 'out';
    letterClose.focus({ preventScroll: true });
  });
}

function closeLetter() {
  if (box.dataset.letter === '') return;
  clearTimers();
  box.dataset.letter = 'flap';
  later(450, () => (box.dataset.letter = 'rise'));
  later(800, () => {
    box.dataset.letter = '';
    letterPin.focus({ preventScroll: true });
  });
}

function show() {
  document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((d) => d !== box && d.close());
  clearTimers();
  moving = false;
  box.dataset.letter = '';
  stage.dataset.state = 'closed';
  hint.textContent = hints.closed;
  if (!box.open) box.showModal();
  doorPin.focus({ preventScroll: true });
}

document.querySelectorAll('[data-postbox]').forEach((b) => b.addEventListener('click', show));
doorPin.addEventListener('click', () => swing(true));
shut.addEventListener('click', () => swing(false));
letterPin.addEventListener('click', openLetter);
letterClose.addEventListener('click', closeLetter);
box.querySelector('.letter-layer')!.addEventListener('click', (e) => {
  if (e.target === e.currentTarget || e.target === scene) closeLetter();
});
// Escape puts the letter back first, then leaves the post box.
box.addEventListener('cancel', (e) => {
  if (box.dataset.letter !== '') { e.preventDefault(); closeLetter(); }
});
box.addEventListener('keydown', (e) => e.stopPropagation());
box.addEventListener('close', () => {
  clearTimers();
  if (location.hash === '#contact') history.replaceState(null, '', location.pathname);
});

copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(copy.dataset.email!);
    copy.textContent = 'Copied';
  } catch {
    getSelection()?.selectAllChildren(box.querySelector('.letter-address')!);
    copy.textContent = 'Press Ctrl+C';
  }
  setTimeout(() => (copy.textContent = 'Copy'), 1800);
});

const route = () => { if (location.hash === '#contact') show(); };
window.addEventListener('hashchange', route);
route();
