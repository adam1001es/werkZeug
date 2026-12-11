/* Sticker-Maker: Hintergrund entfernen, weißer Rand, Text – als PNG/WebP (WhatsApp 512×512) */
W.register({
  id: 'sticker', cat: 'create', ico: '🏷️', name: 'Sticker-Maker',
  desc: 'Aus Fotos oder Emojis Sticker machen: Hintergrund weg, weißer Rand, Text – WhatsApp-Format.',
  keywords: 'sticker freistellen hintergrund entfernen whatsapp telegram webp png ausschneiden emoji',
  render(el) {
    el.innerHTML = `
    <div class="studio">
      <div class="studio-stage card">
        <div class="stage-wrap" style="cursor:crosshair"><canvas id="out" width="512" height="512"></canvas></div>
      </div>
      <div class="studio-side">
        <div class="card stack">
        <div class="seg" id="src"><button data-v="photo" class="active">Aus Foto</button><button data-v="emoji">Aus Emoji / Text</button></div>
        <div id="drop"></div>
        <small class="muted" id="hint"></small>
        <div class="row">
          <button class="btn" id="png" data-quick="⬇" data-qtitle="PNG speichern" type="button">⬇ PNG</button>
          <button class="btn ghost" id="webp" type="button">⬇ WebP (WhatsApp)</button>
          <button class="btn soft" id="keep" data-quick="★" data-qtitle="Zu meinen Stickern" type="button">＋ Zu meinen Stickern</button>
        </div>
        </div>
        <div class="card stack" id="photoOpts"><h3>Hintergrund entfernen</h3>
          <div class="seg" id="rm"><button data-v="none" class="active">Aus</button><button data-v="auto">Automatisch</button><button data-v="tap">Antippen</button></div>
          <label class="field"><span>Toleranz: <b id="tolV">40</b></span><input type="range" id="tol" min="5" max="120" value="40"></label>
          <button class="btn ghost small" id="reset" type="button">Zurücksetzen</button>
        </div>
        <div class="card stack" id="emojiOpts" hidden><h3>Emoji / Text</h3>
          <div id="emojis" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(38px,1fr));gap:.15rem;font-size:1.5rem;max-height:200px;overflow-y:auto"></div>
          <input type="text" id="etext" placeholder="oder eigener Text, z. B. LOL">
        </div>
        <div class="card stack"><h3>Form & Rand</h3>
          <label class="field"><span>Form</span><select id="shape"><option value="free">Frei</option><option value="circle">Kreis</option><option value="round">Abgerundet</option></select></label>
          <div class="row"><label class="field" style="flex:1"><span>Rand</span><input type="range" id="ol" min="0" max="30" value="12"></label><label class="field"><span>Farbe</span><input type="color" id="olc" value="#ffffff"></label></div>
          <label class="row"><input type="checkbox" id="shadow" checked> Schatten</label>
        </div>
        <div class="card stack"><h3>Beschriftung</h3>
          <input type="text" id="cap" placeholder="Text unter dem Sticker (optional)">
          <div class="row"><label class="field" style="flex:1"><span>Schrift</span><select id="cfont">${W.FONTS.map((f, i) => `<option value="${i}" ${i === 1 ? 'selected' : ''}>${f[0]}</option>`).join('')}</select></label><label class="field"><span>Farbe</span><input type="color" id="cc" value="#111111"></label></div>
        </div>
        <div class="card"><h3>Meine Sticker</h3><div id="mine"></div><small class="muted">Stehen im Design- und Video-Studio unter „＋ Sticker“ bereit.</small></div>
      </div>
    </div>`;
    const $ = s => el.querySelector(s);
    const out = $('#out'), octx = out.getContext('2d');
    const work = document.createElement('canvas'), wctx = work.getContext('2d', { willReadFrequently: true });
    let mode = 'photo', rm = 'none', orig = null, emoji = '😎';

    function setMode(m) {
      mode = m;
      $('#src').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.v === m));
      $('#photoOpts').hidden = m !== 'photo'; $('#emojiOpts').hidden = m !== 'emoji'; $('#drop').hidden = m !== 'photo';
      load();
    }
    $('#src').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.v); });
    $('#emojis').innerHTML = W.EMOJIS.map(e => `<button type="button" data-e="${e}" style="border:0;background:transparent;cursor:pointer">${e}</button>`).join('');
    $('#emojis').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (b) { emoji = b.dataset.e; $('#etext').value = ''; load(); } });
    $('#etext').addEventListener('input', load);

    W.dropzone($('#drop'), 'image/*', async files => {
      try { orig = await W.loadImage(files[0]); rm = 'none'; segUi(); load(); } catch (e) { W.toast(e.message); }
    }, '📷 Foto wählen');

    // Arbeitsfläche mit Quellbild füllen
    function load() {
      if (mode === 'photo') {
        if (!orig) { work.width = work.height = 1; draw(); return; }
        const s = Math.min(1, 800 / Math.max(orig.naturalWidth, orig.naturalHeight));
        work.width = Math.round(orig.naturalWidth * s); work.height = Math.round(orig.naturalHeight * s);
        wctx.clearRect(0, 0, work.width, work.height);
        wctx.drawImage(orig, 0, 0, work.width, work.height);
        if (rm === 'auto') autoRemove();
      } else {
        work.width = work.height = 600; wctx.clearRect(0, 0, 600, 600);
        const t = $('#etext').value.trim();
        wctx.textAlign = 'center'; wctx.textBaseline = 'middle';
        if (t) {
          const f = W.FONTS[1]; let size = 260;
          wctx.font = `${f[2]} ${size}px ${f[1]}`;
          while (wctx.measureText(t).width > 560 && size > 40) { size -= 10; wctx.font = `${f[2]} ${size}px ${f[1]}`; }
          wctx.fillStyle = $('#cc').value; wctx.fillText(t, 300, 310);
        } else {
          wctx.font = '440px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
          wctx.fillText(emoji, 300, 330);
        }
      }
      draw();
    }
    // Flood-Fill: entfernt zusammenhängende Pixel ähnlicher Farbe
    function flood(seeds, ref) {
      const w = work.width, h = work.height, img = wctx.getImageData(0, 0, w, h), d = img.data;
      const tol = (+$('#tol').value) ** 2 * 3, seen = new Uint8Array(w * h), stack = [];
      for (const s of seeds) stack.push(s);
      while (stack.length) {
        const p = stack.pop();
        if (seen[p]) continue; seen[p] = 1;
        const i = p * 4;
        if (d[i + 3] === 0) { /* schon entfernt: weiterlaufen */ }
        else {
          const dr = d[i] - ref[0], dg = d[i + 1] - ref[1], db = d[i + 2] - ref[2];
          if (dr * dr + dg * dg + db * db > tol) continue;
          d[i + 3] = 0;
        }
        const x = p % w, y = (p / w) | 0;
        if (x > 0) stack.push(p - 1); if (x < w - 1) stack.push(p + 1);
        if (y > 0) stack.push(p - w); if (y < h - 1) stack.push(p + w);
      }
      // Kanten weicher: halbtransparente Pixel neben entfernten
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const p = y * w + x, i = p * 4;
        if (d[i + 3] && (!d[i - 1] || !d[i + 7] || !d[i - w * 4 + 3] || !d[i + w * 4 + 3])) d[i + 3] = Math.min(d[i + 3], 140);
      }
      wctx.putImageData(img, 0, 0);
    }
    function autoRemove() {
      const w = work.width, h = work.height, d = wctx.getImageData(0, 0, w, h).data;
      const seeds = [], sum = [0, 0, 0]; let n = 0;
      const add = p => { seeds.push(p); sum[0] += d[p * 4]; sum[1] += d[p * 4 + 1]; sum[2] += d[p * 4 + 2]; n++; };
      for (let x = 0; x < w; x += 2) { add(x); add((h - 1) * w + x); }
      for (let y = 0; y < h; y += 2) { add(y * w); add(y * w + w - 1); }
      const ref = sum.map(v => v / n);
      const tol = (+$('#tol').value) ** 2 * 3;
      flood(seeds.filter(p => { const i = p * 4, a = d[i] - ref[0], b = d[i + 1] - ref[1], c = d[i + 2] - ref[2]; return a * a + b * b + c * c <= tol; }), ref);
    }
    // Ausgabe 512×512 mit Form, Rand, Schatten, Beschriftung
    function trimmed() {
      const w = work.width, h = work.height; if (w < 2) return null;
      const d = wctx.getImageData(0, 0, w, h).data;
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) return null;
      return [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
    }
    function draw() {
      octx.clearRect(0, 0, 512, 512);
      const box = trimmed();
      if (!box) { $('#hint').textContent = mode === 'photo' ? 'Wähle ein Foto.' : ''; return; }
      const cap = $('#cap').value.trim(), ol = +$('#ol').value, shape = $('#shape').value;
      const capH = cap ? 90 : 0, pad = 16 + ol;
      const availW = 512 - pad * 2, availH = 512 - pad * 2 - capH;
      let [bx, by, bw, bh] = box;
      if (shape !== 'free') { const s = Math.min(bw, bh); bx += (bw - s) / 2; by += (bh - s) / 2; bw = bh = s; }
      const k = Math.min(availW / bw, availH / bh), dw = bw * k, dh = bh * k;
      const dx = (512 - dw) / 2, dy = pad + (availH - dh) / 2;
      // Motiv auf eigene Ebene
      const layer = document.createElement('canvas'); layer.width = layer.height = 512;
      const lc = layer.getContext('2d');
      lc.save();
      if (shape !== 'free') { lc.beginPath(); if (shape === 'circle') lc.arc(dx + dw / 2, dy + dh / 2, dw / 2, 0, Math.PI * 2); else W.roundRect(lc, dx, dy, dw, dh, dw * .18); lc.clip(); }
      lc.drawImage(work, bx, by, bw, bh, dx, dy, dw, dh);
      lc.restore();
      if (cap) {
        const f = W.FONTS[+$('#cfont').value];
        let size = 72; lc.font = `${f[2]} ${size}px ${f[1]}`;
        while (lc.measureText(cap).width > 470 && size > 24) { size -= 4; lc.font = `${f[2]} ${size}px ${f[1]}`; }
        lc.save(); lc.textAlign = 'center'; lc.textBaseline = 'middle';
        lc.fillStyle = $('#cc').value; lc.fillText(cap, 256, 512 - pad - capH / 2 + 6);
        lc.restore();
      }
      // Silhouette für Rand
      if (ol > 0) {
        const sil = document.createElement('canvas'); sil.width = sil.height = 512;
        const sc = sil.getContext('2d');
        sc.drawImage(layer, 0, 0); sc.globalCompositeOperation = 'source-in'; sc.fillStyle = $('#olc').value; sc.fillRect(0, 0, 512, 512);
        if ($('#shadow').checked) { octx.save(); octx.shadowColor = 'rgba(0,0,0,.35)'; octx.shadowBlur = 14; octx.shadowOffsetY = 6; }
        const steps = 32;
        for (let i = 0; i < steps; i++) { const a = i / steps * Math.PI * 2; octx.drawImage(sil, Math.cos(a) * ol, Math.sin(a) * ol); }
        if ($('#shadow').checked) octx.restore();
        for (let i = 0; i < steps; i++) { const a = i / steps * Math.PI * 2; octx.drawImage(sil, Math.cos(a) * ol * .5, Math.sin(a) * ol * .5); }
      } else if ($('#shadow').checked) { octx.shadowColor = 'rgba(0,0,0,.35)'; octx.shadowBlur = 14; octx.shadowOffsetY = 6; }
      octx.drawImage(layer, 0, 0);
      octx.shadowColor = 'transparent';
      $('#hint').textContent = mode === 'photo' && rm === 'tap' ? 'Tippe im Bild auf Flächen, die verschwinden sollen.' : '';
    }
    function segUi() { $('#rm').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.v === rm)); }
    $('#rm').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; rm = b.dataset.v; segUi(); load(); });
    $('#tol').addEventListener('input', e => { $('#tolV').textContent = e.target.value; if (rm === 'auto') load(); });
    $('#reset').addEventListener('click', () => { rm = 'none'; segUi(); load(); });
    out.addEventListener('click', e => {
      if (mode !== 'photo' || rm !== 'tap' || !orig) return;
      // Klickpunkt im Sticker → Punkt im Arbeitsbild zurückrechnen
      const r = out.getBoundingClientRect(), px = (e.clientX - r.left) * 512 / r.width, py = (e.clientY - r.top) * 512 / r.height;
      const box = trimmed(); if (!box) return;
      const cap = $('#cap').value.trim(), ol = +$('#ol').value, pad = 16 + ol, capH = cap ? 90 : 0;
      let [bx, by, bw, bh] = box; const shape = $('#shape').value;
      if (shape !== 'free') { const s = Math.min(bw, bh); bx += (bw - s) / 2; by += (bh - s) / 2; bw = bh = s; }
      const availW = 512 - pad * 2, availH = 512 - pad * 2 - capH, k = Math.min(availW / bw, availH / bh);
      const dx = (512 - bw * k) / 2, dy = pad + (availH - bh * k) / 2;
      const wx = Math.floor(bx + (px - dx) / k), wy = Math.floor(by + (py - dy) / k);
      if (wx < 0 || wy < 0 || wx >= work.width || wy >= work.height) return;
      const d = wctx.getImageData(wx, wy, 1, 1).data;
      flood([wy * work.width + wx], [d[0], d[1], d[2]]);
      draw();
    });
    ['shape', 'ol', 'olc', 'shadow', 'cap', 'cfont', 'cc'].forEach(id => $('#' + id).addEventListener('input', () => { if (id === 'cc' && mode === 'emoji') load(); else draw(); }));

    const name = () => 'sticker-' + Date.now();
    $('#png').addEventListener('click', () => out.toBlob(b => W.download(b, name() + '.png'), 'image/png'));
    $('#webp').addEventListener('click', () => out.toBlob(b => {
      if (!b || b.type !== 'image/webp') { W.toast('Dein Browser kann kein WebP erzeugen – nimm PNG.'); return; }
      W.download(b, name() + '.webp');
    }, 'image/webp', .8));
    function drawMine() {
      const m = W.myStickers();
      $('#mine').innerHTML = m.length ? `<div style="display:flex;gap:.35rem;flex-wrap:wrap">${m.map((s, i) => `<div style="position:relative"><img src="${s}" style="width:64px;height:64px;object-fit:contain;background:var(--panel-2);border-radius:8px"><button type="button" data-del="${i}" style="position:absolute;top:-6px;right:-6px;border:0;border-radius:50%;width:20px;height:20px;cursor:pointer;background:var(--bad);color:#fff;font-size:11px">✕</button></div>`).join('')}</div>` : '<small class="muted">Noch keine.</small>';
    }
    $('#mine').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (!b) return; const m = W.myStickers(); m.splice(+b.dataset.del, 1); W.save('stickers', m); drawMine(); });
    $('#keep').addEventListener('click', () => {
      const c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(out, 0, 0, 256, 256);
      let url = c.toDataURL('image/webp', .85); if (!url.startsWith('data:image/webp')) url = c.toDataURL('image/png');
      W.addSticker(url); drawMine(); W.toast('Gespeichert ✔');
    });
    drawMine();
    W.loadFonts().then(() => setMode('photo'));
  }
});
