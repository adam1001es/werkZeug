/* Farbpaletten-Generator + Kontrastprüfer */
W.register({
  id: 'farben', cat: 'social', ico: '🎨', name: 'Farbpaletten',
  desc: 'Harmonische Farben für Feed, Thumbnails & Arbeitsblätter – mit Kontrast-Check.',
  keywords: 'farben palette farbe hex design kontrast branding feed',
  render(el) {
    const st = W.load('farben', { cols: ['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51'], locked: [false, false, false, false, false], mode: 'Zufällig harmonisch' });
    const MODES = ['Zufällig harmonisch', 'Analog', 'Komplementär', 'Triade', 'Pastell', 'Monochrom', 'Erdtöne', 'Neon'];
    el.innerHTML = `
    <div class="card stack">
      <div class="row"><select id="mode" style="width:auto">${MODES.map(m => `<option ${m === st.mode ? 'selected' : ''}>${m}</option>`).join('')}</select>
        <button class="btn" id="gen" type="button">🎲 Neue Palette (Leertaste)</button><span class="spacer"></span>
        <button class="btn ghost small" id="cpAll" type="button">📋 Alle Hex-Codes</button><button class="btn ghost small" id="css" type="button">📋 CSS</button><button class="btn ghost small" id="png" type="button">⬇ PNG</button></div>
      <div class="swatches" id="sw"></div>
      <small class="muted">Klick auf eine Farbe = Hex-Code kopieren · 🔒 = Farbe behalten</small>
    </div>
    <div class="grid two" style="margin-top:1rem">
      <div class="card stack"><h3>Kontrast prüfen</h3>
        <div class="row"><label class="field"><span>Text</span><input type="color" id="fg" value="#ffffff"></label><label class="field"><span>Hintergrund</span><input type="color" id="bg" value="#264653"></label><button class="btn ghost small" id="swap" type="button">⇄</button></div>
        <div id="sample" style="border-radius:12px;padding:1.2rem;font-size:1.3rem;font-weight:700">Gut lesbar? Aa 123</div>
        <div id="cr"></div></div>
      <div class="card stack"><h3>Gespeicherte Paletten</h3><button class="btn soft small" id="keep" type="button">⭐ Aktuelle speichern</button><div id="saved"></div></div>
    </div>`;
    const $ = s => el.querySelector(s);
    const save = () => W.save('farben', st);
    const hsl = (h, s, l) => {
      s /= 100; l /= 100;
      const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
      const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
      return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
    };
    const R = (a, b) => a + Math.random() * (b - a);
    function generate() {
      const base = R(0, 360), m = $('#mode').value;
      const make = i => {
        switch (m) {
          case 'Analog': return hsl((base + i * 25) % 360, R(45, 75), R(35, 70));
          case 'Komplementär': return hsl((base + (i % 2) * 180) % 360, R(45, 80), [25, 45, 60, 75, 88][i]);
          case 'Triade': return hsl((base + (i % 3) * 120) % 360, R(50, 80), R(35, 65));
          case 'Pastell': return hsl((base + i * 60) % 360, R(55, 80), R(78, 88));
          case 'Monochrom': return hsl(base, R(40, 70), 15 + i * 17);
          case 'Erdtöne': return hsl(R(15, 50), R(25, 55), R(25, 70));
          case 'Neon': return hsl((base + i * 72) % 360, 100, R(50, 60));
          default: return hsl((base + [0, 30, 160, 190, 330][i]) % 360, R(40, 75), [22, 40, 58, 72, 88][i] + R(-5, 5));
        }
      };
      st.cols = st.cols.map((c, i) => st.locked[i] ? c : make(i));
      st.mode = m; save(); draw();
    }
    const lum = hex => {
      const v = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4));
      return .2126 * v[0] + .7152 * v[1] + .0722 * v[2];
    };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    function draw() {
      $('#sw').innerHTML = st.cols.map((c, i) => `<div class="swatch" data-i="${i}" style="background:${c}"><button class="lock" data-l="${i}" type="button">${st.locked[i] ? '🔒' : '🔓'}</button><span>${c.toUpperCase()}</span></div>`).join('');
      const saved = W.load('farben:saved', []);
      $('#saved').innerHTML = saved.length ? saved.map((p, i) => `<div class="row" style="margin-bottom:.4rem"><div style="display:flex;flex:1;height:32px;border-radius:8px;overflow:hidden;cursor:pointer" data-load="${i}">${p.map(c => `<div style="flex:1;background:${c}"></div>`).join('')}</div><button class="btn danger small" data-del="${i}" type="button">✕</button></div>`).join('') : '<small class="muted">Noch keine gespeichert.</small>';
      contrast();
    }
    function contrast() {
      const f = $('#fg').value, b = $('#bg').value, r = ratio(f, b);
      $('#sample').style.cssText += `;color:${f};background:${b}`;
      const ok = (v, t) => v >= t ? '✅' : '❌';
      $('#cr').innerHTML = `<div class="kpi">${r.toFixed(2)} : 1</div><small>${ok(r, 4.5)} Normaler Text (mind. 4,5) · ${ok(r, 3)} Große Schrift (mind. 3)</small>`;
    }
    $('#sw').addEventListener('click', e => {
      const l = e.target.closest('[data-l]');
      if (l) { const i = +l.dataset.l; st.locked[i] = !st.locked[i]; save(); draw(); return; }
      const s = e.target.closest('.swatch'); if (s) { const c = st.cols[+s.dataset.i]; W.copy(c.toUpperCase()); $('#bg').value = c; contrast(); }
    });
    $('#gen').addEventListener('click', generate);
    $('#mode').addEventListener('change', generate);
    $('#cpAll').addEventListener('click', () => W.copy(st.cols.join(', ').toUpperCase()));
    $('#css').addEventListener('click', () => W.copy(':root {\n' + st.cols.map((c, i) => `  --farbe-${i + 1}: ${c};`).join('\n') + '\n}'));
    $('#png').addEventListener('click', () => {
      const c = document.createElement('canvas'); c.width = 1000; c.height = 400; const x = c.getContext('2d');
      st.cols.forEach((col, i) => { x.fillStyle = col; x.fillRect(i * 200, 0, 200, 400); x.fillStyle = lum(col) > .4 ? '#000' : '#fff'; x.font = 'bold 24px monospace'; x.textAlign = 'center'; x.fillText(col.toUpperCase(), i * 200 + 100, 370); });
      c.toBlob(b => W.download(b, 'farbpalette.png'));
    });
    $('#fg').addEventListener('input', contrast); $('#bg').addEventListener('input', contrast);
    $('#swap').addEventListener('click', () => { const t = $('#fg').value; $('#fg').value = $('#bg').value; $('#bg').value = t; contrast(); });
    $('#keep').addEventListener('click', () => { const s = W.load('farben:saved', []); s.unshift(st.cols.slice()); W.save('farben:saved', s.slice(0, 30)); draw(); });
    $('#saved').addEventListener('click', e => {
      const ld = e.target.closest('[data-load]'), dl = e.target.closest('[data-del]'), s = W.load('farben:saved', []);
      if (ld) { st.cols = s[+ld.dataset.load].slice(); save(); draw(); }
      if (dl) { s.splice(+dl.dataset.del, 1); W.save('farben:saved', s); draw(); }
    });
    const onKey = e => { if (e.code === 'Space' && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName)) { e.preventDefault(); generate(); } };
    document.addEventListener('keydown', onKey);
    draw();
    return () => document.removeEventListener('keydown', onKey);
  }
});
