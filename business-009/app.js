// Chapter reader and checklist counter. Without JavaScript the chapters open in place. Nothing is stored or sent.
const dlg = document.getElementById('reader'), title = document.getElementById('reader-h');
const pic = dlg.querySelector('img'), content = dlg.querySelector('.content'), close = document.getElementById('close');
let opener = null, savedY = 0;

// Every way of closing (button, Escape, phone's back button) ends here, at the same scroll position.
const restore = () => { scrollTo({top: savedY, behavior: 'instant'}); opener?.focus({preventScroll: true}); };

document.querySelectorAll('.more > summary').forEach(summary => summary.addEventListener('click', e => {
  e.preventDefault();
  const chapter = summary.closest('.chapter'), img = chapter.querySelector('img');
  opener = summary; savedY = scrollY;
  title.textContent = chapter.querySelector('h2').textContent;
  pic.src = img.currentSrc || img.src; pic.alt = img.alt;
  content.innerHTML = chapter.querySelector('.story').innerHTML;
  history.scrollRestoration = 'manual';
  history.pushState({reader: true}, '');
  document.documentElement.classList.add('locked');
  dlg.showModal(); dlg.scrollTop = 0; close.focus();
}));
close.addEventListener('click', () => dlg.close());
dlg.addEventListener('close', () => {
  document.documentElement.classList.remove('locked');
  restore();
  if (history.state?.reader) history.back();
});
addEventListener('popstate', () => { if (dlg.open) dlg.close(); else if (opener) restore(); });

const boxes = [...document.querySelectorAll('.prep input')], count = document.querySelector('.count');
const update = () => { count.textContent = `Připraveno ${boxes.filter(b => b.checked).length} z ${boxes.length}`; };
boxes.forEach(b => b.addEventListener('change', update));
update();
