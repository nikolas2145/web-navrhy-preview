// Calculation core: one source for text, table, chart and summary. No DOM, no network, no storage.
// Usable in the browser (window.LpgCalc) and in Node (module.exports).
(function (root) {
  // name: [accusative label, maximum, rule]  rule: 'pos' > 0, 'zero' >= 0, 'opt' may be empty, otherwise > 0
  const FIELDS = {
    km: {label: 'nájezd za měsíc', max: 100000, rule: 'zero', whole: true},
    pb_use: {label: 'spotřebu benzinu', max: 60, rule: 'pos'},
    pb_price: {label: 'cenu benzinu', max: 500, rule: 'pos'},
    lpg_use: {label: 'spotřebu LPG', max: 60, rule: 'pos'},
    lpg_price: {label: 'cenu LPG', max: 500, rule: 'pos'},
    pb_rest: {label: 'zbylou spotřebu benzinu', max: 60, rule: 'zero'},
    install: {label: 'cenu přestavby', max: 2000000, rule: 'opt', whole: true}
  };
  const fmt = (v, d = 0) => v.toLocaleString('cs-CZ', {minimumFractionDigits: d, maximumFractionDigits: d});

  // Returns {value} or {empty:true} or {error}. value is never rounded.
  function parse(name, text) {
    const f = FIELDS[name], raw = String(text).replace(/\s/g, '').replace(/^[−–]/, '-');
    if (raw === '') {
      if (f.rule === 'opt') return {empty: true};
      return {error: name === 'pb_rest' ? 'Vyplňte zbylou spotřebu benzinu. Pokud žádná není, napište 0.' : `Vyplňte ${f.label}.`};
    }
    if (/^-\d*[.,]?\d+$/.test(raw)) return {error: 'Záporné číslo nedává smysl.'};
    if (f.whole && /^\d{1,3}([.,]\d{3})+$/.test(raw)) return {error: 'Tisíce oddělte mezerou, ne tečkou ani čárkou.'};
    if (!/^(\d+([.,]\d*)?|[.,]\d+)$/.test(raw)) return {error: 'Zadejte jedno číslo, například 7,5.'};
    const value = Number(raw.replace(',', '.'));
    if (value > f.max) return {error: `Nejvýš ${fmt(f.max)}.`};
    if (value === 0 && f.rule === 'pos') return {error: 'Hodnota musí být větší než nula.'};
    if (value === 0 && f.rule === 'opt') return {error: 'Zadejte kladnou cenu, nebo pole vymažte. Návratnost spočítáme po zadání ceny přestavby.'};
    return {value};
  }

  // raw: {km:'1 200', ...}. Returns one model of the whole result.
  function compute(raw) {
    const x = {}, errors = {};
    for (const name in FIELDS) {
      const r = parse(name, raw[name] ?? '');
      if (r.error) errors[name] = r.error;
      x[name] = r.value ?? null;
    }
    const blocking = Object.keys(errors).filter(n => n !== 'install');
    if (blocking.length) return {state: 'invalid', errors, blocking, x};
    if (x.km === 0) return {state: 'zero', errors, blocking, x};

    const q = x.km / 100;
    const before = {pbLitres: q * x.pb_use};
    before.total = before.pbLitres * x.pb_price;
    const after = {lpgLitres: q * x.lpg_use, pbLitres: q * x.pb_rest};
    after.lpgCost = after.lpgLitres * x.lpg_price;
    after.pbCost = after.pbLitres * x.pb_price;
    after.total = after.lpgCost + after.pbCost;

    let save = before.total - after.total;
    // Floating-point noise only; any real difference, however small, is kept.
    if (Math.abs(save) <= 1e-9 * Math.max(before.total, after.total, 1)) save = 0;
    const verdict = save > 0 ? 'save' : save < 0 ? 'loss' : 'even';

    let payback;
    if (verdict !== 'save') payback = {kind: 'none'};
    else if (errors.install) payback = {kind: 'bad-price'};
    else if (x.install === null) payback = {kind: 'no-price'};
    else {
      const exact = x.install / save;
      payback = {kind: 'months', exact, months: Math.max(1, Math.ceil(exact - 1e-9))};
    }
    // Show decimals when whole crowns would hide or distort the difference.
    const digits = save !== 0 && Math.abs(save) < 10 ? 2 : 0;
    return {state: 'ok', errors, blocking, x, before, after, save, year: save * 12, verdict, payback, digits};
  }

  function money(v, digits = 0) {
    const a = Math.abs(v);
    if (a > 0 && a < 0.005) return 'méně než 0,01\u00a0Kč';
    return fmt(a, digits) + '\u00a0Kč';
  }
  const plural = (n, one, few, many) => n === 1 ? one : n >= 2 && n <= 4 ? few : many;
  const months = n => n > 600 ? 'delší než 50 let' : `${fmt(n)}\u00a0${plural(n, 'měsíc', 'měsíce', 'měsíců')}`;

  const api = {FIELDS, parse, compute, money, months, fmt, plural};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LpgCalc = api;
})(typeof window !== 'undefined' ? window : globalThis);
