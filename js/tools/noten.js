/* Notenrechner: Notenschlüssel aus Punkten + Durchschnitt */
W.register({
  id: 'noten', cat: 'schule', ico: '📊', name: 'Notenrechner',
  desc: 'Notenschlüssel aus Punkten erstellen, Noten nachschlagen & Durchschnitt berechnen.',
  keywords: 'noten notenschlüssel punkte prozent durchschnitt klassenarbeit test schule ihk',
  render(el) {
    const SCALES = {
      'Standard (50 % = 4)': [[87.5, 1], [75, 2], [62.5, 3], [50, 4], [25, 5], [0, 6]],
      'IHK (Prozent)': [[92, 1], [81, 2], [67, 3], [50, 4], [30, 5], [0, 6]],
      'Streng (60 % = 4)': [[92, 1], [80, 2], [70, 3], [60, 4], [30, 5], [0, 6]],
      'Grundschule mild (45 % = 4)': [[90, 1], [77, 2], [62, 3], [45, 4], [20, 5], [0, 6]]
    };
    const st = W.load('noten', { max: 50, scale: 'Standard (50 % = 4)', step: 0.5, tend: false, grades: '' });
    el.innerHTML = `
    <div class="grid two">
      <div class="card stack">
        <h3>Notenschlüssel</h3>
        <div class="grid three">
          <label class="field"><span>Max. Punkte</span><input type="number" id="max" min="1" step="0.5" value="${st.max}"></label>
          <label class="field"><span>Schritte</span><select id="step"><option value="1">ganze Punkte</option><option value="0.5">halbe Punkte</option></select></label>
          <label class="field"><span>Maßstab</span><select id="scale">${Object.keys(SCALES).map(k => `<option ${k === st.scale ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
        </div>
        <label class="row"><input type="checkbox" id="tend" ${st.tend ? 'checked' : ''}> Mit Tendenzen (1+, 1, 1-, …)</label>
        <table class="simple" id="tbl"></table>
        <div class="row"><button class="btn ghost small" id="cp" type="button">📋 Kopieren</button><button class="btn ghost small" id="pr" type="button">🖨 Drucken</button></div>
      </div>
      <div class="stack">
        <div class="card stack">
          <h3>Schnell nachschlagen</h3>
          <div class="row"><input type="number" id="pts" placeholder="Erreichte Punkte" step="0.5" style="flex:1"><span class="kpi" id="res">–</span></div>
        </div>
        <div class="card stack">
          <h3>Durchschnitt</h3>
          <label class="field"><span>Noten (mit Leerzeichen oder Komma getrennt; Gewichtung mit x, z. B. 2x3 = zwei Dreien)</span><textarea id="gr" rows="3" style="min-height:70px" placeholder="1 2 2 3 4 2x3">${W.esc(st.grades)}</textarea></label>
          <div class="kpis" id="avg"></div>
          <div id="dist"></div>
        </div>
      </div>
    </div>`;
    const $ = s => el.querySelector(s);
    $('#step').value = String(st.step);
    function rows() {
      const max = Math.max(1, +$('#max').value || 1), step = +$('#step').value, sc = SCALES[$('#scale').value];
      const roundUp = v => Math.ceil(v / step - 1e-9) * step || 0;
      // Schwellen absteigend: [Note, ab Prozent]
      const th = [];
      sc.forEach(([p, g], i) => {
        if (!$('#tend').checked || g === 6) { th.push([String(g), p]); return; }
        const top = i === 0 ? 100 : sc[i - 1][0], span = (top - p) / 3;
        th.push([g + '+', p + 2 * span], [String(g), p + span], [g + '-', p]);
      });
      const out = [];
      th.forEach(([g, p], i) => {
        const from = roundUp(max * p / 100), to = i === 0 ? max : out[out.length - 1].from - step;
        if (to >= from) out.push({ g, from, to, p });
      });
      return out;
    }
    const fmt = v => (Math.round(v * 2) / 2).toLocaleString('de-DE');
    function draw() {
      st.max = +$('#max').value; st.step = +$('#step').value; st.scale = $('#scale').value; st.tend = $('#tend').checked; W.save('noten', st);
      const r = rows();
      $('#tbl').innerHTML = `<tr><th>Note</th><th class="num">Punkte</th><th class="num">ab %</th></tr>` +
        r.map(x => `<tr><td><b>${x.g}</b></td><td class="num">${fmt(x.from)} – ${fmt(x.to)}</td><td class="num">${Math.round(x.p)} %</td></tr>`).join('');
      look();
    }
    function look() {
      const v = $('#pts').value;
      if (v === '') { $('#res').textContent = '–'; return; }
      const hit = rows().find(x => +v >= x.from);
      $('#res').textContent = hit ? `Note ${hit.g} (${Math.round(+v / Math.max(1, +$('#max').value) * 100)} %)` : '–';
    }
    function avg() {
      st.grades = $('#gr').value; W.save('noten', st);
      const list = [];
      for (const tok of st.grades.split(/[\s,;]+/).filter(Boolean)) {
        const m = tok.match(/^(\d+)x([\d.]+)$/i);
        if (m) for (let i = 0; i < +m[1]; i++) list.push(+m[2]);
        else { const n = parseFloat(tok.replace(',', '.')); if (!isNaN(n)) list.push(n); }
      }
      if (!list.length) { $('#avg').innerHTML = ''; $('#dist').innerHTML = ''; return; }
      const sum = list.reduce((a, b) => a + b, 0), m = sum / list.length;
      const sorted = list.slice().sort((a, b) => a - b), med = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
      $('#avg').innerHTML = [['Durchschnitt', m.toFixed(2).replace('.', ',')], ['Anzahl', list.length], ['Median', String(med).replace('.', ',')], ['Beste', sorted[0]], ['Schlechteste', sorted[sorted.length - 1]]].map(([k, v]) => `<div><small class="muted">${k}</small><span class="kpi" style="font-size:1.2rem">${v}</span></div>`).join('');
      const cnt = [1, 2, 3, 4, 5, 6].map(g => list.filter(x => Math.round(x) === g).length), mx = Math.max(...cnt, 1);
      $('#dist').innerHTML = `<div style="display:flex;gap:.4rem;align-items:flex-end;height:110px;margin-top:.8rem">${cnt.map((c, i) => `<div style="flex:1;text-align:center"><div style="height:${c / mx * 80}px;background:var(--accent);border-radius:6px 6px 0 0;min-height:2px"></div><small>${i + 1}<br><b>${c}</b></small></div>`).join('')}</div>`;
    }
    ['max', 'step', 'scale', 'tend'].forEach(id => $('#' + id).addEventListener('input', draw));
    $('#pts').addEventListener('input', look);
    $('#gr').addEventListener('input', avg);
    $('#cp').addEventListener('click', () => W.copy(rows().map(x => `Note ${x.g}: ${fmt(x.from)}–${fmt(x.to)} P.`).join('\n')));
    $('#pr').addEventListener('click', () => {
      const w = window.open('', '_blank'); if (!w) return;
      w.document.write(`<title>Notenschlüssel</title><body style="font:15px system-ui;padding:2rem"><h2>Notenschlüssel – ${st.max} Punkte</h2><table border="1" cellpadding="6" style="border-collapse:collapse">${$('#tbl').innerHTML}</table></body>`);
      w.document.close(); w.print();
    });
    draw(); avg();
  }
});
