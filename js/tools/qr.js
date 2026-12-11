/* QR-Code-Ersteller */
W.register({
  id: 'qr', cat: 'social', ico: '🔳', name: 'QR-Code-Ersteller',
  desc: 'Links, WLAN, Kontakte & Texte als QR-Code – mit Farben und Logo.',
  keywords: 'qr code generator wlan wifi vcard visitenkarte',
  render(el) {
    if (window.qrcode && qrcode.stringToBytesFuncs['UTF-8']) qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
    const st = W.load('qr', { type: 'url', fg: '#111111', bg: '#ffffff', ecc: 'M', size: 600, margin: 2 });
    let logo = null;

    el.innerHTML = `
    <div class="grid side">
      <div class="card stack">
        <div class="seg" id="types">
          <button data-t="url">Link</button><button data-t="text">Text</button><button data-t="wifi">WLAN</button>
          <button data-t="vcard">Kontakt</button><button data-t="mail">E-Mail</button><button data-t="tel">Telefon</button>
        </div>
        <div id="fields" class="stack"></div>
        <hr>
        <div class="row">
          <label class="field"><span>Vordergrund</span><input type="color" id="fg"></label>
          <label class="field"><span>Hintergrund</span><input type="color" id="bg"></label>
          <label class="field" style="flex:1"><span>Fehlerkorrektur</span>
            <select id="ecc"><option value="L">Niedrig (7 %)</option><option value="M">Mittel (15 %)</option><option value="Q">Hoch (25 %)</option><option value="H">Sehr hoch (30 %)</option></select></label>
        </div>
        <label class="field"><span>Größe: <b id="sizeV"></b> px</span><input type="range" id="size" min="200" max="2000" step="50"></label>
        <label class="field"><span>Rand: <b id="marginV"></b> Felder</span><input type="range" id="margin" min="0" max="8" step="1"></label>
        <div class="row">
          <div id="logoDrop" style="flex:1"></div>
          <button class="btn ghost small" id="logoClear" type="button" hidden>Logo entfernen</button>
        </div>
      </div>
      <div class="card stack">
        <div class="preview-box"><canvas id="cv" width="300" height="300"></canvas></div>
        <div id="info" class="muted" style="font-size:.85rem"></div>
        <div class="row">
          <button class="btn" id="png" type="button">⬇ PNG herunterladen</button>
          <button class="btn ghost" id="svg" type="button">⬇ SVG (für Druck)</button>
          <button class="btn ghost" id="cp" type="button">📋 Bild kopieren</button>
        </div>
        <p class="muted" style="font-size:.85rem">Tipp: Teste den Code immer mit dem Handy, bevor du ihn druckst. Bei Logo am besten „Sehr hoch“ wählen und starken Kontrast lassen.</p>
      </div>
    </div>`;

    const $ = s => el.querySelector(s);
    const cv = $('#cv');
    const FIELDS = {
      url: [['url', 'Adresse (URL)', 'https://', 'url']],
      text: [['text', 'Text', 'Beliebiger Text …', 'area']],
      wifi: [['ssid', 'Netzwerkname (SSID)', 'MeinWLAN'], ['pass', 'Passwort', '', 'text'], ['enc', 'Verschlüsselung', '', 'enc'], ['hidden', 'Verstecktes Netzwerk', '', 'check']],
      vcard: [['fn', 'Vorname', ''], ['ln', 'Nachname', ''], ['org', 'Firma / Schule', ''], ['title', 'Funktion', ''], ['tel', 'Telefon', '', 'tel'], ['email', 'E-Mail', '', 'email'], ['web', 'Webseite', 'https://', 'url'], ['adr', 'Adresse', 'Straße, PLZ Ort']],
      mail: [['to', 'An', 'name@beispiel.de', 'email'], ['subject', 'Betreff', ''], ['body', 'Nachricht', '', 'area']],
      tel: [['tel', 'Telefonnummer', '+49 …', 'tel']]
    };
    const vals = W.load('qr:vals', {});

    function drawFields() {
      $('#types').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.t === st.type));
      $('#fields').innerHTML = FIELDS[st.type].map(([k, label, ph, kind]) => {
        const v = W.esc(vals[st.type + '.' + k] || '');
        if (kind === 'area') return `<label class="field"><span>${label}</span><textarea data-k="${k}" placeholder="${ph}" rows="4">${v}</textarea></label>`;
        if (kind === 'enc') return `<label class="field"><span>${label}</span><select data-k="${k}">${['WPA', 'WEP', 'nopass'].map(o => `<option value="${o}" ${vals[st.type + '.' + k] === o ? 'selected' : ''}>${o === 'nopass' ? 'Keine' : o === 'WPA' ? 'WPA/WPA2/WPA3' : o}</option>`).join('')}</select></label>`;
        if (kind === 'check') return `<label class="row"><input type="checkbox" data-k="${k}" ${vals[st.type + '.' + k] ? 'checked' : ''}> ${label}</label>`;
        return `<label class="field"><span>${label}</span><input type="${kind || 'text'}" data-k="${k}" placeholder="${ph}" value="${v}"></label>`;
      }).join('');
      $('#fields').querySelectorAll('[data-k]').forEach(i => i.addEventListener('input', () => {
        vals[st.type + '.' + i.dataset.k] = i.type === 'checkbox' ? i.checked : i.value;
        W.save('qr:vals', vals); draw();
      }));
    }
    const v = k => (vals[st.type + '.' + k] || '').toString().trim();
    const wesc = s => s.replace(/([\\;,:"])/g, '\\$1');
    function payload() {
      switch (st.type) {
        case 'url': { const u = v('url'); return u && !/^[a-z]+:/i.test(u) ? 'https://' + u : u; }
        case 'text': return v('text');
        case 'wifi': return v('ssid') ? `WIFI:T:${v('enc') || 'WPA'};S:${wesc(v('ssid'))};P:${wesc(v('pass'))};${vals['wifi.hidden'] ? 'H:true;' : ''};` : '';
        case 'vcard': {
          if (!v('fn') && !v('ln') && !v('org')) return '';
          const L = ['BEGIN:VCARD', 'VERSION:3.0', `N:${v('ln')};${v('fn')};;;`, `FN:${(v('fn') + ' ' + v('ln')).trim() || v('org')}`];
          if (v('org')) L.push('ORG:' + v('org'));
          if (v('title')) L.push('TITLE:' + v('title'));
          if (v('tel')) L.push('TEL;TYPE=CELL:' + v('tel'));
          if (v('email')) L.push('EMAIL:' + v('email'));
          if (v('web')) L.push('URL:' + v('web'));
          if (v('adr')) L.push('ADR:;;' + v('adr') + ';;;;');
          L.push('END:VCARD');
          return L.join('\n');
        }
        case 'mail': {
          if (!v('to')) return '';
          const p = [];
          if (v('subject')) p.push('subject=' + encodeURIComponent(v('subject')));
          if (v('body')) p.push('body=' + encodeURIComponent(v('body')));
          return 'mailto:' + v('to') + (p.length ? '?' + p.join('&') : '');
        }
        case 'tel': return v('tel') ? 'tel:' + v('tel').replace(/[^\d+]/g, '') : '';
      }
      return '';
    }

    let qr = null;
    function make() {
      const data = payload() || 'https://';
      for (let tries = 0; tries < 2; tries++) {
        try {
          const q = qrcode(0, st.ecc);
          q.addData(data, 'Byte'); q.make();
          return q;
        } catch (e) { /* zu lang */ }
      }
      return null;
    }
    function draw() {
      qr = make();
      const ctx = cv.getContext('2d');
      if (!qr) {
        cv.width = cv.height = 300;
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 300, 300);
        ctx.fillStyle = '#c00'; ctx.font = '16px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('Text zu lang für einen QR-Code', 150, 150);
        $('#info').textContent = '';
        return;
      }
      const n = qr.getModuleCount(), m = st.margin, total = n + m * 2;
      const size = st.size, cell = size / total;
      cv.width = cv.height = size;
      ctx.fillStyle = st.bg; ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = st.fg;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) ctx.fillRect(Math.floor((c + m) * cell), Math.floor((r + m) * cell), Math.ceil(cell), Math.ceil(cell));
      }
      if (logo) {
        const ls = size * 0.22, x = (size - ls) / 2, pad = ls * 0.08;
        ctx.fillStyle = st.bg;
        ctx.fillRect(x - pad, x - pad, ls + pad * 2, ls + pad * 2);
        const r = Math.min(ls / logo.width, ls / logo.height);
        const w = logo.width * r, h = logo.height * r;
        ctx.drawImage(logo, (size - w) / 2, (size - h) / 2, w, h);
      }
      cv.style.width = Math.min(size, 420) + 'px';
      const p = payload();
      $('#info').textContent = p ? `${n}×${n} Module · ${new Blob([p]).size} Byte Inhalt` : 'Gib oben etwas ein – Vorschau zeigt Platzhalter.';
    }
    function saveSt() { W.save('qr', st); }

    $('#types').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.type = b.dataset.t; saveSt(); drawFields(); draw(); });
    $('#fg').value = st.fg; $('#bg').value = st.bg; $('#ecc').value = st.ecc;
    $('#size').value = st.size; $('#margin').value = st.margin;
    $('#sizeV').textContent = st.size; $('#marginV').textContent = st.margin;
    ['fg', 'bg', 'ecc'].forEach(k => $('#' + k).addEventListener('input', e => { st[k] = e.target.value; saveSt(); draw(); }));
    $('#size').addEventListener('input', e => { st.size = +e.target.value; $('#sizeV').textContent = st.size; saveSt(); draw(); });
    $('#margin').addEventListener('input', e => { st.margin = +e.target.value; $('#marginV').textContent = st.margin; saveSt(); draw(); });

    W.dropzone($('#logoDrop'), 'image/*', files => {
      const img = new Image();
      img.onload = () => { logo = img; $('#logoClear').hidden = false; if (st.ecc !== 'H') { st.ecc = 'H'; $('#ecc').value = 'H'; } draw(); };
      img.src = URL.createObjectURL(files[0]);
    }, '🖼️ Logo in die Mitte (optional)');
    $('#logoClear').addEventListener('click', () => { logo = null; $('#logoClear').hidden = true; draw(); });

    const fname = () => 'qr-' + st.type + '-' + new Date().toISOString().slice(0, 10);
    $('#png').addEventListener('click', () => cv.toBlob(b => W.download(b, fname() + '.png')));
    $('#svg').addEventListener('click', () => {
      if (!qr) return;
      const n = qr.getModuleCount(), m = st.margin, total = n + m * 2;
      let path = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) path += `M${c + m} ${r + m}h1v1h-1z`;
      let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${st.bg}"/><path d="${path}" fill="${st.fg}"/>`;
      if (logo) {
        const c2 = document.createElement('canvas'); c2.width = logo.width; c2.height = logo.height;
        c2.getContext('2d').drawImage(logo, 0, 0);
        const ls = total * 0.22, x = (total - ls) / 2, pad = ls * .08;
        svg += `<rect x="${x - pad}" y="${x - pad}" width="${ls + pad * 2}" height="${ls + pad * 2}" fill="${st.bg}"/><image href="${c2.toDataURL()}" x="${x}" y="${x}" width="${ls}" height="${ls}" preserveAspectRatio="xMidYMid meet"/>`;
      }
      svg += '</svg>';
      W.download(new Blob([svg], { type: 'image/svg+xml' }), fname() + '.svg');
    });
    $('#cp').addEventListener('click', () => cv.toBlob(async b => {
      try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); W.toast('Bild kopiert ✔'); }
      catch (e) { W.toast('Dein Browser erlaubt das Kopieren von Bildern nicht – bitte herunterladen.'); }
    }));

    drawFields(); draw();
  }
});
