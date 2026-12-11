/* Musik-Mixer: zwei Decks, EQ, Tempo, Crossfader, Sound-Pads, Aufnahme */
W.register({
  id: 'mixer', cat: 'medien', ico: '🎛️', name: 'Musik-Mixer',
  desc: 'Zwei Decks mit EQ, Tempo und Crossfader – Mix aufnehmen als MP3.',
  keywords: 'dj mix musik audio crossfader equalizer aufnahme',
  render(el) {
    const ctx = W.audio();
    const master = ctx.createGain();
    const analyser = ctx.createAnalyser(); analyser.fftSize = 512;
    const recDest = ctx.createMediaStreamDestination();
    master.connect(analyser); analyser.connect(ctx.destination); master.connect(recDest);

    const deckHtml = id => `
      <div class="card deck" id="deck${id}">
        <h3><span class="chip accent">Deck ${id}</span> <span class="title muted" style="font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1">kein Titel geladen</span></h3>
        <div class="drop"></div>
        <canvas class="wave" width="800" height="90" style="margin-top:.7rem"></canvas>
        <div class="row between" style="margin:.4rem 0 .6rem"><span class="time pos">0:00</span><span class="time dur">0:00</span></div>
        <div class="row">
          <button class="btn play" type="button" disabled>▶ Play</button>
          <button class="btn ghost small cue-set" type="button" disabled title="Cue-Punkt an aktueller Stelle setzen">📍 Cue setzen</button>
          <button class="btn ghost small cue-go" type="button" disabled title="Zum Cue-Punkt springen">⏮ Cue</button>
          <label class="row" style="font-size:.85rem"><input type="checkbox" class="loop"> Loop</label>
        </div>
        <hr>
        <div class="knobs">
          <label>Lautstärke <input type="range" class="vol" min="0" max="1.5" step="0.01" value="1"></label>
          <label>Tempo <b class="tempoV">100 %</b><input type="range" class="tempo" min="0.5" max="1.5" step="0.01" value="1"></label>
          <label>Höhen <input type="range" class="hi" min="-24" max="12" step="0.5" value="0"></label>
          <label>Mitten <input type="range" class="mid" min="-24" max="12" step="0.5" value="0"></label>
          <label>Bässe <input type="range" class="lo" min="-24" max="12" step="0.5" value="0"></label>
        </div>
        <label class="row" style="font-size:.85rem;margin-top:.5rem"><input type="checkbox" class="keylock" checked> Tonhöhe bei Tempoänderung halten</label>
      </div>`;

    el.innerHTML = `
      <div class="grid two">${deckHtml('A')}${deckHtml('B')}</div>
      <div class="card" style="margin-top:1rem">
        <div class="grid three" style="align-items:end">
          <label class="field"><span>Crossfader  A ⟷ B</span><input type="range" id="xf" min="0" max="1" step="0.01" value="0.5"></label>
          <label class="field"><span>Master-Lautstärke</span><input type="range" id="mv" min="0" max="1.5" step="0.01" value="1"></label>
          <div><span class="muted" style="font-size:.82rem;font-weight:600">Pegel</span><div class="vu"><i id="vu" style="width:100%"></i></div></div>
        </div>
        <div class="row" style="margin-top:.9rem">
          <button class="btn ghost small" id="xfA" type="button">⇤ ganz A</button>
          <button class="btn ghost small" id="xfMid" type="button">Mitte</button>
          <button class="btn ghost small" id="xfB" type="button">ganz B ⇥</button>
          <button class="btn soft small" id="auto" type="button">🔀 Automatisch überblenden (8 s)</button>
        </div>
      </div>
      <div class="grid two" style="margin-top:1rem">
        <div class="card">
          <h3>🥁 Sound-Pads</h3>
          <p class="muted" style="font-size:.85rem">Tasten 1–8 auf der Tastatur funktionieren auch.</p>
          <div class="grid keep" style="grid-template-columns:repeat(4,1fr);gap:.5rem" id="pads"></div>
        </div>
        <div class="card stack">
          <h3>⏺ Mix aufnehmen</h3>
          <div class="row">
            <button class="btn" id="rec" type="button">⏺ Aufnahme starten</button>
            <span class="time" id="recT"></span>
          </div>
          <ul class="list" id="takes"></ul>
        </div>
      </div>
      <p class="muted" style="font-size:.82rem;margin-top:1rem">Hinweis: Nutze nur Musik, an der du die Rechte hast (eigene Musik, lizenzfreie oder GEMA-freie Titel), wenn du Mixe veröffentlichst.</p>`;

    const $ = s => el.querySelector(s);
    const decks = {};
    const rafs = new Set();

    function makeDeck(id) {
      const root = $('#deck' + id);
      const q = s => root.querySelector(s);
      const audioEl = new Audio();
      audioEl.crossOrigin = 'anonymous';
      const src = ctx.createMediaElementSource(audioEl);
      const lo = ctx.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 250;
      const mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 1000; mid.Q.value = 0.9;
      const hi = ctx.createBiquadFilter(); hi.type = 'highshelf'; hi.frequency.value = 4000;
      const vol = ctx.createGain(), xf = ctx.createGain();
      src.connect(lo).connect(mid).connect(hi).connect(vol).connect(xf).connect(master);
      const d = { id, audioEl, lo, mid, hi, vol, xf, peaks: null, cue: 0, url: null };
      const cv = q('.wave'), c2 = cv.getContext('2d');

      function drawWave() {
        const w = cv.width = cv.clientWidth * devicePixelRatio || 800;
        const h = cv.height = 90 * devicePixelRatio;
        c2.clearRect(0, 0, w, h);
        const styles = getComputedStyle(document.documentElement);
        const acc = styles.getPropertyValue('--accent').trim() || '#4f46e5';
        const mut = styles.getPropertyValue('--muted').trim() || '#888';
        const dur = audioEl.duration || 0, pos = audioEl.currentTime || 0;
        const px = dur ? pos / dur * w : 0;
        if (d.peaks) {
          const n = d.peaks.length;
          for (let x = 0; x < w; x++) {
            const p = d.peaks[Math.floor(x / w * n)] || 0;
            const bh = Math.max(1, p * h * 0.95);
            c2.fillStyle = x < px ? acc : mut;
            c2.globalAlpha = x < px ? 1 : .45;
            c2.fillRect(x, (h - bh) / 2, 1, bh);
          }
          c2.globalAlpha = 1;
        }
        if (dur && d.cue) {
          c2.fillStyle = '#f59e0b';
          c2.fillRect(d.cue / dur * w - 1, 0, 2 * devicePixelRatio, h);
        }
        c2.fillStyle = '#ef4444';
        c2.fillRect(px - 1, 0, 2 * devicePixelRatio, h);
        q('.pos').textContent = W.fmtTime(pos);
      }
      d.drawWave = drawWave;

      W.dropzone(q('.drop'), 'audio/*,video/*', async files => {
        const f = files[0];
        if (d.url) URL.revokeObjectURL(d.url);
        d.url = URL.createObjectURL(f);
        audioEl.src = d.url;
        audioEl.preservesPitch = q('.keylock').checked;
        q('.title').textContent = f.name;
        d.cue = 0; d.peaks = null;
        root.querySelectorAll('button').forEach(b => b.disabled = false);
        try {
          const buf = await ctx.decodeAudioData(await f.arrayBuffer());
          const ch = buf.getChannelData(0), N = 1600, step = Math.floor(ch.length / N) || 1;
          const peaks = new Float32Array(N); let max = 0;
          for (let i = 0; i < N; i++) {
            let m = 0;
            for (let j = i * step, e = Math.min(ch.length, j + step); j < e; j += 16) { const v = Math.abs(ch[j]); if (v > m) m = v; }
            peaks[i] = m; if (m > max) max = m;
          }
          if (max) for (let i = 0; i < N; i++) peaks[i] /= max;
          d.peaks = peaks; drawWave();
        } catch (e) { W.toast('Wellenform konnte nicht berechnet werden – Abspielen geht trotzdem.'); }
      }, '🎵 Musikdatei hierher ziehen oder <u>auswählen</u>');

      audioEl.addEventListener('loadedmetadata', () => { q('.dur').textContent = W.fmtTime(audioEl.duration); drawWave(); });
      audioEl.addEventListener('ended', () => { q('.play').textContent = '▶ Play'; });
      q('.play').addEventListener('click', () => {
        W.audio();
        if (audioEl.paused) { audioEl.play(); q('.play').textContent = '⏸ Pause'; }
        else { audioEl.pause(); q('.play').textContent = '▶ Play'; }
      });
      q('.cue-set').addEventListener('click', () => { d.cue = audioEl.currentTime; drawWave(); W.toast(`Cue Deck ${id}: ${W.fmtTime(d.cue)}`); });
      q('.cue-go').addEventListener('click', () => { audioEl.currentTime = d.cue; drawWave(); });
      q('.loop').addEventListener('change', e => { audioEl.loop = e.target.checked; });
      cv.addEventListener('click', e => {
        if (!audioEl.duration) return;
        const r = cv.getBoundingClientRect();
        audioEl.currentTime = (e.clientX - r.left) / r.width * audioEl.duration;
        drawWave();
      });
      q('.vol').addEventListener('input', e => { vol.gain.value = +e.target.value; });
      q('.tempo').addEventListener('input', e => { audioEl.playbackRate = +e.target.value; q('.tempoV').textContent = Math.round(e.target.value * 100) + ' %'; });
      q('.tempo').addEventListener('dblclick', e => { e.target.value = 1; audioEl.playbackRate = 1; q('.tempoV').textContent = '100 %'; });
      q('.keylock').addEventListener('change', e => { audioEl.preservesPitch = e.target.checked; audioEl.webkitPreservesPitch = e.target.checked; });
      [['hi', hi], ['mid', mid], ['lo', lo]].forEach(([k, node]) => {
        q('.' + k).addEventListener('input', e => { node.gain.value = +e.target.value; });
        q('.' + k).addEventListener('dblclick', e => { e.target.value = 0; node.gain.value = 0; });
      });
      decks[id] = d;
    }
    makeDeck('A'); makeDeck('B');

    function setXf(x) {
      $('#xf').value = x;
      decks.A.xf.gain.value = Math.cos(x * Math.PI / 2);
      decks.B.xf.gain.value = Math.sin(x * Math.PI / 2);
    }
    setXf(0.5);
    $('#xf').addEventListener('input', e => setXf(+e.target.value));
    $('#xfA').addEventListener('click', () => setXf(0));
    $('#xfMid').addEventListener('click', () => setXf(0.5));
    $('#xfB').addEventListener('click', () => setXf(1));
    $('#mv').addEventListener('input', e => { master.gain.value = +e.target.value; });
    let autoTimer = null;
    $('#auto').addEventListener('click', () => {
      clearInterval(autoTimer);
      const from = +$('#xf').value, to = from < 0.5 ? 1 : 0, t0 = performance.now();
      const target = to === 1 ? decks.B : decks.A;
      if (target.audioEl.src && target.audioEl.paused) { target.audioEl.play(); $('#deck' + target.id + ' .play').textContent = '⏸ Pause'; }
      autoTimer = setInterval(() => {
        const k = Math.min(1, (performance.now() - t0) / 8000);
        setXf(from + (to - from) * k);
        if (k >= 1) clearInterval(autoTimer);
      }, 40);
    });

    // ---- Sound-Pads (synthetisch erzeugt, keine Fremdsamples) ----
    const PADS = [
      ['Kick', t => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + .25); g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(.001, t + .4); o.connect(g).connect(master); o.start(t); o.stop(t + .4); }],
      ['Snare', t => noise(t, .2, 'highpass', 1500, .8)],
      ['Hi-Hat', t => noise(t, .06, 'highpass', 7000, .5)],
      ['Clap', t => { for (let i = 0; i < 3; i++) noise(t + i * .012, .12, 'bandpass', 1200, .9); }],
      ['Horn', t => { [440, 554, 659].forEach(f => tone(t, f, .7, 'sawtooth', .15)); }],
      ['Laser', t => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(1800, t); o.frequency.exponentialRampToValueAtTime(120, t + .35); g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t + .38); o.connect(g).connect(master); o.start(t); o.stop(t + .4); }],
      ['Rise', t => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(100, t); o.frequency.exponentialRampToValueAtTime(1600, t + 2); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.18, t + 1.9); g.gain.exponentialRampToValueAtTime(.001, t + 2.05); o.connect(g).connect(master); o.start(t); o.stop(t + 2.1); }],
      ['Bass', t => tone(t, 55, .5, 'triangle', .8)]
    ];
    function tone(t, f, dur, type, gain) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      o.connect(g).connect(master); o.start(t); o.stop(t + dur + .02);
    }
    function noise(t, dur, ftype, freq, gain) {
      const len = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, len, ctx.sampleRate), ch = b.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = b; f.type = ftype; f.frequency.value = freq;
      g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      s.connect(f).connect(g).connect(master); s.start(t);
    }
    $('#pads').innerHTML = PADS.map((p, i) => `<button class="btn soft" data-p="${i}" type="button" style="height:58px">${p[0]}<br><small>${i + 1}</small></button>`).join('');
    const hit = i => { W.audio(); PADS[i][1](ctx.currentTime + 0.01); };
    $('#pads').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) hit(+b.dataset.p); });
    const onKey = e => {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= 8) hit(n - 1);
    };
    document.addEventListener('keydown', onKey);

    // ---- Aufnahme ----
    let rec = null, chunks = [], recStart = 0, recTick = null;
    $('#rec').addEventListener('click', () => {
      if (rec && rec.state === 'recording') { rec.stop(); return; }
      if (!window.MediaRecorder) { W.toast('Aufnahme wird von diesem Browser nicht unterstützt.'); return; }
      chunks = [];
      rec = new MediaRecorder(recDest.stream);
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        clearInterval(recTick); $('#recT').textContent = '';
        $('#rec').textContent = '⏺ Aufnahme starten'; $('#rec').classList.remove('on');
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        const name = 'mix-' + new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-');
        const li = document.createElement('li');
        li.innerHTML = `<div class="row"><b style="flex:1">${name}</b><span class="muted">${W.fmtBytes(blob.size)}</span></div>
          <audio controls src="${url}" style="width:100%;margin:.4rem 0"></audio>
          <div class="row"><button class="btn small mp3" type="button">⬇ Als MP3</button><button class="btn ghost small orig" type="button">⬇ Original (WebM)</button></div>`;
        li.querySelector('.orig').addEventListener('click', () => W.download(blob, name + '.webm'));
        li.querySelector('.mp3').addEventListener('click', async ev => {
          const btn = ev.currentTarget; btn.disabled = true; btn.textContent = 'Wandle um …';
          try {
            const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
            const mp3 = await W.encodeMp3(buf, 192, p => { btn.textContent = `Wandle um … ${Math.round(p * 100)} %`; });
            W.download(mp3, name + '.mp3');
          } catch (e) { W.toast('MP3-Umwandlung fehlgeschlagen: ' + e.message); }
          btn.disabled = false; btn.textContent = '⬇ Als MP3';
        });
        $('#takes').prepend(li);
      };
      rec.start(1000); recStart = Date.now();
      $('#rec').textContent = '⏹ Aufnahme stoppen'; $('#rec').classList.add('on');
      recTick = setInterval(() => { $('#recT').textContent = '● ' + W.fmtTime((Date.now() - recStart) / 1000); }, 500);
    });

    // ---- Animation ----
    const data = new Uint8Array(analyser.fftSize);
    let raf;
    const loop = () => {
      analyser.getByteTimeDomainData(data);
      let peak = 0;
      for (let i = 0; i < data.length; i++) { const v = Math.abs(data[i] - 128) / 128; if (v > peak) peak = v; }
      $('#vu').style.width = (100 - Math.min(100, peak * 110)) + '%';
      for (const k in decks) if (!decks[k].audioEl.paused) decks[k].drawWave();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onResize = W.debounce(() => { decks.A.drawWave(); decks.B.drawWave(); }, 150);
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf); clearInterval(autoTimer); clearInterval(recTick);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      if (rec && rec.state === 'recording') rec.stop();
      for (const k in decks) { decks[k].audioEl.pause(); decks[k].audioEl.src = ''; if (decks[k].url) URL.revokeObjectURL(decks[k].url); }
      try { master.disconnect(); analyser.disconnect(); } catch (e) {}
    };
  }
});
