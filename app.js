const find = selector => document.querySelector(selector);
const menu = find("#menu");
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');
  find('nav').classList.toggle('open', open);
}
menu.onclick = () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  toggleMenu(open);
  if (open) find('nav a').focus({preventScroll: true});
};
find('nav').onclick = event => {
  const link=event.target.closest('a');
  if(!link) return;
  toggleMenu(false);
  if(link.pathname===location.pathname && link.hash){
    const destination=document.getElementById(link.hash.slice(1));
    if(destination){
      destination.tabIndex=-1;
      destination.focus({preventScroll:true});
    }
  }
};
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
const waitlistDialog = find('#access');
waitlistDialog.addEventListener('close', () => {
  if (find('#thanks').hidden) return;
  find('#thanks').hidden = true;
  find('#join').hidden = false;
  waitlistDialog.setAttribute('aria-labelledby', 'accessTitle');
});
if (location.hash === '#access') {
  history.replaceState(null, '', location.pathname + location.search);
  openPanel('access');
}

// Anchor the desktop highlight to the actual link bounds, including at zoom.
const nav = find('#links');
const pill = find('.glide');
const desktop = matchMedia('(min-width: 881px)');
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

if (find(".optic")) {
// Tilt the glass with pointer velocity and settle back as movement stops.
const optic = find('.optic');
const glass = optic.querySelector('.lens');
let lastMove;
let settleTimer;
function settle() {
  clearTimeout(settleTimer);
  glass.style.removeProperty('transform');
  lastMove = undefined;
}
optic.addEventListener('pointermove', event => {
  if (!motion.matches || !finePointer.matches || event.pointerType !== 'mouse') return;
  if (lastMove) {
    const dt = Math.max(8, event.timeStamp - lastMove.timeStamp);
    const tilt = delta => Math.max(-7, Math.min(7, 5 * delta / dt));
    const x = tilt(lastMove.clientY - event.clientY);
    const y = tilt(event.clientX - lastMove.clientX);
    glass.style.transform = 'perspective(900px) rotateX(' + x + 'deg) rotateY(' + y + 'deg)';
  }
  lastMove = event;
  clearTimeout(settleTimer);
  settleTimer = setTimeout(settle, 140);
});
optic.addEventListener('pointerleave', settle);
motion.addEventListener('change', settle);
}

// Keep the header legible without obscuring fragment destinations.
const masthead=find('#masthead');
function syncHeader(){masthead.classList.toggle('scrolled',scrollY>8);}
syncHeader();
window.addEventListener('scroll',syncHeader,{passive:true});
desktop.addEventListener('change',()=>toggleMenu(false));
const navLinks=[...nav.querySelectorAll('a')];
navLinks.forEach(link=>{
  if(link.pathname===location.pathname && !link.hash)link.setAttribute('aria-current','page');
});
nav.addEventListener('keydown',event=>{
  const current=navLinks.indexOf(event.target);
  if(current<0 || event.altKey || event.ctrlKey || event.metaKey)return;
  const keys=desktop.matches?['ArrowLeft','ArrowRight']:['ArrowUp','ArrowDown'];
  const destination={
    [keys[0]]:(current+navLinks.length-1)%navLinks.length,
    [keys[1]]:(current+1)%navLinks.length,
    Home:0,End:navLinks.length-1
  }[event.key];
  if(typeof destination==='number'){
    event.preventDefault();
    navLinks[destination].focus();
  }
});

// Metric descriptions appear on focus, hover or tap and stay in the viewport.
let currentHint, pinned=false;
function closeHint(){
  if(currentHint)currentHint.nextElementSibling.hidden=true;
  currentHint=null;
  pinned=false;
}
function showHint(button){
  if(currentHint!==button)closeHint();
  currentHint=button;
  const tip=button.nextElementSibling;
  tip.hidden=false;
  const box=button.getBoundingClientRect();
  const x=Math.min(innerWidth-tip.offsetWidth-12,Math.max(12,box.left));
  const above=box.top-tip.offsetHeight-8;
  tip.style.left=x+'px';
  tip.style.top=(above>masthead.offsetHeight?above:box.bottom+8)+'px';
}
document.querySelectorAll('.hint').forEach(button=>{
  button.onfocus=()=>showHint(button);
  button.onblur=()=>{if(currentHint===button)closeHint();};
  button.onclick=()=>{
    if(currentHint===button&&pinned)closeHint();
    else {showHint(button);pinned=true;}
  };
  button.onpointerenter=e=>{if(e.pointerType==='mouse'&&!pinned)showHint(button);};
  button.parentElement.onpointerleave=()=>{
    if(currentHint===button&&!pinned&&!button.matches(':focus-visible'))closeHint();
  };
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeHint();});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.hint,[role=tooltip]'))closeHint();});
window.addEventListener('resize',closeHint);
window.addEventListener('scroll',()=>{
  if(currentHint)showHint(currentHint);
},{passive:true});
