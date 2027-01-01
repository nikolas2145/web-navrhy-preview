// Enhancements only: program difference highlighting and copying the address. Nothing is sent or stored.
const pick = document.querySelector('.pick'), diff = document.querySelector('.diff');
const rows = [...document.querySelectorAll('.cmp tbody tr')];
if (pick) {
  pick.hidden = false;
  pick.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const on = b.getAttribute('aria-pressed') !== 'true';
    pick.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(on && x === b)));
    const added = [];
    rows.forEach(r => {
      const add = on && r.dataset.in.includes(b.dataset.b) && !r.dataset.in.includes(b.dataset.a);
      r.classList.toggle('add', add);
      if (add) added.push(r.cells[0].textContent.toLocaleLowerCase('cs'));
    });
    diff.textContent = on ? `Program ${b.dataset.b} má proti programu ${b.dataset.a} navíc: ${added.join(', ')}.` : '';
  });
}
const copy = document.querySelector('[data-copy]'), status = document.querySelector('.status');
if (copy && navigator.clipboard) {
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.copy); status.textContent = 'Adresa je zkopírovaná.'; }
    catch { status.textContent = 'Kopírování se nepovedlo. Adresu označte a zkopírujte ručně.'; }
  });
}
