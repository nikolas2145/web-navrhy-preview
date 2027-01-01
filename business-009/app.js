// Chapter reader and meeting checklist. Without JavaScript the chapters open in place. Nothing is stored or sent.
const root = document.documentElement;
const dlg = document.getElementById('reader'), title = document.getElementById('reader-h');
const pic = dlg.querySelector('img'), note = dlg.querySelector('.illu'), content = dlg.querySelector('.content');
const close = document.getElementById('close');

// One history entry per open reader: {reader: chapter id, y: page position}.
let current = null;   // chapter that is open, or being closed
let savedY = 0;
let leaving = false;  // history.back() asked for, popstate not here yet
let goTo = null;      // section to jump to once the reader is gone

function show(id, y) {
  const chapter = document.getElementById(id);
  if (!chapter) return;
  const img = chapter.querySelector('img');
  current = id; savedY = y;
  history.scrollRestoration = 'manual';
  title.textContent = chapter.querySelector('h2').textContent;
  pic.src = img.dataset.full; pic.alt = img.alt;
  note.textContent = chapter.querySelector('figcaption').textContent;
  content.innerHTML = chapter.querySelector('.story').innerHTML;
  dlg.dataset.chapter = id;
  root.classList.add('locked');
  dlg.showModal(); dlg.scrollTop = 0; close.focus();
}

// Every way of closing (buttons, Escape, phone's back button) ends here: same place, same chapter button.
function done() {
  const id = current, section = goTo; current = null; goTo = null;
  const place = () => {
    if (current) return;  // another chapter was opened meanwhile
    const target = section ? document.getElementById(section) : document.querySelector(`#${id} .more > summary`);
    if (section) target.scrollIntoView({behavior: 'instant'});
    else scrollTo({top: savedY, behavior: 'instant'});
    target?.focus({preventScroll: true});
  };
  place();
  // On a page opened through #anchor the browser re-applies the fragment after popstate; restore once more.
  setTimeout(() => { place(); history.scrollRestoration = 'auto'; }, 60);
}

document.querySelectorAll('.more > summary').forEach(summary => summary.addEventListener('click', e => {
  e.preventDefault();
  if (current || leaving) return;
  const id = summary.closest('.chapter').id, y = scrollY;
  history.scrollRestoration = 'manual';
  history.pushState({reader: id, y}, '');
  show(id, y);
}));

close.addEventListener('click', () => dlg.close());
dlg.querySelector('[data-close]').addEventListener('click', () => dlg.close());
dlg.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); goTo = a.dataset.go; dlg.close(); }));

dlg.addEventListener('close', () => {
  if (dlg.open) return;  // reopened before this event arrived
  root.classList.remove('locked');
  if (history.state?.reader) { leaving = true; history.back(); }
  else if (current) done();
});

addEventListener('popstate', () => {
  leaving = false;
  const state = history.state;
  if (state?.reader) { if (!dlg.open) show(state.reader, state.y); }  // Forward button
  else if (dlg.open) dlg.close();                                     // Back button
  else if (current) done();
  // Other popstates (in-page anchors) are left to the browser.
});

// Reload while the reader was open.
if (history.state?.reader) show(history.state.reader, history.state.y);

const boxes = [...document.querySelectorAll('.prep input')];
const count = document.querySelector('.count'), wall = document.querySelector('.wall');
wall.innerHTML = '<i></i>'.repeat(boxes.length);
const update = () => {
  const n = boxes.filter(b => b.checked).length;
  count.textContent = `Připraveno ${n} z ${boxes.length}`;
  [...wall.children].forEach((tile, i) => tile.classList.toggle('on', i < n));
};
boxes.forEach(b => b.addEventListener('change', update));
update();
