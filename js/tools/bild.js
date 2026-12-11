/* Bild-Studio: Social-Media-Formate, Filter, Text, Export */
W.register({
  id: 'bild', cat: 'create', ico: '🖼️', name: 'Foto-Editor',
  desc: 'Fotos zuschneiden für Instagram, Story, YouTube – mit Filtern, Text & Komprimierung.',
  keywords: 'foto bild zuschneiden filter instagram story thumbnail komprimieren webp jpg png größe ändern',
  render(el) {
    const PRESETS = [
      ['Original', 0, 0], ['Instagram Post 1:1', 1080, 1080], ['Instagram Hochformat 4:5', 1080, 1350],
      ['Story / Reel / TikTok 9:16', 1080, 1920], ['YouTube Thumbnail 16:9', 1280, 720], ['Facebook-Titelbild', 1640, 624],
      ['LinkedIn-Banner', 1584, 396], ['Pinterest-Pin 2:3', 1000, 1500], ['Präsentation 16:9', 1920, 1080],
      ['Profilbild', 800, 800], ['Eigene Größe', -1, -1]
    ];
    const FILTERS = {
      'Keiner': {}, 'Lebendig': { saturate: 140, contrast: 110 }, 'Warm': { sepia: 25, saturate: 120 },
      'Kühl': { hue: 190, saturate: 90, sepiaOff: 1 }, 'Schwarz-Weiß': { gray: 100, contrast: 115 },
      'Vintage': { sepia: 45, contrast: 90, bright: 105 }, 'Drama': { contrast: 140, bright: 90, saturate: 80 }, 'Hell & luftig': { bright: 115, contrast: 90, saturate: 95 }
    };
    el.innerHTML = `
    <div class="studio">
      <div class="studio-stage card">
        <div class="stage-wrap" id="pv"><span class="muted">Lade ein Bild, um zu starten.</span></div>
      </div>
      <div class="studio-side">
      <div class="card stack">
        <div id="drop"></div>
        <div class="row">
          <label class="field"><span>Dateiformat</span><select id="fmt"><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></label>
          <label class="field" style="flex:1"><span>Qualität: <b id="qv">85</b> %</span><input type="range" id="q" min="30" max="100" value="85"></label>
        </div>
        <div class="row"><button class="btn big" id="save" data-quick="⬇" data-qtitle="Speichern" type="button" disabled>⬇ Bild speichern</button><span class="muted" id="sz"></span></div>
        <label class="field"><span>Format</span><select id="preset">${PRESETS.map((p, i) => `<option value="${i}">${p[0]}${p[1] > 0 ? ` (${p[1]}×${p[2]})` : ''}</option>`).join('')}</select></label>
        <div class="grid two" id="custom" hidden>
          <label class="field"><span>Breite</span><input type="number" id="cw" value="1200" min="16" max="8000"></label>
          <label class="field"><span>Höhe</span><input type="number" id="ch" value="800" min="16" max="8000"></label>
        </div>
        <div class="row"><label class="field" style="flex:1"><span>Einpassen</span>
          <select id="fit"><option value="cover">Füllen (zuschneiden)</option><option value="contain">Ganzes Bild (Rand)</option></select></label>
          <label class="field"><span>Randfarbe</span><input type="color" id="pad" value="#ffffff"></label></div>
        <div class="grid two" id="focus">
          <label class="field"><span>Ausschnitt ↔</span><input type="range" id="fx" min="0" max="1" step="0.01" value="0.5"></label>
          <label class="field"><span>Ausschnitt ↕</span><input type="range" id="fy" min="0" max="1" step="0.01" value="0.5"></label>
        </div>
        <label class="field"><span>Zoom</span><input type="range" id="zoom" min="1" max="3" step="0.01" value="1"></label>
        <hr>
        <label class="field"><span>Filter-Vorlage</span><select id="fpre">${Object.keys(FILTERS).map(k => `<option>${k}</option>`).join('')}</select></label>
        <div class="grid two">
          <label class="field"><span>Helligkeit</span><input type="range" id="bright" min="50" max="150" value="100"></label>
          <label class="field"><span>Kontrast</span><input type="range" id="contrast" min="50" max="150" value="100"></label>
          <label class="field"><span>Sättigung</span><input type="range" id="saturate" min="0" max="200" value="100"></label>
          <label class="field"><span>Wärme (Sepia)</span><input type="range" id="sepia" min="0" max="100" value="0"></label>
          <label class="field"><span>Schwarz-Weiß</span><input type="range" id="gray" min="0" max="100" value="0"></label>
          <label class="field"><span>Weichzeichnen</span><input type="range" id="blur" min="0" max="10" step="0.5" value="0"></label>
        </div>
        <label class="row"><input type="checkbox" id="vign"> Vignette (dunkle Ränder)</label>
        <hr>
        <label class="field"><span>Text auf dem Bild</span><textarea id="txt" rows="2" placeholder="z. B. Überschrift, Zitat …" style="min-height:60px"></textarea></label>
        <div class="row">
          <label class="field" style="flex:1"><span>Position</span><select id="tpos"><option value="top">Oben</option><option value="center">Mitte</option><option value="bottom" selected>Unten</option></select></label>
          <label class="field"><span>Farbe</span><input type="color" id="tcol" value="#ffffff"></label>
          <label class="field" style="flex:1"><span>Größe</span><input type="range" id="tsize" min="2" max="15" value="7"></label>
        </div>
        <label class="row"><input type="checkbox" id="tbg" checked> Schatten / Balken hinter Text</label>
      </div>
      </div>
    </div>`;
    const $ = s => el.querySelector(s);
    const cv = document.createElement('canvas');
    let img = null, name = 'bild';

    W.dropzone($('#drop'), 'image/*', files => {
      const f = files[0]; name = f.name.replace(/\.[^.]+$/, '');
      const i = new Image();
      i.onload = () => { img = i; $('#pv > span') && $('#pv > span').remove(); $('#pv').prepend(cv); $('#save').disabled = false; draw(); };
      i.onerror = () => W.toast('Bild konnte nicht geöffnet werden.');
      i.src = URL.createObjectURL(f);
    }, '📷 Foto hierher ziehen oder <u>auswählen</u>');

    function size() {
      const p = PRESETS[+$('#preset').value];
      if (p[1] === 0) return [img.naturalWidth, img.naturalHeight];
      if (p[1] === -1) return [Math.max(16, +$('#cw').value || 16), Math.max(16, +$('#ch').value || 16)];
      return [p[1], p[2]];
    }
    function filterStr() {
      return `brightness(${$('#bright').value}%) contrast(${$('#contrast').value}%) saturate(${$('#saturate').value}%) sepia(${$('#sepia').value}%) grayscale(${$('#gray').value}%)` + (+$('#blur').value ? ` blur(${$('#blur').value}px)` : '');
    }
    function draw() {
      if (!img) return;
      const [W2, H2] = size();
      cv.width = W2; cv.height = H2;
      const c = cv.getContext('2d');
      const fit = $('#fit').value, zoom = +$('#zoom').value;
      $('#focus').style.opacity = fit === 'cover' || zoom > 1 ? 1 : .4;
      c.fillStyle = $('#pad').value; c.fillRect(0, 0, W2, H2);
      const iw = img.naturalWidth, ih = img.naturalHeight;
      let s = fit === 'cover' ? Math.max(W2 / iw, H2 / ih) : Math.min(W2 / iw, H2 / ih);
      s *= zoom;
      const dw = iw * s, dh = ih * s;
      const dx = dw > W2 ? -(dw - W2) * +$('#fx').value : (W2 - dw) / 2;
      const dy = dh > H2 ? -(dh - H2) * +$('#fy').value : (H2 - dh) / 2;
      c.filter = filterStr();
      c.drawImage(img, dx, dy, dw, dh);
      c.filter = 'none';
      if ($('#vign').checked) {
        const g = c.createRadialGradient(W2 / 2, H2 / 2, Math.min(W2, H2) * .3, W2 / 2, H2 / 2, Math.hypot(W2, H2) / 2);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)');
        c.fillStyle = g; c.fillRect(0, 0, W2, H2);
      }
      const text = $('#txt').value.trim();
      if (text) {
        const fs = Math.round(Math.min(W2, H2) * +$('#tsize').value / 100);
        c.font = `800 ${fs}px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        // Zeilenumbruch
        const maxW = W2 * .88, lines = [];
        for (const para of text.split('\n')) {
          let line = '';
          for (const w of para.split(/\s+/)) {
            const t = line ? line + ' ' + w : w;
            if (c.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
          }
          lines.push(line);
        }
        const lh = fs * 1.2, blockH = lines.length * lh, pos = $('#tpos').value;
        const y0 = pos === 'top' ? H2 * .08 + lh / 2 : pos === 'center' ? H2 / 2 - blockH / 2 + lh / 2 : H2 * .92 - blockH + lh / 2;
        if ($('#tbg').checked) {
          c.fillStyle = 'rgba(0,0,0,.45)';
          c.fillRect(0, y0 - lh / 2 - fs * .4, W2, blockH + fs * .8);
        }
        c.fillStyle = $('#tcol').value;
        c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = fs * .15;
        lines.forEach((l, i) => c.fillText(l, W2 / 2, y0 + i * lh));
        c.shadowBlur = 0;
      }
      updateSize();
    }
    const updateSize = W.debounce(() => {
      cv.toBlob(b => { if (b) $('#sz').textContent = `${cv.width}×${cv.height} px · ca. ${W.fmtBytes(b.size)}`; }, $('#fmt').value, +$('#q').value / 100);
    }, 300);

    $('#fpre').addEventListener('change', () => {
      const f = FILTERS[$('#fpre').value];
      $('#bright').value = f.bright || 100; $('#contrast').value = f.contrast || 100; $('#saturate').value = f.saturate || 100;
      $('#sepia').value = f.sepia || 0; $('#gray').value = f.gray || 0; $('#blur').value = 0;
      draw();
    });
    $('#preset').addEventListener('change', () => { $('#custom').hidden = PRESETS[+$('#preset').value][1] !== -1; draw(); });
    el.querySelectorAll('input, select, textarea').forEach(i => { if (i.id !== 'fpre' && i.id !== 'preset') i.addEventListener('input', draw); });
    $('#q').addEventListener('input', () => { $('#qv').textContent = $('#q').value; });
    $('#save').addEventListener('click', () => {
      const fmt = $('#fmt').value, ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[fmt];
      cv.toBlob(b => W.download(b, `${name}-${cv.width}x${cv.height}.${ext}`), fmt, +$('#q').value / 100);
    });
  }
});
