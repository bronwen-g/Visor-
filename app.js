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

function openPanel(id) {
  const active = document.querySelector('dialog[open]');
  if (active) active.close();
  toggleMenu(false);
  document.getElementById(id).showModal();
}
document.querySelectorAll('[data-open]').forEach(button => {
  button.onclick = () => openPanel(button.dataset.open);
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
