/* GIF-Maker: aus Video oder Fotos, mit Meme-Text */
W.register({
  id: 'gif', cat: 'create', ico: '🌀', name: 'GIF-Maker',
  desc: 'GIFs aus Video-Ausschnitten oder Fotos – mit Text oben/unten (Meme-Stil).',
  keywords: 'gif animation meme video zu gif fotos daumenkino sticker',
  render(el) {
    el.innerHTML = `
    <div class="studio">
      <div class="studio-stage card">
        <div class="stage-wrap"><canvas id="cv" width="480" height="480"></canvas></div>
      </div>
      <div class="studio-side">
        <div class="card stack">
        <div class="seg" id="src"><button data-v="video" class="active">Aus Video</button><button data-v="photos">Aus Fotos</button></div>
        <div id="drop"></div>
        <div class="row"><button class="btn big" id="make" data-quick="⬇" data-qtitle="GIF erstellen" type="button" disabled>🌀 GIF erstellen</button><span class="muted" id="stat"></span></div>
        <div class="bar" id="bar" hidden><i></i></div>
        <div id="result"></div>
        </div>
        <div class="card stack" id="vopts"><h3>Video-Ausschnitt</h3>
          <video id="vid" controls playsinline muted style="width:100%;border-radius:10px" hidden></video>
          <div class="grid two">
            <label class="field"><span>Start (Sek.)</span><input type="number" id="ts" min="0" step="0.1" value="0"></label>
            <label class="field"><span>Länge (Sek., max. 15)</span><input type="number" id="len" min="0.5" max="15" step="0.5" value="3"></label>
          </div>
          <button class="btn ghost small" id="setS" type="button">Start = aktuelle Stelle</button>
        </div>
        <div class="card stack" id="popts" hidden><h3>Fotos</h3>
          <label class="field"><span>Anzeigedauer je Foto: <b id="pdV">0,5</b> s</span><input type="range" id="pd" min="0.1" max="3" step="0.1" value="0.5"></label>
          <div id="plist" class="muted"></div>
        </div>
        <div class="card stack"><h3>Größe & Qualität</h3>
          <div class="grid two">
            <label class="field"><span>Format</span><select id="ratio"><option value="src">wie Original</option><option value="1">1:1</option><option value="0.8">4:5</option><option value="0.5625">9:16</option><option value="1.7778">16:9</option></select></label>
            <label class="field"><span>Breite</span><select id="w"><option>240</option><option>320</option><option selected>480</option><option>640</option></select></label>
            <label class="field"><span>Bilder/Sek.</span><select id="fps"><option>8</option><option selected>12</option><option>15</option><option>20</option></select></label>
            <label class="field"><span>Abspielen</span><select id="loop"><option value="0">Endlosschleife</option><option value="-1">Einmal</option><option value="bounce">Hin & zurück</option></select></label>
          </div>
        </div>
        <div class="card stack"><h3>Text (Meme)</h3>
          <input type="text" id="top" placeholder="Text oben">
          <input type="text" id="bottom" placeholder="Text unten">
          <div class="row"><label class="field"><span>Farbe</span><input type="color" id="tc" value="#ffffff"></label><label class="field" style="flex:1"><span>Größe</span><input type="range" id="tsz" min="5" max="16" value="10"></label></div>
        </div>
      </div>
    </div>`;
    const $ = s => el.querySelector(s);
    const cv = $('#cv'), ctx = cv.getContext('2d', { willReadFrequently: true });
    let mode = 'video', video = null, photos = [], urls = [], busy = false, cancel = false;

    function setMode(m) {
      mode = m;
      $('#src').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.v === m));
      $('#vopts').hidden = m !== 'video'; $('#popts').hidden = m !== 'photos';
      const d = document.createElement('div'); d.id = 'drop'; $('#drop').replaceWith(d);
      W.dropzone(d, m === 'video' ? 'video/*' : 'image/*', onFiles, m === 'video' ? '🎬 Video wählen' : '🖼️ Fotos wählen (mehrere)', m === 'photos');
      $('#make').disabled = m === 'video' ? !video : photos.length < 1;
      preview();
    }
    $('#src').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.v); });
    async function onFiles(files) {
      if (mode === 'video') {
        const u = URL.createObjectURL(files[0]); urls.push(u);
        video = $('#vid'); video.src = u; video.hidden = false;
        await new Promise(r => video.addEventListener('loadeddata', r, { once: true }));
        $('#make').disabled = false;
      } else {
        photos = [];
        for (const f of files) { try { photos.push(await W.loadImage(f)); } catch (e) {} }
        $('#plist').textContent = `${photos.length} Foto(s) geladen`;
        $('#make').disabled = !photos.length;
      }
      preview();
    }
    function dims() {
      const src = mode === 'video' ? video : photos[0];
      const sw = src ? (src.videoWidth || src.naturalWidth) : 1, sh = src ? (src.videoHeight || src.naturalHeight) : 1;
      const r = $('#ratio').value === 'src' ? sw / sh : +$('#ratio').value;
      const w = +$('#w').value;
      return [w, Math.round(w / r / 2) * 2];
    }
    function drawFrame(src) {
      const [w, h] = [cv.width, cv.height];
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      if (src) {
        const sw = src.videoWidth || src.naturalWidth, sh = src.videoHeight || src.naturalHeight;
        const s = Math.max(w / sw, h / sh);
        ctx.drawImage(src, (w - sw * s) / 2, (h - sh * s) / 2, sw * s, sh * s);
      }
      const size = w * +$('#tsz').value / 100;
      ctx.font = `400 ${size}px Anton, Impact, sans-serif`; ctx.textAlign = 'center';
      ctx.lineJoin = 'round'; ctx.lineWidth = size * .16; ctx.strokeStyle = '#000'; ctx.fillStyle = $('#tc').value;
      const put = (t, y, base) => { if (!t) return; ctx.textBaseline = base; ctx.strokeText(t.toUpperCase(), w / 2, y, w * .94); ctx.fillText(t.toUpperCase(), w / 2, y, w * .94); };
      put($('#top').value, h * .04, 'top');
      put($('#bottom').value, h * .96, 'bottom');
    }
    function preview() {
      const [w, h] = dims(); cv.width = w; cv.height = h;
      drawFrame(mode === 'video' ? video : photos[0]);
    }
    ['ratio', 'w', 'top', 'bottom', 'tc', 'tsz'].forEach(id => $('#' + id).addEventListener('input', preview));
    $('#pd').addEventListener('input', e => { $('#pdV').textContent = String(e.target.value).replace('.', ','); });
    $('#setS').addEventListener('click', () => { if (video) $('#ts').value = video.currentTime.toFixed(1); });
    const seek = t => new Promise(res => {
      const done = () => { clearTimeout(to); res(); };
      const to = setTimeout(done, 1500);
      video.addEventListener('seeked', done, { once: true });
      video.currentTime = t;
    });

    $('#make').addEventListener('click', async () => {
      if (busy) { cancel = true; return; }
      busy = true; cancel = false;
      $('#make').textContent = 'Abbrechen'; $('#bar').hidden = false; $('#result').innerHTML = '';
      await W.loadFonts();
      try {
        const { GIFEncoder, quantize, applyPalette } = window.gifenc;
        const [w, h] = dims(); cv.width = w; cv.height = h;
        const frames = [];
        if (mode === 'video') {
          video.pause();
          const fps = +$('#fps').value, start = Math.max(0, +$('#ts').value || 0);
          const len = Math.min(15, Math.max(.5, +$('#len').value || 3), video.duration - start);
          const n = Math.max(1, Math.round(len * fps));
          for (let i = 0; i < n && !cancel; i++) {
            await seek(start + i / fps);
            drawFrame(video);
            frames.push({ data: ctx.getImageData(0, 0, w, h).data, delay: 1000 / fps });
            $('#bar').firstChild.style.width = (i / n * 50) + '%'; $('#stat').textContent = `Bild ${i + 1} von ${n}`;
          }
        } else {
          for (const p of photos) { drawFrame(p); frames.push({ data: ctx.getImageData(0, 0, w, h).data, delay: +$('#pd').value * 1000 }); }
        }
        if ($('#loop').value === 'bounce') frames.push(...frames.slice(1, -1).reverse());
        const gif = GIFEncoder();
        const repeat = $('#loop').value === '-1' ? -1 : 0;
        for (let i = 0; i < frames.length && !cancel; i++) {
          const f = frames[i];
          const palette = quantize(f.data, 256, { format: 'rgb565' });
          const index = applyPalette(f.data, palette, 'rgb565');
          gif.writeFrame(index, w, h, { palette, delay: Math.round(f.delay), repeat });
          $('#bar').firstChild.style.width = (50 + i / frames.length * 50) + '%'; $('#stat').textContent = `Erstelle GIF … ${Math.round(i / frames.length * 100)} %`;
          if (i % 3 === 0) await new Promise(r => setTimeout(r, 0));
        }
        if (cancel) { $('#stat').textContent = 'Abgebrochen.'; }
        else {
          gif.finish();
          const blob = new Blob([gif.bytes()], { type: 'image/gif' }), url = URL.createObjectURL(blob); urls.push(url);
          $('#result').innerHTML = `<img src="${url}" alt="GIF" style="max-width:100%;border-radius:10px"><div class="row" style="margin-top:.5rem"><button class="btn" id="dl" type="button">⬇ GIF speichern (${W.fmtBytes(blob.size)})</button></div>`;
          $('#dl').addEventListener('click', () => W.download(blob, `gif-${Date.now()}.gif`));
          $('#stat').textContent = blob.size > 8e6 ? 'Fertig – recht groß. Kleinere Breite oder weniger Bilder/Sek. machen es kleiner.' : 'Fertig ✔';
        }
      } catch (e) { W.toast('Fehler: ' + e.message); console.error(e); }
      busy = false; $('#make').textContent = '🌀 GIF erstellen'; $('#bar').hidden = true;
      preview();
    });
    setMode('video');
    W.loadFonts().then(preview);
    return () => { cancel = true; urls.forEach(u => URL.revokeObjectURL(u)); };
  }
});
