// Local calculation only. No network, no storage.
const f = document.getElementById('f'), out = document.getElementById('out'), state = document.getElementById('state'), live = document.querySelector('.live');
const $ = id => document.getElementById(id);
const FIELDS = {
  km: ['nájezd za měsíc', 100000], pb_use: ['spotřebu benzinu', 60], pb_price: ['cenu benzinu', 500],
  lpg_use: ['spotřebu LPG', 60], lpg_price: ['cenu LPG', 500], pb_rest: ['zbylou spotřebu benzinu (klidně 0)', 60], install: ['cenu přestavby', 2000000]
};
const kc = v => Math.round(v).toLocaleString('cs-CZ') + '\u00a0Kč';
const lit = v => v.toLocaleString('cs-CZ', {maximumFractionDigits: 1}) + '\u00a0l';
const plural = (n, one, few, many) => n === 1 ? one : n >= 2 && n <= 4 ? few : many;

function read(name) {
  const raw = f.elements[name].value.replace(/\s/g, '').replace(',', '.');
  if (raw === '') return {empty: true};
  if (!/^(\d+\.?\d*|\.\d+)$/.test(raw)) return {bad: true};
  const v = Number(raw);
  return v > FIELDS[name][1] ? {bad: true} : {v};
}

function show(message, short) { out.hidden = true; state.textContent = message; live.textContent = short; }

function calc() {
  const x = {}, wrong = [];
  for (const name in FIELDS) {
    const r = read(name), input = f.elements[name];
    const invalid = !!r.bad || (!!r.empty && name !== 'install');
    input.setAttribute('aria-invalid', String(invalid));
    if (invalid) wrong.push(FIELDS[name][0]);
    x[name] = r.empty ? null : r.v;
  }
  if (wrong.length) return show(`Zkontrolujte ${wrong.join(', ')}. Zadejte číslo, například 7,5.`, 'Doplňte údaje');
  if (x.km === 0) return show('Při nulovém nájezdu není co porovnávat. Zadejte, kolik km měsíčně najezdíte.', 'Zadejte nájezd');

  const q = x.km / 100;
  const lPb = q * x.pb_use, lLpg = q * x.lpg_use, lRest = q * x.pb_rest;
  const before = lPb * x.pb_price, after = lLpg * x.lpg_price + lRest * x.pb_price, save = before - after;
  out.hidden = false; state.textContent = '';
  $('l-pb').textContent = lit(lPb); $('l-lpg').textContent = lit(lLpg); $('l-rest').textContent = lit(lRest);
  $('c-pb').textContent = kc(before); $('c-lpg').textContent = kc(after);

  const even = Math.round(save) === 0, loss = save < 0 && !even;
  $('dm-t').textContent = loss ? 'LPG vyjde za měsíc dráž o' : 'Úspora za měsíc';
  $('dy-t').textContent = loss ? 'Za rok dráž o' : 'Úspora za rok';
  $('d-month').textContent = kc(Math.abs(save)); $('d-year').textContent = kc(Math.abs(save) * 12);
  out.classList.toggle('loss', loss || even);

  let pay, short, share = 0;
  if (even || loss) {
    pay = even ? 'se nepočítá, náklady vycházejí stejně' : 'se nepočítá, LPG v tomto zadání neušetří';
    short = even ? 'Náklady vycházejí stejně' : `Dráž o ${kc(-save)} měsíčně`;
  } else if (!x.install) {
    pay = 'spočítáme po zadání ceny přestavby';
    short = `Úspora ${kc(save)} měsíčně`;
  } else {
    const months = x.install / save, m = Math.ceil(months - 1e-9);
    pay = m > 600 ? 'delší než 50 let' : `${m}\u00a0${plural(m, 'měsíc', 'měsíce', 'měsíců')}`;
    share = Math.min(months / 60, 1);
    short = `Úspora ${kc(save)} měsíčně, zpět za\u00a0${pay}`;
  }
  $('pay').textContent = pay;
  document.querySelector('.payback').classList.toggle('none', share === 0);
  $('bar').style.width = share * 100 + '%';
  live.textContent = short;
}

f.addEventListener('input', e => { e.target.closest('label')?.classList.add('own'); calc(); });
f.addEventListener('submit', e => e.preventDefault());
calc();

// Draft of a question: built locally, shown for copying, never sent.
const make = $('make'), draft = $('draft'), text = $('text');
make.hidden = false;
make.addEventListener('click', () => {
  const v = n => f.elements[n].value.trim() || '…';
  const own = n => f.elements[n].closest('label').classList.contains('own');
  const val = (n, unit) => own(n) ? `${v(n)} ${unit}` : `… ${unit}`;
  text.value = `Dobrý den,\nzajímá mě přestavba na LPG.\n\nVůz (značka, model, rok): …\nKód motoru: …\nObjem a výkon: …\nNájezd: ${val('km', 'km měsíčně')}\nSpotřeba benzinu: ${val('pb_use', 'l/100 km')}\n\nJe můj motor k přestavbě vhodný a kolik by stála?`;
  draft.hidden = false; $('copied').textContent = ''; text.focus();
});
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(text.value); $('copied').textContent = 'Text je zkopírovaný. Nikam se neodeslal.'; }
  catch { text.select(); $('copied').textContent = 'Text je označený, zkopírujte ho ručně.'; }
});
