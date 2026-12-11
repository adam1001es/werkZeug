/* Video-Studio: Video ins richtige Format bringen, kürzen, Text/Sticker/Bilder, Musik, Export */
W.register({
  id: 'video', cat: 'create', ico: '🎞️', name: 'Video-Studio',
  desc: 'Videos für Reels, TikTok, Shorts & YouTube: Format, Kürzen, Text, Sticker, Bilder, Musik.',
  keywords: 'video schneiden kürzen format reel tiktok shorts youtube text sticker musik untertitel hochformat 9:16 export',
  render(el) {
    el.innerHTML = `
    <div id="start" class="card stack" style="max-width:640px">
      <div id="drop"></div>
    </div>
    <div class="studio" id="studio" hidden>
      <div class="studio-stage card">
        <div class="stage-wrap"><canvas id="cv"></canvas></div>
        <div class="vtl">
          <div class="scrub">
            <div class="scrub-in"><input type="range" id="pos" min="0" max="1" step="0.001" value="0"><div class="trimtrack"><i id="trim"></i></div></div>
            <span class="time" id="tm">0:00</span>
          </div>
          <div class="vbar">
            <button class="mb play" id="play" type="button" data-quick="Play" data-qlive data-qside="l">Play</button>
            <button class="mb" id="toS" type="button" data-quick="Anfang" data-qside="l">Anfang</button>
            <button class="mb" id="back" type="button" data-quick="-1 s" data-qside="l">-1 s</button>
            <button class="mb" id="fwd" type="button" data-quick="+1 s" data-qside="l">+1 s</button>
            <button class="mb" id="fb" type="button" data-quick="-1 Bild" data-qside="l">-1 Bild</button>
            <button class="mb" id="ff" type="button" data-quick="+1 Bild" data-qside="l">+1 Bild</button>
            <i class="vsep"></i>
            <button class="mb" id="cutS" type="button" data-quick="Start hier">Start hier</button>
            <button class="mb" id="cutE" type="button" data-quick="Ende hier">Ende hier</button>
            <button class="mb" id="spd" type="button" data-quick="Tempo" data-qlive>Tempo 1×</button>
          </div>
        </div>
      </div>
      <div class="studio-side">
        <div class="card stack">
        <div class="row">
          <select id="fmt" style="flex:1;min-width:0">${W.FORMATS.filter(f => !/thumb|cover|banner/.test(f.id)).map(f => `<option value="${f.id}">${f.name} · ${f.ratio}</option>`).join('')}</select>
          <select id="q" style="width:auto"><option value="0.6667">720p</option><option value="1">1080p</option></select>
          <label class="row" style="font-size:.85rem"><input type="checkbox" id="safe"> Zonen</label>
        </div>
        <div id="exportBox" class="stack">
          <div class="row"><button class="btn big" id="export" data-quick="Export" data-qmain type="button">⬇ Video erstellen</button><button class="btn ghost" id="cancel" type="button" hidden>Abbrechen</button><span class="muted" id="estat"></span></div>
          <div class="bar" id="ebar" hidden><i></i></div>
          <div id="result"></div>
        </div>
        </div>
        <div class="card stack"><h3>Schnitt & Tempo</h3>
          <div class="grid two">
            <label class="field"><span>Start (Sek.)</span><input type="number" id="ts" min="0" step="0.1" value="0"></label>
            <label class="field"><span>Ende (Sek.)</span><input type="number" id="te" min="0" step="0.1"></label>
          </div>
          <div class="row"><button class="btn ghost small" id="setS" type="button">Start = jetzt</button><button class="btn ghost small" id="setE" type="button">Ende = jetzt</button></div>
          <label class="field"><span>Tempo</span><div class="seg" id="speed"><button data-v="0.5">0,5×</button><button data-v="1" class="active">1×</button><button data-v="1.5">1,5×</button><button data-v="2">2×</button></div></label>
        </div>
        <div class="card"><h3>Bild & Format</h3><div id="bg"></div></div>
        <div class="card stack"><h3>Ton & Musik</h3>
          <label class="field"><span>Originalton</span><input type="range" id="vvol" min="0" max="1.5" step="0.05" value="1"></label>
          <div id="mdrop"></div>
          <div id="mctl" hidden class="stack">
            <label class="field"><span>Musik-Lautstärke</span><input type="range" id="mvol" min="0" max="1.5" step="0.05" value="0.6"></label>
            <label class="field"><span>Musik ab Sekunde</span><input type="number" id="moff" min="0" step="0.5" value="0"></label>
            <button class="btn ghost small" id="mdel" type="button">Musik entfernen</button>
          </div>
          <label class="row"><input type="checkbox" id="fade" checked> Am Ende ausblenden (Bild & Ton)</label>
        </div>
        <div class="card"><h3>Text, Sticker & Bilder</h3><div id="layers"></div></div>
      </div>
    </div>`;
    const $ = s => el.querySelector(s);
    const actx = W.audio();
    let video = null, vSrc = null, vGain = null, music = null, mSrc = null, mGain = null;
    const recDest = actx.createMediaStreamDestination();
    let st = null, fmt = W.FORMATS[0], ts = 0, te = 0, raf = null, exporting = false, rec = null, urls = [];

    W.dropzone($('#drop'), 'video/*', async files => {
      try {
        video = await W.loadVideo(files[0]);
        urls.push(video.src);
        video.muted = false; video.loop = false;
        vSrc = actx.createMediaElementSource(video); vGain = actx.createGain();
        vSrc.connect(vGain); vGain.connect(actx.destination); vGain.connect(recDest);
        setup();
      } catch (e) { W.toast(e.message); }
    }, '🎬 Video wählen (MP4, MOV, WebM …)');

    function dur() { return Math.max(0.1, te - ts); }
    function setup() {
      $('#start').hidden = true; $('#studio').hidden = false;
      st = new W.Stage($('#cv'), 1080, 1920);
      st.bg = { type: 'media', media: video, fit: video.videoWidth > video.videoHeight ? 'blur' : 'cover', zoom: 1, ox: .5, oy: .5, darken: 0, color: '#000000', color2: '#000000', angle: 0 };
      ts = 0; te = video.duration; $('#te').value = te.toFixed(1); showTrim();
      W.bgPanel(st, $('#bg'), { noMedia: true });
      $('#bg').querySelector('[data-type]').hidden = true;
      const dz = $('#bg').querySelector('[data-drop]'); if (dz) dz.remove();
      video.addEventListener('ended', () => { if (exporting) finishExport(); });
      W.layerPanel(st, $('#layers'), { timing: true, duration: dur });
      $('#layers').querySelectorAll('[data-qside]').forEach(b => b.removeAttribute('data-qside'));
      W.loadFonts().then(applyFormat);
      loop();
    }
    function applyFormat() {
      const q = +$('#q').value, oldW = st.W, oldH = st.H;
      fmt = W.FORMATS.find(f => f.id === $('#fmt').value);
      st.safe = fmt.safe || null;
      const w = Math.round(fmt.w * q / 2) * 2, h = Math.round(fmt.h * q / 2) * 2;
      st.setSize(w, h);
      for (const l of st.layers) { l.x = l.x / oldW * w; l.y = l.y / oldH * h; const k = w / oldW; if (l.size) l.size *= k; if (l.w) l.w *= k; }
      st.draw(0);
    }
    $('#fmt').addEventListener('change', applyFormat);
    $('#q').addEventListener('change', applyFormat);
    $('#safe').addEventListener('change', e => { st.showSafe = e.target.checked; });

    // ---- Wiedergabe ----
    function rel() { return Math.max(0, video.currentTime - ts); }
    function loop() {
      if (!video) return;
      if (!video.paused && video.currentTime >= te) { if (exporting) finishExport(); else { video.currentTime = ts; } }
      const t = rel();
      if (exporting) st.renderClean(t); else st.draw(t);
      if (exporting && $('#fade').checked) {
        const left = te - video.currentTime;
        if (left < 1) { st.ctx.fillStyle = `rgba(0,0,0,${1 - Math.max(0, left)})`; st.ctx.fillRect(0, 0, st.W, st.H); }
      }
      $('#tm').textContent = `${W.fmtTime(video.currentTime)} / ${W.fmtTime(video.duration)}`;
      if (!$('#pos').matches(':active')) $('#pos').value = video.currentTime / video.duration;
      if (exporting) { $('#ebar').firstChild.style.width = Math.min(100, t / dur() * 100) + '%'; applyFade(); }
      raf = requestAnimationFrame(loop);
    }
    function applyFade() {
      if (!$('#fade').checked) return;
      const left = te - video.currentTime, k = Math.max(0, Math.min(1, left / 1.5));
      vGain.gain.value = +$('#vvol').value * k;
      if (mGain) mGain.gain.value = +$('#mvol').value * k;
    }
    function setPlay(on) {
      W.audio();
      if (on) {
        if (video.currentTime < ts || video.currentTime >= te) video.currentTime = ts;
        video.play(); syncMusic(true);
        $('#play').textContent = 'Pause';
      } else { video.pause(); if (music) music.pause(); $('#play').textContent = 'Play'; }
    }
    function syncMusic(play) {
      if (!music) return;
      music.currentTime = (+$('#moff').value || 0) + rel() / video.playbackRate;
      if (play) music.play().catch(() => {});
    }
    $('#play').addEventListener('click', () => setPlay(video.paused));
    $('#pos').addEventListener('input', e => { video.currentTime = +e.target.value * video.duration; syncMusic(!video.paused); });
    const seek = d => { video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + d)); syncMusic(!video.paused); };
    $('#toS').addEventListener('click', () => { video.currentTime = ts; syncMusic(!video.paused); });
    $('#back').addEventListener('click', () => seek(-1));
    $('#fwd').addEventListener('click', () => seek(1));
    $('#fb').addEventListener('click', () => { setPlay(false); seek(-1 / 30); });
    $('#ff').addEventListener('click', () => { setPlay(false); seek(1 / 30); });
    $('#cutS').addEventListener('click', () => { $('#ts').value = video.currentTime.toFixed(1); readTrim(); W.toast('Start: ' + video.currentTime.toFixed(1) + ' s'); });
    $('#cutE').addEventListener('click', () => { $('#te').value = video.currentTime.toFixed(1); readTrim(); W.toast('Ende: ' + video.currentTime.toFixed(1) + ' s'); });
    $('#spd').addEventListener('click', () => {
      const v = [0.5, 1, 1.5, 2], n = v[(v.indexOf(video.playbackRate) + 1) % v.length];
      const b = $('#speed').querySelector(`[data-v="${n}"]`); if (b) b.click();
    });
    function showTrim() {
      if (!video || !video.duration) return;
      const tr = $('#trim'); tr.style.left = ts / video.duration * 100 + '%'; tr.style.width = (te - ts) / video.duration * 100 + '%';
    }
    const readTrim = () => {
      ts = Math.max(0, Math.min(video.duration - .1, +$('#ts').value || 0));
      te = Math.max(ts + .1, Math.min(video.duration, +$('#te').value || video.duration));
      if (video.currentTime < ts || video.currentTime > te) video.currentTime = ts;
      showTrim();
    };
    $('#ts').addEventListener('change', readTrim); $('#te').addEventListener('change', readTrim);
    $('#setS').addEventListener('click', () => { $('#ts').value = video.currentTime.toFixed(1); readTrim(); });
    $('#setE').addEventListener('click', () => { $('#te').value = video.currentTime.toFixed(1); readTrim(); });
    $('#speed').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      video.playbackRate = +b.dataset.v;
      $('#speed').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
      $('#spd').textContent = 'Tempo ' + b.textContent;
    });
    $('#vvol').addEventListener('input', e => { vGain.gain.value = +e.target.value; });

    // ---- Musik ----
    W.dropzone($('#mdrop'), 'audio/*,video/*', files => {
      if (music) { music.pause(); }
      if (!music) {
        music = new Audio(); music.preload = 'auto';
        mSrc = actx.createMediaElementSource(music); mGain = actx.createGain();
        mSrc.connect(mGain); mGain.connect(actx.destination); mGain.connect(recDest);
      }
      const u = URL.createObjectURL(files[0]); urls.push(u);
      music.src = u; music.loop = true;
      mGain.gain.value = +$('#mvol').value;
      $('#mctl').hidden = false;
      $('#mdrop').querySelector('div').textContent = '🎵 ' + files[0].name;
      if (!video.paused) syncMusic(true);
    }, '🎵 Musik hinzufügen (optional)');
    $('#mvol').addEventListener('input', e => { if (mGain) mGain.gain.value = +e.target.value; });
    $('#moff').addEventListener('change', () => syncMusic(!video.paused));
    $('#mdel').addEventListener('click', () => { if (music) { music.pause(); music.removeAttribute('src'); } $('#mctl').hidden = true; $('#mdrop').querySelector('div').textContent = '🎵 Musik hinzufügen (optional)'; if (mGain) mGain.gain.value = 0; });

    // ---- Export ----
    let chunks = [];
    $('#export').addEventListener('click', async () => {
      const type = W.pickRecorderType(true);
      if (type === null || !$('#cv').captureStream) { W.toast('Dein Browser kann keine Videos aufnehmen. Bitte aktuelles Chrome, Edge oder Safari nutzen.'); return; }
      W.audio(); setPlay(false); st.select(null);
      readTrim();
      video.currentTime = ts;
      await new Promise(r => video.addEventListener('seeked', r, { once: true }));
      const stream = $('#cv').captureStream(30);
      recDest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
      chunks = [];
      rec = new MediaRecorder(stream, Object.assign({ videoBitsPerSecond: st.W >= 1000 ? 10e6 : 6e6 }, type ? { mimeType: type } : {}));
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        stream.getVideoTracks().forEach(t => t.stop());
        if (!chunks.length || rec.cancelled) return;
        const mime = rec.mimeType || type || 'video/webm', ext = mime.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(chunks, { type: mime }), url = URL.createObjectURL(blob); urls.push(url);
        const name = `video-${fmt.id}-${new Date().toISOString().slice(0, 10)}.${ext}`;
        $('#result').innerHTML = `<video src="${url}" controls playsinline style="max-width:100%;max-height:50vh;border-radius:10px"></video>
          <div class="row" style="margin-top:.5rem"><button class="btn" id="dl" type="button">⬇ ${ext.toUpperCase()} speichern (${W.fmtBytes(blob.size)})</button>${navigator.canShare ? '<button class="btn ghost" id="sh" type="button">Teilen</button>' : ''}</div>
          ${ext === 'webm' ? '<small class="muted">Dein Browser erzeugt WebM. Für Instagram/TikTok am besten Safari oder aktuelles Chrome nutzen (MP4).</small>' : ''}`;
        $('#dl').addEventListener('click', () => W.download(blob, name));
        const sh = $('#sh'); if (sh) sh.addEventListener('click', () => { const f = new File([blob], name, { type: mime }); if (navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(() => {}); });
      };
      exporting = true;
      $('#export').disabled = true; $('#cancel').hidden = false; $('#ebar').hidden = false; $('#estat').textContent = 'Wird aufgenommen – Seite offen lassen …';
      rec.start(500);
      setPlay(true);
    });
    function finishExport(cancel) {
      if (!exporting) return;
      exporting = false;
      if (rec) { rec.cancelled = !!cancel; if (rec.state !== 'inactive') rec.stop(); }
      setPlay(false);
      vGain.gain.value = +$('#vvol').value; if (mGain && !$('#mctl').hidden) mGain.gain.value = +$('#mvol').value;
      $('#export').disabled = false; $('#cancel').hidden = true; $('#estat').textContent = cancel ? 'Abgebrochen.' : 'Fertig ✔';
      setTimeout(() => { $('#ebar').hidden = true; }, 800);
    }
    $('#cancel').addEventListener('click', () => finishExport(true));

    return () => {
      cancelAnimationFrame(raf); exporting = false;
      if (rec && rec.state !== 'inactive') { rec.cancelled = true; rec.stop(); }
      if (video) { video.pause(); }
      if (music) music.pause();
      try { if (vSrc) vSrc.disconnect(); if (mSrc) mSrc.disconnect(); } catch (e) {}
      urls.forEach(u => URL.revokeObjectURL(u));
    };
  }
});
