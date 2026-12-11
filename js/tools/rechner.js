/* Alltagsrechner: Prozent, MwSt, Rabatt, Rechnung teilen, Einheiten, Datum */
W.register({
  id: 'rechner', cat: 'alltag', ico: '🧮', name: 'Alltagsrechner',
  desc: 'Prozente, Mehrwertsteuer, Rabatt, Rechnung teilen, Einheiten & Tage zwischen Daten.',
  keywords: 'rechner prozent mehrwertsteuer mwst rabatt trinkgeld teilen einheiten umrechnen datum tage',
  render(el) {
    const eur = v => isFinite(v) ? v.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' }) : '–';
    const num = v => isFinite(v) ? (+v.toFixed(4)).toLocaleString('de-DE') : '–';
    const n = id => parseFloat(String(el.querySelector('#' + id).value).replace(',', '.'));
    el.innerHTML = `
    <div class="grid three">
      <div class="card stack"><h3>％ Prozentrechnung</h3>
        <div class="row"><input type="text" inputmode="decimal" id="p1" value="15" style="width:80px"> % von <input type="text" inputmode="decimal" id="p2" value="80" style="width:100px"></div>
        <div class="kpi" id="pr1"></div>
        <hr><div class="row"><input type="text" inputmode="decimal" id="p3" value="12" style="width:90px"> ist wie viel % von <input type="text" inputmode="decimal" id="p4" value="48" style="width:90px"></div>
        <div class="kpi" id="pr2"></div>
        <hr><div class="row">von <input type="text" inputmode="decimal" id="p5" value="50" style="width:90px"> auf <input type="text" inputmode="decimal" id="p6" value="65" style="width:90px"></div>
        <div class="kpi" id="pr3"></div></div>
      <div class="card stack"><h3>🧾 Mehrwertsteuer</h3>
        <label class="field"><span>Betrag in €</span><input type="text" inputmode="decimal" id="m1" value="100"></label>
        <div class="row"><div class="seg" id="mw"><button data-v="19" class="active">19 %</button><button data-v="7">7 %</button></div>
        <div class="seg" id="mt"><button data-v="netto" class="active">ist Netto</button><button data-v="brutto">ist Brutto</button></div></div>
        <table class="simple" id="mr"></table></div>
      <div class="card stack"><h3>🏷️ Rabatt</h3>
        <label class="field"><span>Preis in €</span><input type="text" inputmode="decimal" id="r1" value="59.99"></label>
        <label class="field"><span>Rabatt in %</span><input type="text" inputmode="decimal" id="r2" value="20"></label>
        <table class="simple" id="rr"></table></div>
      <div class="card stack"><h3>🍽️ Rechnung teilen</h3>
        <label class="field"><span>Rechnungsbetrag in €</span><input type="text" inputmode="decimal" id="t1" value="84.50"></label>
        <div class="grid two"><label class="field"><span>Trinkgeld %</span><input type="text" inputmode="decimal" id="t2" value="10"></label>
        <label class="field"><span>Personen</span><input type="number" id="t3" value="3" min="1"></label></div>
        <table class="simple" id="tr"></table></div>
      <div class="card stack"><h3>📏 Einheiten</h3>
        <div class="row"><input type="text" inputmode="decimal" id="u1" value="1" style="width:100px"><select id="u2" style="flex:1"></select></div>
        <table class="simple" id="ur"></table></div>
      <div class="card stack"><h3>📆 Datum</h3>
        <div class="grid two"><label class="field"><span>Von</span><input type="date" id="d1"></label><label class="field"><span>Bis</span><input type="date" id="d2"></label></div>
        <table class="simple" id="dr"></table>
        <hr><div class="row"><input type="date" id="d3"> + <input type="number" id="d4" value="30" style="width:80px"> Tage</div>
        <div class="kpi" id="dr2" style="font-size:1.1rem"></div></div>
    </div>`;
    const $ = s => el.querySelector(s);
    const UNITS = {
      'km → Meilen': [['Meilen', 0.621371]], 'Meilen → km': [['km', 1.609344]],
      'kg → Pfund (lb)': [['lb', 2.20462]], 'Pfund (lb) → kg': [['kg', 0.453592]],
      '°C → °F': [['°F', 'c2f']], '°F → °C': [['°C', 'f2c']],
      'cm → Zoll': [['Zoll', 0.393701]], 'Zoll → cm': [['cm', 2.54]],
      'Liter → Gallonen (US)': [['gal', 0.264172]], 'm² → ft²': [['ft²', 10.7639]],
      'MB → GB / KB': [['GB', 1 / 1024], ['KB', 1024]],
      'Minuten → Std./Sek.': [['Stunden', 1 / 60], ['Sekunden', 60]],
      'Tassen → ml (Backen)': [['ml', 240]], 'EL → ml': [['ml', 15]], 'TL → ml': [['ml', 5]]
    };
    $('#u2').innerHTML = Object.keys(UNITS).map(k => `<option>${k}</option>`).join('');
    const seg = id => $('#' + id + ' .active').dataset.v;
    ['mw', 'mt'].forEach(id => $('#' + id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('#' + id).querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b)); calc(); }));
    const today = new Date().toISOString().slice(0, 10);
    $('#d1').value = today; $('#d3').value = today;
    const xmas = new Date().getFullYear() + '-12-24';
    $('#d2').value = xmas >= today ? xmas : (new Date().getFullYear() + 1) + '-12-24';

    function calc() {
      $('#pr1').textContent = num(n('p1') / 100 * n('p2'));
      $('#pr2').textContent = num(n('p3') / n('p4') * 100) + ' %';
      const ch = (n('p6') - n('p5')) / n('p5') * 100;
      $('#pr3').textContent = (ch > 0 ? '+' : '') + num(ch) + ' %';

      const v = n('m1'), rate = +seg('mw') / 100, isNet = seg('mt') === 'netto';
      const net = isNet ? v : v / (1 + rate), gross = isNet ? v * (1 + rate) : v;
      $('#mr').innerHTML = `<tr><td>Netto</td><td class="num">${eur(net)}</td></tr><tr><td>MwSt. ${seg('mw')} %</td><td class="num">${eur(gross - net)}</td></tr><tr><td><b>Brutto</b></td><td class="num"><b>${eur(gross)}</b></td></tr>`;

      const p = n('r1'), r = n('r2');
      $('#rr').innerHTML = `<tr><td>Ersparnis</td><td class="num">${eur(p * r / 100)}</td></tr><tr><td><b>Neuer Preis</b></td><td class="num"><b>${eur(p * (1 - r / 100))}</b></td></tr>`;

      const b = n('t1'), tip = b * n('t2') / 100, ppl = Math.max(1, Math.round(n('t3')) || 1);
      $('#tr').innerHTML = `<tr><td>Trinkgeld</td><td class="num">${eur(tip)}</td></tr><tr><td>Gesamt</td><td class="num">${eur(b + tip)}</td></tr><tr><td><b>Pro Person</b></td><td class="num"><b>${eur((b + tip) / ppl)}</b></td></tr>`;

      const uv = n('u1');
      $('#ur').innerHTML = UNITS[$('#u2').value].map(([name, f]) => {
        const r = f === 'c2f' ? uv * 9 / 5 + 32 : f === 'f2c' ? (uv - 32) * 5 / 9 : uv * f;
        return `<tr><td>${name}</td><td class="num"><b>${num(r)}</b></td></tr>`;
      }).join('');

      const d1 = new Date($('#d1').value), d2 = new Date($('#d2').value);
      if (!isNaN(d1) && !isNaN(d2)) {
        const days = Math.round((d2 - d1) / 864e5);
        let wd = 0; const s = days >= 0 ? 1 : -1;
        for (let i = 0; i !== days && Math.abs(i) < 4000; i += s) { const d = new Date(d1); d.setDate(d.getDate() + i); const k = d.getDay(); if (k && k !== 6) wd++; }
        $('#dr').innerHTML = `<tr><td>Tage</td><td class="num"><b>${days}</b></td></tr><tr><td>Wochen</td><td class="num">${num(days / 7)}</td></tr><tr><td>Werktage (Mo–Fr)</td><td class="num">${wd}</td></tr>`;
      }
      const d3 = new Date($('#d3').value);
      if (!isNaN(d3)) { d3.setDate(d3.getDate() + (+$('#d4').value || 0)); $('#dr2').textContent = '= ' + d3.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
    }
    el.addEventListener('input', calc);
    calc();
  }
});
