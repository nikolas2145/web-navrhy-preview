// Enhancements only: comparing two tunnel programs and copying the address. Nothing is sent or stored.
const pick = document.querySelector('.pick'), diff = document.querySelector('.diff'), same = document.querySelector('.same');
const rows = [...document.querySelectorAll('.cmp tbody tr')];
if (pick) {
  const names = [...document.querySelectorAll('.cmp thead th[data-p] span')].map(s => s.textContent);
  const el = (tag, text, cls) => Object.assign(document.createElement(tag), {textContent: text, className: cls || ''});
  const label = r => r.cells[0].textContent;
  const lower = list => list.map(r => label(r).toLocaleLowerCase('cs')).join(', ');
  const has = (r, n) => r.dataset.in.includes(n);
  function show(a, b) {
    const main = rows.filter(r => !r.classList.contains('addon'));
    const added = a ? main.filter(r => has(r, b) && !has(r, a)) : [];
    rows.forEach(r => r.classList.toggle('add', added.includes(r)));
    diff.replaceChildren(); same.hidden = !a;
    if (!a) return;
    const ul = document.createElement('ul');
    ul.append(...added.map(r => el('li', label(r))));
    diff.append(el('h4', `Program ${b} ${names[b - 1]} přidá oproti programu ${a} ${names[a - 1]}:`), ul);
    for (const r of rows.filter(r => r.classList.contains('addon') && has(r, b))) {
      diff.append(el('p', has(r, a)
        ? `${label(r)}: za příplatek v obou programech, v ceně není.`
        : `${label(r)}: u programu ${b} jde přikoupit za příplatek, v ceně není.`, 'extra'));
    }
    same.textContent = `Oba programy mají: ${lower(main.filter(r => has(r, a) && has(r, b)))}.`;
  }
  pick.hidden = false;
  pick.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const on = !b.hasAttribute('data-all') && b.getAttribute('aria-pressed') !== 'true';
    const active = on ? b : pick.querySelector('[data-all]');
    pick.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === active)));
    show(on && b.dataset.a, on && b.dataset.b);
  });
}
const copy = document.querySelector('[data-copy]'), status = document.querySelector('.status');
if (copy) {
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    status.textContent = '';
    try { await navigator.clipboard.writeText(copy.dataset.copy); status.textContent = 'Adresa je zkopírovaná.'; }
    catch {
      getSelection().selectAllChildren(document.getElementById('adresa'));
      status.textContent = 'Kopírování se nepovedlo. Adresa je označená, zkopírujte ji ručně.';
    }
  });
}
