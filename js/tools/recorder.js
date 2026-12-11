/* Sprach-Rekorder: Mikrofonaufnahme für Voiceover, Podcast, Sprachnotiz */
W.register({
  id: 'rekorder', cat: 'medien', ico: '🎙️', name: 'Sprach-Rekorder',
  desc: 'Voiceover, Podcast & Sprachnotizen aufnehmen – als MP3 speichern.',
  keywords: 'mikrofon aufnahme voiceover podcast sprachnotiz diktat',
  render(el) {
    el.innerHTML = `
    <div class="grid two">
      <div class="card stack" style="text-align:center">
        <div class="big-display" id="t" style="font-size:clamp(2.5rem,9vw,5rem)">0:00</div>
        <div class="meter-big"><i id="lvl" style="width:0;background:var(--ok)"></i></div>
        <div class="row" style="justify-content:center">
          <button class="btn big" id="rec" type="button">⏺ Aufnahme</button>
          <button class="btn big ghost" id="pause" type="button" disabled>⏸ Pause</button>
        </div>
        <label class="row" style="justify-content:center"><input type="checkbox" id="ns" checked> Rauschunterdrückung & Echo-Filter</label>
        <p class="muted" style="font-size:.85rem">Aufnahmen bleiben nur bis zum Schließen der Seite hier – lade sie herunter, um sie zu behalten.</p>
      </div>
      <div class="card"><h3>Aufnahmen</h3><ul class="list" id="list"><li class="empty">Noch nichts aufgenommen.</li></ul></div>
    </div>`;
    const $ = s => el.querySelector(s);
    let stream = null, rec = null, chunks = [], t0 = 0, acc = 0, tick = null, raf = null, analyser = null, srcNode = null, count = 0;

    async function startRec() {
      try {
        const ns = $('#ns').checked;
        stream = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: ns, echoCancellation: ns, autoGainControl: ns } });
      } catch (e) { W.toast('Kein Zugriff aufs Mikrofon – bitte im Browser erlauben.'); return; }
      const ctx = W.audio();
      srcNode = ctx.createMediaStreamSource(stream);
      analyser = ctx.createAnalyser(); analyser.fftSize = 1024; srcNode.connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      const loop = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0; for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; sum += v * v; }
        const level = Math.min(1, Math.sqrt(sum / data.length) * 4);
        $('#lvl').style.width = level * 100 + '%';
        $('#lvl').style.background = level > .85 ? 'var(--bad)' : level > .6 ? 'var(--warn)' : 'var(--ok)';
        raf = requestAnimationFrame(loop);
      };
      loop();
      chunks = []; acc = 0;
      rec = new MediaRecorder(stream);
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      rec.onstop = finish;
      rec.start(500); t0 = Date.now();
      tick = setInterval(() => { $('#t').textContent = W.fmtTime((acc + (rec.state === 'recording' ? Date.now() - t0 : 0)) / 1000); }, 250);
      $('#rec').textContent = '⏹ Stopp'; $('#rec').classList.add('on'); $('#pause').disabled = false;
    }
    function stopStream() {
      cancelAnimationFrame(raf); clearInterval(tick);
      if (srcNode) srcNode.disconnect();
      if (stream) stream.getTracks().forEach(t => t.stop());
      stream = null; $('#lvl').style.width = 0;
    }
    function finish() {
      stopStream();
      $('#rec').textContent = '⏺ Aufnahme'; $('#rec').classList.remove('on');
      $('#pause').disabled = true; $('#pause').textContent = '⏸ Pause';
      const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
      const url = URL.createObjectURL(blob);
      const name = `aufnahme-${++count}-${new Date().toLocaleTimeString('de-DE').replace(/:/g, '-')}`;
      const list = $('#list'); if (list.querySelector('.empty')) list.innerHTML = '';
      const li = document.createElement('li');
      li.innerHTML = `<div class="row"><input type="text" value="${name}" class="nm" style="flex:1"></div>
        <audio controls src="${url}" style="width:100%;margin:.5rem 0"></audio>
        <div class="row"><button class="btn small mp3" type="button">⬇ MP3</button><button class="btn ghost small wav" type="button">⬇ WAV</button><button class="btn ghost small orig" type="button">⬇ WebM</button><span class="spacer"></span><button class="btn danger small del" type="button">🗑</button></div>`;
      const nm = () => li.querySelector('.nm').value.trim() || name;
      const decode = async () => W.audio().decodeAudioData(await blob.arrayBuffer());
      li.querySelector('.orig').addEventListener('click', () => W.download(blob, nm() + '.webm'));
      li.querySelector('.wav').addEventListener('click', async () => W.download(W.encodeWav(await decode()), nm() + '.wav'));
      li.querySelector('.mp3').addEventListener('click', async e => {
        const b = e.currentTarget; b.disabled = true; b.textContent = '…';
        try { W.download(await W.encodeMp3(await decode(), 128), nm() + '.mp3'); } catch (err) { W.toast('Fehler: ' + err.message); }
        b.disabled = false; b.textContent = '⬇ MP3';
      });
      li.querySelector('.del').addEventListener('click', () => { URL.revokeObjectURL(url); li.remove(); });
      list.prepend(li);
    }
    $('#rec').addEventListener('click', () => { if (rec && rec.state !== 'inactive') rec.stop(); else startRec(); });
    $('#pause').addEventListener('click', () => {
      if (!rec) return;
      if (rec.state === 'recording') { rec.pause(); acc += Date.now() - t0; $('#pause').textContent = '▶ Weiter'; }
      else if (rec.state === 'paused') { rec.resume(); t0 = Date.now(); $('#pause').textContent = '⏸ Pause'; }
    });
    return () => { if (rec && rec.state !== 'inactive') { rec.onstop = null; rec.stop(); } stopStream(); };
  }
});
