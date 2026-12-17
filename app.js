const find = selector => document.querySelector(selector);
const menu = find("#menu");
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? '×' : '☰';
  find('nav').classList.toggle('open', open);
}
menu.onclick = () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  toggleMenu(open);
  if (open) find('nav a').focus({preventScroll: true});
};
find('nav').onclick = () => toggleMenu(false);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    toggleMenu(false);
    menu.focus();
  }
});

document.addEventListener('focusin', event => {
  if (!event.target.closest('nav, #menu')) toggleMenu(false);
});
document.addEventListener('click', event => {
  if (!event.target.closest('nav, #menu')) toggleMenu(false);
});

function openPanel(id, trigger) {
  const from = trigger?.getBoundingClientRect();
  const active = document.querySelector('dialog[open]');
  if (active) active.close();
  toggleMenu(false);
  const panel = document.getElementById(id);
  panel.showModal();
  if (trigger) {
    // Layout offsets are independent of the dialog's entrance transform.
    const x = from.left + from.width / 2 - panel.offsetLeft;
    const y = from.top + from.height / 2 - panel.offsetTop;
    panel.style.transformOrigin = Math.min(panel.offsetWidth, Math.max(0, x)) + 'px ' +
                                  Math.min(panel.offsetHeight, Math.max(0, y)) + 'px';
  }
}
document.querySelectorAll('[data-open]').forEach(button => {
  button.onclick = () => openPanel(button.dataset.open, button);
});
document.querySelectorAll('.close').forEach(button => {
  button.onclick = () => button.closest('dialog').close();
});
if (location.hash === '#pilot') {
  history.replaceState(null, '', location.pathname + location.search);
  openPanel('pilot');
}

const run = find('#run');
const result = find('#result');
run.onclick = () => {
  const show = result.hidden;
  if (show) {
    const copy = find('#original').cloneNode(true);
    copy.querySelectorAll('mark').forEach(part => { part.textContent = '[REDACTED]'; });
    find('#output').replaceChildren(...copy.childNodes);
  }
  result.hidden = !show;
  find('details').open = false;
  run.firstChild.textContent = show ? 'Reset simulation ' : 'Run simulation ';
  run.setAttribute('aria-expanded', String(show));
  if (show && result.getBoundingClientRect().bottom > innerHeight) {
    run.scrollIntoView({block: 'start'});
  }
};

// Anchor the desktop highlight to the actual link bounds, including at zoom.
const nav = find('#links');
const pill = find('.glide');
const desktop = matchMedia('(min-width: 741px)');
function highlight(link) {
  if (!desktop.matches || !link) {
    nav.classList.remove('tracking');
    return;
  }
  pill.style.width = (link.offsetWidth + 24) + 'px';
  pill.style.translate = (link.offsetLeft - 12) + 'px';
  if (!nav.classList.contains('tracking')) {
    pill.getBoundingClientRect();
    nav.classList.add('tracking');
  }
}
nav.querySelectorAll('a').forEach(link => {
  link.addEventListener('pointerenter', () => highlight(link));
  link.addEventListener('focus', () => highlight(link));
});
nav.addEventListener('pointerleave', () => highlight(nav.querySelector('a:focus-visible')));
nav.addEventListener('focusout', event => {
  if (!nav.contains(event.relatedTarget)) highlight(null);
});
window.addEventListener('resize', () => highlight(nav.querySelector('a:focus-visible')));

const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
document.querySelectorAll('.dark:not([type="submit"])').forEach(button => {
  const reset = () => button.style.removeProperty('translate');
  button.addEventListener('pointermove', event => {
    if (!motion.matches || !finePointer.matches || event.pointerType === 'touch') return;
    const box = button.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width - .5) * 10;
    const y = ((event.clientY - box.top) / box.height - .5) * 6;
    button.style.translate = x + 'px ' + y + 'px';
  });
  for (const type of ['pointerleave', 'pointercancel', 'blur']) button.addEventListener(type, reset);
  motion.addEventListener('change', reset);
});

// Tilt the glass with pointer velocity and settle back as movement stops.
const radar = find('.radar');
const glass = radar.querySelector('.glass-mark');
let lastMove;
let settleTimer;
function settle() {
  clearTimeout(settleTimer);
  glass.style.removeProperty('transform');
  lastMove = undefined;
}
radar.addEventListener('pointermove', event => {
  if (!motion.matches || !finePointer.matches || event.pointerType !== 'mouse') return;
  if (lastMove) {
    const dt = Math.max(8, event.timeStamp - lastMove.timeStamp);
    const tilt = delta => Math.max(-16, Math.min(16, 10 * delta / dt));
    const x = tilt(lastMove.clientY - event.clientY);
    const y = tilt(event.clientX - lastMove.clientX);
    glass.style.transform = 'perspective(400px) rotateX(' + x + 'deg) rotateY(' + y + 'deg)';
  }
  lastMove = event;
  clearTimeout(settleTimer);
  settleTimer = setTimeout(settle, 140);
});
radar.addEventListener('pointerleave', settle);
motion.addEventListener('change', settle);

const snippet = find('#snippet');
const copyStatus = find('#copied');
find('#copy-badge').onclick = async () => {
  try {
    await navigator.clipboard.writeText(snippet.value);
    copyStatus.textContent = 'HTML copied.';
  } catch {
    snippet.focus();
    snippet.select();
    copyStatus.textContent = 'HTML selected. Use your device’s Copy command.';
  }
};
find('#embed').addEventListener('close', () => { copyStatus.textContent = ''; });
