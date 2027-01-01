// Rendering of the calculator. Everything stays in this browser tab: no network, no storage.
(function () {
  const {FIELDS, compute, money, months, fmt, plural, parse} = window.LpgCalc;
  const $ = id => document.getElementById(id);
  const f = $('f'), calc = $('kalkulacka'), out = $('out'), state = $('state'), bar = document.querySelector('.live'), announce = $('announce');
  const names = Object.keys(FIELDS), field = n => f.elements[n];
  const own = new Set();
  let model, announceTimer;

  const put = (id, text) => { $(id).textContent = text; };
  const litres = v => fmt(v, v % 1 && Math.abs(v) < 100 ? 1 : 0) + '\u00a0l';

  function fieldErrors(errors) {
    for (const n of names) {
      const input = field(n), msg = errors[n] || '';
      input.setAttribute('aria-invalid', String(!!msg));
      const e = $('err-' + n); e.textContent = msg; e.hidden = !msg;
    }
  }

  const barText = {full: '', compact: ''};
  const inYears = n => {
    const y = Math.floor(n / 12), r = n % 12;
    return `${y}\u00a0${plural(y, 'rok', 'roky', 'let')}` + (r ? ` a ${r}\u00a0${plural(r, 'měsíc', 'měsíce', 'měsíců')}` : '');
  };
  // Label of the dashed part: inside it when there is room, otherwise just under it.
  function difference(side, gap, max, save, digits) {
    const e = $('df-' + side), share = max ? gap / max : 0;
    e.textContent = gap > 0 && save !== 0 ? `rozdíl ${money(save, digits)}` : '';
    e.style.top = (share >= .22 ? share / 2 : share) * 100 + '%';
    e.classList.toggle('under', share < .22);
  }
  // Height of a bar segment in percent of the taller column.
  const height = (v, max) => (max ? v / max * 100 : 0) + '%';

  function render() {
    model = compute(Object.fromEntries(names.map(n => [n, field(n).value])));
    const m = model;
    fieldErrors(m.errors);

    const label = own.size === 0 ? 'Modelový příklad' : own.size < names.length ? 'Vaše čísla doplněná modelovými' : 'Podle vašich čísel';
    put('source', label);
    $('reset').hidden = own.size === 0;

    let short, spoken;
    if (m.state !== 'ok') {
      out.hidden = true;
      // Nothing from an earlier valid input may stay behind, not even in hidden elements.
      calc.querySelectorAll('[data-v]').forEach(e => e.textContent = '');
      $('rozpis').hidden = true;
      out.querySelectorAll('[data-h]').forEach(e => e.style.height = '0');
      $('rule').style.width = '0';
      if (m.state === 'zero') {
        state.textContent = 'Při nulovém nájezdu není co porovnávat. Zadejte, kolik km měsíčně najedete.';
        short = 'Zadejte nájezd';
      } else {
        const list = m.blocking.map(n => FIELDS[n].label).join(', ');
        state.textContent = `Zatím nepočítáme. Zkontrolujte ${list}.`;
        short = `Zkontrolujte ${list}`;
      }
      spoken = state.textContent;
    } else {
      out.hidden = false; $('rozpis').hidden = false; state.textContent = '';
      const d = m.digits, {before: b, after: a, save} = m;
      const max = Math.max(b.total, a.total);

      // Chart
      $('h-pb').style.height = height(b.total, max);
      $('h-lpg').style.height = height(a.lpgCost, max);
      $('h-rest').style.height = height(a.pbCost, max);
      $('g-before').style.height = height(max - b.total, max);
      $('g-after').style.height = height(max - a.total, max);
      put('v-before', money(b.total, d)); put('v-after', money(a.total, d));
      put('s-before', `benzin ${money(b.total, d)}`);
      put('s-after', `LPG ${money(a.lpgCost, d)}`);
      put('s-rest', a.pbCost ? `+ benzin ${money(a.pbCost, d)}` : 'bez benzinu');
      difference('before', max - b.total, max, save, d);
      difference('after', max - a.total, max, save, d);
      const price = v => v.toLocaleString('cs-CZ', {minimumFractionDigits: 2, maximumFractionDigits: 3});
      put('assumed', `benzin ${price(m.x.pb_price)}\u00a0Kč/l, LPG ${price(m.x.lpg_price)}\u00a0Kč/l.`);

      // Table
      put('l-pb', litres(b.pbLitres)); put('l-lpg', litres(a.lpgLitres)); put('l-rest', litres(a.pbLitres));
      put('k-lpg', money(a.lpgCost, d)); put('k-pb', money(b.total, d)); put('k-rest', money(a.pbCost, d));
      put('c-pb', money(b.total, d)); put('c-lpg', money(a.total, d));

      // Difference
      const loss = m.verdict === 'loss', even = m.verdict === 'even';
      put('dm-t', loss ? 'Po přestavbě za měsíc dráž o' : even ? 'Rozdíl za měsíc' : 'Úspora za měsíc');
      put('dy-t', loss ? 'Za rok dráž o' : even ? 'Rozdíl za rok' : 'Úspora za rok');
      put('d-month', money(save, d)); put('d-year', money(m.year, d));
      out.dataset.verdict = m.verdict;

      // Payback
      const p = m.payback;
      const pay = p.kind === 'months' ? months(p.months)
        : p.kind === 'no-price' ? 'Spočítáme po zadání ceny přestavby'
        : p.kind === 'bad-price' ? 'Spočítáme po zadání ceny přestavby. Opravte údaj v poli.'
        : even ? 'Nevychází, náklady jsou stejné' : 'Nevychází, LPG v tomto zadání neušetří';
      put('pay', p.kind === 'months' && p.months > 60 && p.months <= 600 ? `${pay} (asi ${inYears(p.months)})` : pay);
      const onAxis = p.kind === 'months' && p.exact <= 60;
      $('axis').hidden = !onAxis;
      $('rule').style.width = onAxis ? p.exact / 60 * 100 + '%' : '0';
      put('pay-note', p.kind !== 'months' ? ''
        : onAxis ? 'Zaokrouhleno nahoru na celé měsíce.'
        : 'Při těchto číslech se přestavba vrací velmi dlouho.');

      short = even ? 'Náklady vycházejí stejně'
        : loss ? `Dráž o ${money(save, d)} měsíčně`
        : `Úspora ${money(save, d)} měsíčně` + (p.kind === 'months' ? `, zpět za\u00a0${pay}` : '');
      spoken = `${short}. Benzin dnes ${money(b.total, d)}, po přestavbě ${money(a.total, d)} za měsíc.`;
    }
    // Until every field is the visitor's own, the running summary says that example numbers are inside.
    const mixed = own.size > 0 && own.size < names.length;
    const lower = t => t[0].toLowerCase() + t.slice(1);
    const prefix = (t, whenMixed) => own.size === 0 ? 'Příklad: ' + lower(t) : mixed && m.state === 'ok' ? whenMixed + lower(t) : t;
    barText.full = prefix(short, 'S modelovými čísly: ');
    // Enlarged text: one figure only, so the bar stays low.
    const one = m.state !== 'ok' ? short : m.verdict === 'even' ? 'Stejné náklady' : `${m.verdict === 'loss' ? 'Dráž o' : 'Úspora'} ${money(m.save, m.digits)}`;
    barText.compact = prefix(one, 'Zčásti příklad: ');
    clearTimeout(announceTimer);
    // Screen readers hear one short sentence after typing pauses, not the page on every key.
    announceTimer = setTimeout(() => { if (announce.textContent !== spoken) announce.textContent = spoken; }, 900);
    stale();
    placeBar();
  }

  // The running summary shows only when the main figure is scrolled away.
  function placeBar() {
    const large = innerWidth / parseFloat(getComputedStyle(calc).fontSize) < 18;
    const label = large ? barText.compact : barText.full;
    if (bar.textContent !== label) bar.textContent = label;
    const past = calc.getBoundingClientRect().top < 0;
    const main = (model && model.state === 'ok' ? $('d-month') : state).getBoundingClientRect();
    const typing = f.contains(document.activeElement) || document.activeElement === field('km');
    const seen = main.top >= 48 && main.bottom <= innerHeight;
    const below = calc.getBoundingClientRect().bottom < 120;
    bar.classList.toggle('on', past && !below && (!seen || (typing && innerHeight < 600)));
  }
  addEventListener('scroll', placeBar, {passive: true});
  addEventListener('resize', placeBar);
  document.addEventListener('focusin', placeBar);

  function markOwn(input) {
    own.add(input.name);
    input.closest('label').classList.add('own');
  }
  for (const n of names) field(n).addEventListener('input', e => { markOwn(e.target); render(); });
  f.addEventListener('submit', e => e.preventDefault());
  $('reset').addEventListener('click', () => {
    for (const n of names) { field(n).value = field(n).defaultValue; field(n).closest('label').classList.remove('own'); }
    own.clear(); render();
  });

  // Draft of a question: built here, editable, copied by the visitor, never sent.
  const make = $('make'), draft = $('draft'), text = $('text');
  let madeFrom = null, generated = '';
  const draftValues = () => {
    const v = (n, unit) => {
      if (!own.has(n) || model.errors[n]) return `… ${unit}`;
      return `${parse(n, field(n).value).value.toLocaleString('cs-CZ', {maximumFractionDigits: 3})} ${unit}`;
    };
    return {km: v('km', 'km měsíčně'), pb: v('pb_use', 'l/100 km')};
  };
  function write() {
    const v = draftValues();
    madeFrom = JSON.stringify(v);
    generated = `Dobrý den,\nzajímá mě přestavba na LPG.\n\nVůz (značka, model, rok): …\nKód motoru: …\nObjem a výkon: …\nNájezd: ${v.km}\nSpotřeba benzinu: ${v.pb}\n\nJe můj motor k přestavbě vhodný a kolik by stála?`;
    text.value = generated;
    $('copied').textContent = '';
    stale();
  }
  function stale() {
    if (madeFrom === null) return;
    const old = madeFrom !== JSON.stringify(draftValues());
    $('stale').hidden = !old;
    $('stale-msg').textContent = !old ? '' : text.value === generated
      ? 'Čísla v kalkulačce se od přípravy textu změnila.'
      : 'Čísla v kalkulačce se od přípravy textu změnila. Nové vytvoření přepíše vaše úpravy.';
  }
  make.hidden = false;
  make.addEventListener('click', () => { draft.hidden = false; make.hidden = true; write(); text.focus(); });
  $('remake').addEventListener('click', () => { write(); text.focus(); });
  $('copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text.value); $('copied').textContent = 'Text je zkopírovaný. Nikam se neodeslal.'; }
    catch { text.focus(); text.select(); $('copied').textContent = 'Kopírování se nepovedlo. Text je označený, zkopírujte ho ručně.'; }
  });

  document.documentElement.classList.add('js');
  render();
})();
