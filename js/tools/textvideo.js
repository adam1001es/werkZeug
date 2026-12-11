/* Text-zu-Video: Text (und Fotos) werden zu einem animierten Video mit Musik */
W.register({
  id: 'textvideo', cat: 'create', ico: '🎬', name: 'Text-zu-Video',
  desc: 'Aus Text, Fotos und Musik ein animiertes Video machen – auch als Foto-Diashow.',
  keywords: 'text zu video diashow slideshow fotos animation reel tiktok untertitel wort für wort musik',
  render(el) {
    const st = W.load('tv', {
      text: 'Wusstest du das?\n\n3 Tipps, die dein Leben leichter machen\n\nTipp 1: Plane deinen Tag am Vorabend\n\nTipp 2: Erledige das Schwierigste zuerst\n\nTipp 3: Mach regelmäßig Pausen\n\nFolge für mehr! 👇',
      split: 'para', durMode: 'auto', dur: 3, font: 1, size: 9, color: '#ffffff', hl: '#facc15', style: 'shadow', pos: 'center', anim: 'words',
      bg: 'gradient', c1: '#4f46e5', c2: '#ec4899', darken: 0.35, fmt: 'reel', q: 0.6667
    });
    el.innerHTML = `
    <div class="studio">
      <div class="studio-stage card">
        <div class="stage-wrap"><canvas id="cv"></canvas></div>
        <div class="timeline">
          <button class="btn icon-only" id="play" type="button" data-quick="Play" data-qlive data-qside="l">▶</button>
          <input type="range" id="pos" min="0" max="1" step="0.001" value="0">
          <span class="time" id="tm">0:00</span>
        </div>
      </div>
      <div class="studio-side">
        <div class="card stack">
        <div class="row"><button class="btn big" id="export" data-quick="Export" data-qmain type="button">⬇ Video erstellen</button><button class="btn ghost" id="cancel" type="button" hidden>Abbrechen</button><span class="muted" id="estat"></span></div>
        <div class="bar" id="ebar" hidden><i></i></div>
        <div id="result"></div>
        </div>
        <div class="card stack"><h3>Text</h3>
          <textarea id="txt" rows="8">${W.esc(st.text)}</textarea>
          <div class="grid two">
            <label class="field"><span>Neue Szene bei</span><select id="split"><option value="para">Leerzeile</option><option value="line">jeder Zeile</option><option value="sent">jedem Satz</option></select></label>
            <label class="field"><span>Dauer je Szene</span><select id="durMode"><option value="auto">automatisch</option><option value="fix">fest</option></select></label>
          </div>
          <label class="field" id="durRow"><span>Sekunden je Szene: <b id="durV"></b></span><input type="range" id="dur" min="1" max="10" step="0.5"></label>
          <div class="muted" id="info"></div>
        </div>
        <div class="card stack"><h3>Stil</h3>
          <div class="grid two">
            <label class="field"><span>Schrift</span><select id="font">${W.FONTS.map((f, i) => `<option value="${i}">${f[0]}</option>`).join('')}</select></label>
            <label class="field"><span>Animation</span><select id="anim"><option value="words">Wort für Wort</option><option value="fade">Einblenden</option><option value="zoom">Zoom</option><option value="up">Von unten</option><option value="type">Schreibmaschine</option></select></label>
            <label class="field"><span>Position</span><select id="posi"><option value="top">Oben</option><option value="center">Mitte</option><option value="bottom">Unten</option></select></label>
            <label class="field"><span>Textstil</span><select id="style"><option value="shadow">Schatten</option><option value="box">Box</option><option value="outline">Umrandet</option><option value="none">Normal</option></select></label>
          </div>
          <label class="field"><span>Schriftgröße</span><input type="range" id="size" min="4" max="16" step="0.5"></label>
          <div class="row"><label class="field"><span>Textfarbe</span><input type="color" id="color"></label><label class="field"><span>Hervorhebung</span><input type="color" id="hl"></label></div>
        </div>
        <div class="card stack"><h3>Hintergrund</h3>
          <div class="seg" id="bgType"><button data-v="gradient">Verlauf</button><button data-v="photos">Fotos</button><button data-v="video">Video</button></div>
          <div id="bgGrad" class="row"><label class="field"><span>Farbe 1</span><input type="color" id="c1"></label><label class="field"><span>Farbe 2</span><input type="color" id="c2"></label></div>
          <div id="bgPhotos" hidden><div id="pdrop"></div><small class="muted" id="pinfo"></small></div>
          <div id="bgVideo" hidden><div id="vdrop"></div></div>
          <label class="field" id="darkRow"><span>Abdunkeln</span><input type="range" id="darken" min="0" max="0.8" step="0.05"></label>
        </div>
        <div class="card stack"><h3>Format & Musik</h3>
          <div class="grid two">
            <label class="field"><span>Format</span><select id="fmt">${W.FORMATS.filter(f => ['reel', 'ig-portrait', 'ig-post', 'yt'].includes(f.id)).map(f => `<option value="${f.id}">${f.ratio} ${f.name.split('/')[0]}</option>`).join('')}</select></label>
            <label class="field"><span>Qualität</span><select id="q"><option value="0.6667">720p</option><option value="1">1080p</option></select></label>
          </div>
          <div id="mdrop"></div>
          <label class="field" id="mvolRow" hidden><span>Musik-Lautstärke</span><input type="range" id="mvol" min="0" max="1.5" step="0.05" value="0.8"></label>
        </div>
      </div>
    </div>`;
    const $ = s => el.querySelector(s);
    const cv = $('#cv'), ctx = cv.getContext('2d');
    const actx = W.audio(), recDest = actx.createMediaStreamDestination();
    let photos = [], bgVideo = null, music = null, mGain = null, urls = [];
    let scenes = [], total = 0, playing = false, t0 = 0, tNow = 0, raf = null, exporting = false, rec = null;

    // Felder füllen
    ['split', 'durMode', 'font', 'anim', 'style', 'color', 'hl', 'c1', 'c2', 'fmt', 'q'].forEach(k => { $('#' + k).value = st[k]; });
    $('#posi').value = st.pos; $('#dur').value = st.dur; $('#size').value = st.size; $('#darken').value = st.darken;
    const save = () => W.save('tv', st);

    function build() {
      let parts;
      if (st.split === 'line') parts = st.text.split('\n');
      else if (st.split === 'sent') parts = st.text.replace(/\n+/g, ' ').match(/[^.!?…]+[.!?…]*/g) || [];
      else parts = st.text.split(/\n\s*\n/);
      parts = parts.map(s => s.trim()).filter(Boolean);
      let acc = 0;
      scenes = parts.map((text, i) => {
        const words = text.split(/\s+/).length;
        const d = st.durMode === 'fix' ? +st.dur : Math.min(8, Math.max(1.8, words * 0.42 + 1));
        const s = { text, start: acc, dur: d, img: photos.length ? photos[i % photos.length] : null };
        acc += d; return s;
      });
      total = acc;
      $('#durRow').hidden = st.durMode !== 'fix';
      $('#durV').textContent = st.dur;
      $('#info').textContent = `${scenes.length} Szenen · ${W.fmtTime(total)} Länge`;
    }
    function setFormat() {
      const f = W.FORMATS.find(x => x.id === st.fmt), q = +st.q;
      cv.width = Math.round(f.w * q / 2) * 2; cv.height = Math.round(f.h * q / 2) * 2;
    }
    const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
    function cover(img, k, ox) {
      const Wc = cv.width, Hc = cv.height, mw = img.videoWidth || img.naturalWidth, mh = img.videoHeight || img.naturalHeight;
      if (!mw) return;
      const s = Math.max(Wc / mw, Hc / mh) * k, dw = mw * s, dh = mh * s;
      ctx.drawImage(img, (Wc - dw) / 2 + (ox || 0) * Wc, (Hc - dh) / 2, dw, dh);
    }
    function wrap(words, maxW) {
      const lines = []; let line = [];
      for (const w of words) {
        const test = line.concat(w).join(' ');
        if (line.length && ctx.measureText(test).width > maxW) { lines.push(line); line = [w]; } else line.push(w);
      }
      if (line.length) lines.push(line);
      return lines;
    }
    function frame(t) {
      const Wc = cv.width, Hc = cv.height;
      let i = scenes.findIndex(s => t < s.start + s.dur); if (i < 0) i = scenes.length - 1;
      const sc = scenes[i]; if (!sc) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, Wc, Hc); return; }
      const lt = t - sc.start, p = lt / sc.dur;
      // Hintergrund
      const g = ctx.createLinearGradient(0, 0, Wc, Hc);
      g.addColorStop(0, st.c1); g.addColorStop(1, st.c2);
      ctx.fillStyle = g; ctx.fillRect(0, 0, Wc, Hc);
      if (st.bg === 'photos' && sc.img) {
        const prev = scenes[i - 1];
        if (prev && prev.img && prev.img !== sc.img && lt < .5) { cover(prev.img, 1.12); ctx.globalAlpha = ease(lt / .5); }
        cover(sc.img, 1 + .12 * p, (i % 2 ? -1 : 1) * .02 * p);
        ctx.globalAlpha = 1;
      } else if (st.bg === 'video' && bgVideo) cover(bgVideo, 1);
      if (st.bg !== 'gradient' && st.darken > 0) { ctx.fillStyle = `rgba(0,0,0,${st.darken})`; ctx.fillRect(0, 0, Wc, Hc); }
      // Text
      const f = W.FONTS[+st.font] || W.FONTS[0], size = Wc * st.size / 100;
      ctx.font = `${f[2]} ${size}px ${f[1]}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const words = sc.text.split(/\s+/), lines = wrap(words, Wc * .84), lh = size * 1.22, h = lines.length * lh;
      const cy = st.pos === 'top' ? Hc * .2 + h / 2 : st.pos === 'bottom' ? Hc * .72 - h / 2 : Hc / 2;
      let alpha = 1, scale = 1, dy = 0, shown = words.length, chars = Infinity;
      if (st.anim === 'fade') alpha = ease(lt / .5);
      if (st.anim === 'zoom') { scale = .7 + .3 * ease(lt / .4); alpha = ease(lt / .3); }
      if (st.anim === 'up') { dy = (1 - ease(lt / .5)) * Hc * .06; alpha = ease(lt / .4); }
      if (st.anim === 'words') shown = Math.min(words.length, Math.floor(lt / (sc.dur * .7 / words.length)) + 1);
      if (st.anim === 'type') chars = Math.floor(lt * 22);
      const outA = ease((sc.dur - lt) / .3); alpha *= i === scenes.length - 1 ? 1 : outA;
      ctx.save(); ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(Wc / 2, cy + dy); ctx.scale(scale, scale);
      let wi = 0, ci = 0;
      lines.forEach((ln, li) => {
        const y = -h / 2 + li * lh + lh / 2;
        const full = ln.join(' '), fw = ctx.measureText(full).width;
        if (st.style === 'box') { ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.beginPath(); W.roundRect(ctx, -fw / 2 - size * .35, y - lh / 2, fw + size * .7, lh, size * .2); ctx.fill(); }
        let x = -fw / 2;
        ctx.textAlign = 'left';
        for (const w of ln) {
          const ww = ctx.measureText(w + ' ').width;
          const visible = wi < shown && ci < chars;
          if (visible) {
            let s = w; if (chars !== Infinity && ci + w.length > chars) s = w.slice(0, chars - ci);
            const isCur = st.anim === 'words' && wi === shown - 1 && shown < words.length + 1 && lt < sc.dur * .75;
            if (st.style === 'shadow') { ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = size * .25; ctx.shadowOffsetY = size * .05; }
            if (st.style === 'outline') { ctx.lineJoin = 'round'; ctx.lineWidth = size * .14; ctx.strokeStyle = '#000'; ctx.strokeText(s, x, y); }
            ctx.fillStyle = isCur ? st.hl : st.color;
            ctx.fillText(s, x, y); ctx.shadowColor = 'transparent';
          }
          x += ww; wi++; ci += w.length + 1;
        }
      });
      ctx.restore();
      // Ende: ausblenden
      if (total - t < .6) { ctx.fillStyle = `rgba(0,0,0,${1 - (total - t) / .6})`; ctx.fillRect(0, 0, Wc, Hc); }
    }
    function tick() {
      if (playing) {
        tNow = (performance.now() - t0) / 1000;
        if (tNow >= total) { if (exporting) { stopExport(); } else { tNow = 0; t0 = performance.now(); if (music) { music.currentTime = 0; } } }
        if (mGain) mGain.gain.value = +$('#mvol').value * Math.min(1, Math.max(0, (total - tNow) / 1.5));
      }
      frame(Math.min(tNow, total - .001));
      $('#tm').textContent = `${W.fmtTime(tNow)} / ${W.fmtTime(total)}`;
      if (!$('#pos').matches(':active')) $('#pos').value = total ? tNow / total : 0;
      if (exporting) $('#ebar').firstChild.style.width = (tNow / total * 100) + '%';
      raf = requestAnimationFrame(tick);
    }
    function play(on) {
      W.audio();
      playing = on; t0 = performance.now() - tNow * 1000;
      $('#play').textContent = on ? '⏸' : '▶';
      if (music) { if (on) { music.currentTime = tNow % (music.duration || 1e9); music.play().catch(() => {}); } else music.pause(); }
      if (bgVideo) { if (on) bgVideo.play().catch(() => {}); else bgVideo.pause(); }
    }
    $('#play').addEventListener('click', () => play(!playing));
    $('#pos').addEventListener('input', e => { tNow = +e.target.value * total; t0 = performance.now() - tNow * 1000; if (music) music.currentTime = tNow; });

    // Eingaben
    const bind = (id, key, num, rebuild) => $('#' + id).addEventListener('input', e => { st[key] = num ? +e.target.value : e.target.value; save(); if (rebuild) build(); if (key === 'fmt' || key === 'q') setFormat(); if (!playing) frame(tNow); });
    bind('txt', 'text', false, true); bind('split', 'split', false, true); bind('durMode', 'durMode', false, true); bind('dur', 'dur', true, true);
    bind('font', 'font', true); bind('anim', 'anim'); bind('posi', 'pos'); bind('style', 'style'); bind('size', 'size', true);
    bind('color', 'color'); bind('hl', 'hl'); bind('c1', 'c1'); bind('c2', 'c2'); bind('darken', 'darken', true); bind('fmt', 'fmt'); bind('q', 'q');
    function bgUi() {
      $('#bgType').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.v === st.bg));
      $('#bgPhotos').hidden = st.bg !== 'photos'; $('#bgVideo').hidden = st.bg !== 'video'; $('#darkRow').hidden = st.bg === 'gradient';
    }
    $('#bgType').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.bg = b.dataset.v; save(); bgUi(); build(); });
    W.dropzone($('#pdrop'), 'image/*', async files => {
      photos = [];
      for (const f of files) { try { photos.push(await W.loadImage(f)); } catch (e) {} }
      $('#pinfo').textContent = `${photos.length} Foto(s) – werden der Reihe nach den Szenen zugeordnet.`;
      build(); frame(tNow);
    }, '🖼️ Fotos wählen (mehrere möglich)', true);
    W.dropzone($('#vdrop'), 'video/*', async files => {
      try { bgVideo = await W.loadVideo(files[0]); bgVideo.loop = true; bgVideo.muted = true; urls.push(bgVideo.src); frame(tNow); }
      catch (e) { W.toast(e.message); }
    }, '🎬 Hintergrund-Video wählen (ohne Ton)');
    W.dropzone($('#mdrop'), 'audio/*', files => {
      if (!music) {
        music = new Audio(); music.loop = true;
        const src = actx.createMediaElementSource(music); mGain = actx.createGain();
        src.connect(mGain); mGain.connect(actx.destination); mGain.connect(recDest);
      }
      const u = URL.createObjectURL(files[0]); urls.push(u); music.src = u;
      $('#mvolRow').hidden = false;
      $('#mdrop').querySelector('div').textContent = '🎵 ' + files[0].name;
    }, '🎵 Musik hinzufügen (optional)');

    // Export
    let chunks = [];
    $('#export').addEventListener('click', () => {
      const type = W.pickRecorderType(!!music);
      if (type === null || !cv.captureStream) { W.toast('Dein Browser kann keine Videos aufnehmen.'); return; }
      if (!scenes.length) { W.toast('Bitte zuerst Text eingeben.'); return; }
      play(false); tNow = 0;
      const stream = cv.captureStream(30);
      if (music) recDest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
      chunks = [];
      rec = new MediaRecorder(stream, Object.assign({ videoBitsPerSecond: cv.width >= 1000 ? 10e6 : 6e6 }, type ? { mimeType: type } : {}));
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        stream.getVideoTracks().forEach(t => t.stop());
        if (rec.cancelled || !chunks.length) return;
        const mime = rec.mimeType || type || 'video/webm', ext = mime.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(chunks, { type: mime }), url = URL.createObjectURL(blob); urls.push(url);
        const name = `text-video-${new Date().toISOString().slice(0, 10)}.${ext}`;
        $('#result').innerHTML = `<video src="${url}" controls playsinline style="max-width:100%;max-height:50vh;border-radius:10px"></video>
          <div class="row" style="margin-top:.5rem"><button class="btn" id="dl" type="button">⬇ ${ext.toUpperCase()} speichern (${W.fmtBytes(blob.size)})</button></div>`;
        $('#dl').addEventListener('click', () => W.download(blob, name));
      };
      exporting = true; $('#export').disabled = true; $('#cancel').hidden = false; $('#ebar').hidden = false; $('#estat').textContent = 'Wird aufgenommen …';
      rec.start(500); play(true);
    });
    function stopExport(cancel) {
      exporting = false; play(false); tNow = 0;
      if (rec) { rec.cancelled = !!cancel; if (rec.state !== 'inactive') rec.stop(); }
      $('#export').disabled = false; $('#cancel').hidden = true; $('#estat').textContent = cancel ? 'Abgebrochen.' : 'Fertig ✔';
      setTimeout(() => { $('#ebar').hidden = true; }, 800);
    }
    $('#cancel').addEventListener('click', () => stopExport(true));

    setFormat(); bgUi(); build();
    W.loadFonts().then(() => frame(0));
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf); playing = false;
      if (rec && rec.state !== 'inactive') { rec.cancelled = true; rec.stop(); }
      if (music) music.pause(); if (bgVideo) bgVideo.pause();
      urls.forEach(u => URL.revokeObjectURL(u));
    };
  }
});
