/* Collage: mehrere Fotos in einem Layout, alle Social-Media-Formate */
W.register({
  id: 'collage', cat: 'create', ico: '🧩', name: 'Collage',
  desc: 'Mehrere Fotos in einem Bild: Raster, Vorher/Nachher, Story-Layouts.',
  keywords: 'collage fotos raster vorher nachher layout mehrere bilder grid',
  render(el) {
    // Layouts in Einheiten 0..1: [x, y, w, h]
    const LAYOUTS = {
      'Nebeneinander': [[0, 0, .5, 1], [.5, 0, .5, 1]],
      'Übereinander': [[0, 0, 1, .5], [0, .5, 1, .5]],
      '1 groß + 2': [[0, 0, .62, 1], [.62, 0, .38, .5], [.62, .5, .38, .5]],
      '1 oben + 2': [[0, 0, 1, .55], [0, .55, .5, .45], [.5, .55, .5, .45]],
      '3 Spalten': [[0, 0, 1 / 3, 1], [1 / 3, 0, 1 / 3, 1], [2 / 3, 0, 1 / 3, 1]],
      '3 Zeilen': [[0, 0, 1, 1 / 3], [0, 1 / 3, 1, 1 / 3], [0, 2 / 3, 1, 1 / 3]],
      '2 × 2': [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]],
      '1 groß + 3': [[0, 0, 1, .6], [0, .6, 1 / 3, .4], [1 / 3, .6, 1 / 3, .4], [2 / 3, .6, 1 / 3, .4]],
      '2 × 3': [[0, 0, .5, 1 / 3], [.5, 0, .5, 1 / 3], [0, 1 / 3, .5, 1 / 3], [.5, 1 / 3, .5, 1 / 3], [0, 2 / 3, .5, 1 / 3], [.5, 2 / 3, .5, 1 / 3]],
      '3 × 3': Array.from({ length: 9 }, (_, i) => [(i % 3) / 3, Math.floor(i / 3) / 3, 1 / 3, 1 / 3])
    };
    el.innerHTML = `
    <div class="studio">
      <div class="studio-stage card">
        <div class="stage-wrap"><canvas id="cv"></canvas></div>
      </div>
      <div class="studio-side">
        <div class="card stack">
        <small class="muted">Feld antippen = Foto wählen · ziehen = Ausschnitt verschieben</small>
        <div class="row"><select id="type" style="width:auto"><option value="image/jpeg">JPG</option><option value="image/png">PNG</option></select><button class="btn" id="save" data-quick="⬇" data-qtitle="Speichern" type="button">⬇ Speichern</button></div>
        </div>
        <div class="card stack"><h3>Layout</h3>
          <div id="lay" style="display:grid;grid-template-columns:repeat(5,1fr);gap:.4rem"></div>
          <label class="field"><span>Format</span><select id="fmt">${W.FORMATS.map((f, i) => `<option value="${i}">${f.name} · ${f.ratio}</option>`).join('')}</select></label>
        </div>
        <div class="card stack"><h3>Gestaltung</h3>
          <label class="field"><span>Abstand</span><input type="range" id="gap" min="0" max="60" value="16"></label>
          <label class="field"><span>Ecken</span><input type="range" id="rad" min="0" max="80" value="12"></label>
          <label class="field"><span>Hintergrund</span><input type="color" id="bg" value="#ffffff"></label>
          <label class="field"><span>Zoom ausgewähltes Feld</span><input type="range" id="zoom" min="1" max="3" step="0.01" value="1"></label>
          <label class="row"><input type="checkbox" id="labels"> „Vorher / Nachher“-Beschriftung</label>
        </div>
      </div>
    </div>
    <input type="file" id="file" accept="image/*" hidden>`;
    const $ = s => el.querySelector(s);
    const cv = $('#cv'), ctx = cv.getContext('2d');
    let layout = '2 × 2', fmt = W.FORMATS[2], cells = [], sel = -1;
    const fill = () => { const n = LAYOUTS[layout].length; while (cells.length < n) cells.push({ img: null, ox: .5, oy: .5, zoom: 1 }); };

    $('#lay').innerHTML = Object.keys(LAYOUTS).map(k => `<button type="button" data-l="${k}" title="${k}" class="btn ghost" style="padding:4px;aspect-ratio:1"><svg viewBox="0 0 40 40" width="100%">${LAYOUTS[k].map(r => `<rect x="${r[0] * 40 + 1.5}" y="${r[1] * 40 + 1.5}" width="${r[2] * 40 - 3}" height="${r[3] * 40 - 3}" rx="2" fill="currentColor" opacity=".55"/>`).join('')}</svg></button>`).join('');
    function rects() {
      const g = +$('#gap').value, Wc = cv.width, Hc = cv.height;
      return LAYOUTS[layout].map(([x, y, w, h]) => [x * (Wc - g) + g, y * (Hc - g) + g, w * (Wc - g) - g, h * (Hc - g) - g]);
    }
    function draw() {
      cv.width = fmt.w; cv.height = fmt.h; fill();
      ctx.fillStyle = $('#bg').value; ctx.fillRect(0, 0, cv.width, cv.height);
      const r = +$('#rad').value;
      rects().forEach(([x, y, w, h], i) => {
        const c = cells[i];
        ctx.save(); ctx.beginPath(); W.roundRect(ctx, x, y, w, h, r); ctx.clip();
        if (c.img) {
          const iw = c.img.naturalWidth, ih = c.img.naturalHeight, s = Math.max(w / iw, h / ih) * c.zoom;
          const dw = iw * s, dh = ih * s;
          ctx.drawImage(c.img, x - (dw - w) * c.ox, y - (dh - h) * c.oy, dw, dh);
        } else {
          ctx.fillStyle = '#e5e7eb'; ctx.fillRect(x, y, w, h);
          ctx.fillStyle = '#9ca3af'; ctx.font = `600 ${Math.min(w, h) * .12}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('＋ Foto', x + w / 2, y + h / 2);
        }
        if ($('#labels').checked && i < 2) {
          const t = i === 0 ? 'VORHER' : 'NACHHER', fs = Math.min(w, h) * .09;
          ctx.font = `800 ${fs}px Montserrat, system-ui, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          const tw = ctx.measureText(t).width;
          ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); W.roundRect(ctx, x + fs * .5, y + fs * .5, tw + fs, fs * 1.5, fs * .3); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.fillText(t, x + fs, y + fs * .78);
        }
        ctx.restore();
        if (i === sel && !exporting) { ctx.save(); ctx.strokeStyle = '#4f46e5'; ctx.lineWidth = 6; ctx.setLineDash([16, 10]); ctx.beginPath(); W.roundRect(ctx, x, y, w, h, r); ctx.stroke(); ctx.restore(); }
      });
    }
    let exporting = false;
    $('#lay').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) { layout = b.dataset.l; sel = -1; draw(); } });
    $('#fmt').value = 2;
    $('#fmt').addEventListener('change', () => { fmt = W.FORMATS[+$('#fmt').value]; draw(); });
    ['gap', 'rad', 'bg', 'labels'].forEach(id => $('#' + id).addEventListener('input', draw));
    $('#zoom').addEventListener('input', e => { if (sel >= 0) { cells[sel].zoom = +e.target.value; draw(); } });

    const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    const cellAt = (x, y) => rects().findIndex(([rx, ry, w, h]) => x >= rx && x <= rx + w && y >= ry && y <= ry + h);
    let drag = null;
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', e => {
      const [x, y] = pt(e), i = cellAt(x, y); if (i < 0) return;
      cv.setPointerCapture(e.pointerId);
      sel = i; $('#zoom').value = cells[i].zoom;
      drag = { i, x, y, ox: cells[i].ox, oy: cells[i].oy, moved: false };
      draw();
    });
    cv.addEventListener('pointermove', e => {
      if (!drag) return;
      const [x, y] = pt(e), c = cells[drag.i];
      if (Math.hypot(x - drag.x, y - drag.y) > 8) drag.moved = true;
      if (!c.img || !drag.moved) return;
      const [, , w, h] = rects()[drag.i];
      c.ox = Math.min(1, Math.max(0, drag.ox - (x - drag.x) / w));
      c.oy = Math.min(1, Math.max(0, drag.oy - (y - drag.y) / h));
      draw();
    });
    cv.addEventListener('pointerup', () => { if (drag && !drag.moved) $('#file').click(); drag = null; });
    $('#file').addEventListener('change', async () => {
      const f = $('#file').files[0]; $('#file').value = '';
      if (!f || sel < 0) return;
      try { cells[sel].img = await W.loadImage(f); cells[sel].ox = cells[sel].oy = .5; draw(); } catch (e) { W.toast(e.message); }
    });
    $('#save').addEventListener('click', () => {
      exporting = true; draw();
      cv.toBlob(b => { W.download(b, `collage-${fmt.id}.${$('#type').value === 'image/png' ? 'png' : 'jpg'}`); exporting = false; draw(); }, $('#type').value, .92);
    });
    W.loadFonts().then(draw);
    draw();
  }
});
