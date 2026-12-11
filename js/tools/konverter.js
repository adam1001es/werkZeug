/* Audio-Konverter: Video/Audio → MP3 oder WAV, mit Schnitt, Fade und Normalisieren */
(function () {
  function toInt16(f32) {
    const out = new Int16Array(f32.length);
    for (let i = 0; i < f32.length; i++) {
      const s = Math.max(-1, Math.min(1, f32[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }

  /** AudioBuffer → MP3-Blob (lamejs wird erst bei Bedarf geladen) */
  W.encodeMp3 = async function (buf, kbps, onProgress) {
    await W.loadScript('vendor/lame.min.js');
    const channels = Math.min(2, buf.numberOfChannels);
    const enc = new lamejs.Mp3Encoder(channels, buf.sampleRate, kbps || 192);
    const L = toInt16(buf.getChannelData(0));
    const R = channels > 1 ? toInt16(buf.getChannelData(1)) : null;
    const block = 1152, parts = [];
    const chunk = block * 200;
    for (let i = 0; i < L.length; i += chunk) {
      const end = Math.min(L.length, i + chunk);
      for (let j = i; j < end; j += block) {
        const l = L.subarray(j, Math.min(end, j + block));
        const mp3 = R ? enc.encodeBuffer(l, R.subarray(j, Math.min(end, j + block))) : enc.encodeBuffer(l);
        if (mp3.length) parts.push(new Uint8Array(mp3));
      }
      if (onProgress) onProgress(end / L.length);
      await new Promise(r => setTimeout(r, 0));
    }
    const last = enc.flush();
    if (last.length) parts.push(new Uint8Array(last));
    return new Blob(parts, { type: 'audio/mpeg' });
  };

  /** AudioBuffer → WAV-Blob (16 Bit PCM) */
  W.encodeWav = function (buf) {
    const ch = buf.numberOfChannels, sr = buf.sampleRate, n = buf.length;
    const dv = new DataView(new ArrayBuffer(44 + n * ch * 2));
    const ws = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    ws(0, 'RIFF'); dv.setUint32(4, 36 + n * ch * 2, true); ws(8, 'WAVE'); ws(12, 'fmt ');
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true);
    dv.setUint32(24, sr, true); dv.setUint32(28, sr * ch * 2, true); dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true);
    ws(36, 'data'); dv.setUint32(40, n * ch * 2, true);
    const data = []; for (let c = 0; c < ch; c++) data.push(buf.getChannelData(c));
    let o = 44;
    for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) {
      const s = Math.max(-1, Math.min(1, data[c][i]));
      dv.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2;
    }
    return new Blob([dv], { type: 'audio/wav' });
  };

  W.register({
    id: 'konverter', cat: 'medien', ico: '🎧', name: 'MP3-Konverter',
    desc: 'Ton aus Videos holen, Audio schneiden und als MP3 oder WAV speichern.',
    keywords: 'mp3 wav konvertieren video audio extrahieren schneiden trimmen umwandeln',
    render(el) {
      el.innerHTML = `
      <div class="grid side">
        <div class="card stack">
          <div id="drop"></div>
          <div class="row"><input type="url" id="link" placeholder="oder Link einfügen: https://…/video.mp4" style="flex:1"><button class="btn" id="linkGo" type="button">Laden</button></div>
          <div class="bar" id="linkBar" hidden><i></i></div>
          <div id="fileInfo" class="muted"></div>
        </div>
        <div class="card stack" id="editor" hidden>
          <h3 id="fname"></h3>
          <audio id="player" controls style="width:100%"></audio>
          <div class="grid two">
            <label class="field"><span>Start (Sekunden)</span><input type="number" id="start" min="0" step="0.1" value="0"></label>
            <label class="field"><span>Ende (Sekunden)</span><input type="number" id="end" min="0" step="0.1"></label>
          </div>
          <div class="row">
            <button class="btn ghost small" id="setStart" type="button">⏱ Start = Abspielposition</button>
            <button class="btn ghost small" id="setEnd" type="button">⏱ Ende = Abspielposition</button>
          </div>
          <div class="grid two">
            <label class="field"><span>Einblenden (Sek.)</span><input type="number" id="fadeIn" min="0" step="0.5" value="0"></label>
            <label class="field"><span>Ausblenden (Sek.)</span><input type="number" id="fadeOut" min="0" step="0.5" value="0"></label>
          </div>
          <div class="row">
            <label class="row"><input type="checkbox" id="norm"> Lautstärke normalisieren</label>
            <label class="row"><input type="checkbox" id="mono"> Mono (kleinere Datei)</label>
          </div>
          <div class="grid two">
            <label class="field"><span>Format</span><select id="fmt"><option value="mp3">MP3</option><option value="wav">WAV (verlustfrei)</option></select></label>
            <label class="field"><span>MP3-Qualität</span><select id="kbps"><option value="96">96 kbit/s – Sprache</option><option value="128">128 kbit/s – gut</option><option value="192" selected>192 kbit/s – sehr gut</option><option value="320">320 kbit/s – beste</option></select></label>
          </div>
          <div class="bar" id="bar" hidden><i></i></div>
          <div class="row"><button class="btn big" id="go" type="button">⬇ Umwandeln & speichern</button><span class="muted" id="est"></span></div>
        </div>
      </div>`;
      const $ = s => el.querySelector(s);
      let buffer = null, file = null, url = null;

      async function loadLink() {
        const url = $('#link').value.trim();
        if (!/^https?:\/\//i.test(url)) { W.toast('Bitte einen vollständigen Link mit https:// eingeben.'); return; }
        if (/youtube\.com|youtu\.be|instagram\.com|tiktok\.com|facebook\.com|twitter\.com|x\.com|spotify\.com|soundcloud\.com/i.test(url)) {
          $('#fileInfo').textContent = 'Streaming- und Social-Media-Links werden nicht unterstützt – nur direkte Datei-Links.';
          return;
        }
        const btn = $('#linkGo'), bar = $('#linkBar');
        btn.disabled = true; bar.hidden = false; bar.firstChild.style.width = '0';
        $('#fileInfo').textContent = 'Lade …';
        try {
          const res = await fetch(url);
          if (!res.ok) throw new Error('Server antwortet mit ' + res.status);
          const total = +res.headers.get('content-length') || 0, reader = res.body.getReader(), parts = [];
          let got = 0;
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            parts.push(value); got += value.length;
            bar.firstChild.style.width = total ? (got / total * 100) + '%' : '50%';
            $('#fileInfo').textContent = `Lade … ${W.fmtBytes(got)}${total ? ' von ' + W.fmtBytes(total) : ''}`;
          }
          let name = 'link-audio';
          try { name = decodeURIComponent(new URL(url).pathname.split('/').pop()) || name; } catch (e) {}
          await loadFile(new File(parts, name, { type: res.headers.get('content-type') || '' }));
        } catch (e) {
          $('#fileInfo').textContent = 'Dieser Link lässt sich nicht direkt laden (der Server erlaubt es nicht oder es ist kein direkter Datei-Link). Lade die Datei zuerst herunter und wähle sie dann oben aus.';
        }
        btn.disabled = false; setTimeout(() => { bar.hidden = true; }, 800);
      }
      $('#linkGo').addEventListener('click', loadLink);
      $('#link').addEventListener('keydown', e => { if (e.key === 'Enter') loadLink(); });

      W.dropzone($('#drop'), 'audio/*,video/*', files => loadFile(files[0]), '🎬 Video- oder Audiodatei hierher ziehen oder <u>auswählen</u>');

      async function loadFile(f) {
        file = f;
        $('#fileInfo').textContent = 'Lese Datei …';
        try {
          buffer = await W.audio().decodeAudioData(await file.arrayBuffer());
        } catch (e) {
          buffer = null;
          $('#fileInfo').textContent = 'Diese Datei konnte nicht gelesen werden (Format wird vom Browser nicht unterstützt oder enthält keine Tonspur).';
          $('#editor').hidden = true;
          return;
        }
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(file);
        $('#player').src = url;
        $('#fname').textContent = file.name;
        $('#start').value = 0; $('#end').value = buffer.duration.toFixed(1);
        $('#fileInfo').innerHTML = `<b>${W.esc(file.name)}</b><br>${W.fmtTime(buffer.duration)} · ${buffer.numberOfChannels} Kanal/Kanäle · ${buffer.sampleRate} Hz · ${W.fmtBytes(file.size)}`;
        $('#editor').hidden = false; est();
      }

      $('#setStart').addEventListener('click', () => { $('#start').value = $('#player').currentTime.toFixed(1); est(); });
      $('#setEnd').addEventListener('click', () => { $('#end').value = $('#player').currentTime.toFixed(1); est(); });
      ['start', 'end', 'fmt', 'kbps', 'mono'].forEach(id => $('#' + id).addEventListener('input', est));
      function range() {
        const s = Math.max(0, +$('#start').value || 0);
        const e = Math.min(buffer.duration, +$('#end').value || buffer.duration);
        return [s, Math.max(s + 0.05, e)];
      }
      function est() {
        if (!buffer) return;
        const [s, e] = range(), d = e - s;
        const ch = $('#mono').checked ? 1 : Math.min(2, buffer.numberOfChannels);
        const bytes = $('#fmt').value === 'mp3' ? d * +$('#kbps').value * 125 : d * buffer.sampleRate * ch * 2;
        $('#est').textContent = `${W.fmtTime(d)} · ca. ${W.fmtBytes(bytes)}`;
        $('#kbps').disabled = $('#fmt').value !== 'mp3';
      }

      function process() {
        const [s, e] = range(), sr = buffer.sampleRate;
        const a = Math.floor(s * sr), b = Math.floor(e * sr), n = b - a;
        const mono = $('#mono').checked;
        const ch = mono ? 1 : Math.min(2, buffer.numberOfChannels);
        const out = new AudioBuffer({ length: n, numberOfChannels: ch, sampleRate: sr });
        const chans = [];
        for (let c = 0; c < ch; c++) chans.push(out.getChannelData(c));
        if (mono) {
          const k = buffer.numberOfChannels;
          for (let c = 0; c < k; c++) { const src = buffer.getChannelData(c); for (let i = 0; i < n; i++) chans[0][i] += src[a + i] / k; }
        } else {
          for (let c = 0; c < ch; c++) chans[c].set(buffer.getChannelData(c).subarray(a, b));
        }
        let gain = 1;
        if ($('#norm').checked) {
          let peak = 0;
          for (const d of chans) for (let i = 0; i < n; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; }
          if (peak > 0) gain = 0.98 / peak;
        }
        const fi = Math.floor((+$('#fadeIn').value || 0) * sr), fo = Math.floor((+$('#fadeOut').value || 0) * sr);
        for (const d of chans) for (let i = 0; i < n; i++) {
          let g = gain;
          if (fi && i < fi) g *= i / fi;
          if (fo && i > n - fo) g *= (n - i) / fo;
          d[i] *= g;
        }
        return out;
      }

      $('#go').addEventListener('click', async () => {
        if (!buffer) return;
        const btn = $('#go'), bar = $('#bar');
        btn.disabled = true; bar.hidden = false; bar.firstChild.style.width = '0';
        try {
          const out = process();
          const base = file.name.replace(/\.[^.]+$/, '');
          if ($('#fmt').value === 'wav') {
            W.download(W.encodeWav(out), base + '.wav');
          } else {
            const blob = await W.encodeMp3(out, +$('#kbps').value, p => { bar.firstChild.style.width = (p * 100) + '%'; });
            W.download(blob, base + '.mp3');
          }
          bar.firstChild.style.width = '100%';
          W.toast('Fertig ✔');
        } catch (e) { W.toast('Fehler: ' + e.message); console.error(e); }
        btn.disabled = false;
        setTimeout(() => { bar.hidden = true; }, 1200);
      });

      return () => { if (url) URL.revokeObjectURL(url); };
    }
  });
})();
