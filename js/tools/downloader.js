/* Datei-Downloader für direkte Links */
W.register({
  id: 'downloader', cat: 'medien', ico: '⬇️', name: 'Datei-Downloader',
  desc: 'Videos, MP3s, Bilder & PDFs von direkten Links speichern – mit Verlauf.',
  keywords: 'download video mp3 herunterladen link url datei',
  render(el) {
    el.innerHTML = `
    <div class="grid side">
      <div class="card stack">
        <label class="field"><span>Direkter Link zur Datei</span><input type="url" id="url" placeholder="https://beispiel.de/video.mp4"></label>
        <label class="field"><span>Dateiname (optional)</span><input type="text" id="name" placeholder="wird automatisch erkannt"></label>
        <div class="row"><button class="btn" id="go" type="button">⬇ Herunterladen</button><button class="btn ghost" id="paste" type="button">📋 Einfügen</button></div>
        <div class="bar" id="bar" hidden><i></i></div>
        <div id="status" class="muted" style="font-size:.9rem"></div>
        <div class="note warn" style="font-size:.85rem">
          <b>Was geht – was nicht:</b> Dieses Werkzeug lädt Dateien, die unter einem <b>direkten Link</b> liegen (endet z. B. auf .mp4, .mp3, .jpg, .pdf).
          Videos von YouTube, Instagram, TikTok & Co. können damit nicht geladen werden – das verbieten deren Nutzungsbedingungen, und die Plattformen sperren es technisch.
          Nutze dafür die offiziellen Download-/Offline-Funktionen der Apps oder lade deine <b>eigenen</b> Inhalte im Kontobereich herunter („Daten exportieren“).
        </div>
        <div class="note" style="font-size:.85rem"><b>Tipp:</b> Ton aus einem gespeicherten Video holen? → <a href="#/konverter">MP3-Konverter</a></div>
      </div>
      <div class="card">
        <div class="row between"><h3>Verlauf</h3><button class="btn ghost small" id="clr" type="button">Leeren</button></div>
        <ul class="list" id="hist"></ul>
      </div>
    </div>`;
    const $ = s => el.querySelector(s);
    let hist = W.load('dl:hist', []);
    let ctrl = null;

    function drawHist() {
      $('#hist').innerHTML = hist.length ? hist.map((h, i) => `<li class="row">
        <div style="flex:1;min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${W.esc(h.name)}</b>
        <small class="muted" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${W.esc(h.url)}</small>
        <small class="muted">${W.fmtDate(h.t)} · ${h.size ? W.fmtBytes(h.size) : 'über Browser'}</small></div>
        <button class="btn ghost small" data-re="${i}" type="button" title="Erneut laden">↻</button></li>`).join('')
        : '<li class="empty">Noch keine Downloads.</li>';
    }
    $('#hist').addEventListener('click', e => {
      const b = e.target.closest('[data-re]'); if (!b) return;
      const h = hist[+b.dataset.re]; $('#url').value = h.url; $('#name').value = h.name; start();
    });
    $('#clr').addEventListener('click', () => { hist = []; W.save('dl:hist', hist); drawHist(); });
    $('#paste').addEventListener('click', async () => {
      try { $('#url').value = (await navigator.clipboard.readText()).trim(); } catch (e) { W.toast('Einfügen nicht erlaubt – bitte mit Strg+V einfügen.'); }
    });
    $('#url').addEventListener('keydown', e => { if (e.key === 'Enter') start(); });
    $('#go').addEventListener('click', start);

    function guessName(url, type) {
      try {
        let n = decodeURIComponent(new URL(url).pathname.split('/').pop() || '');
        if (!n) n = 'download';
        if (!/\.[a-z0-9]{2,5}$/i.test(n) && type) {
          const ext = { 'video/mp4': 'mp4', 'audio/mpeg': 'mp3', 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf', 'video/webm': 'webm', 'audio/wav': 'wav' }[type.split(';')[0]];
          if (ext) n += '.' + ext;
        }
        return n;
      } catch (e) { return 'download'; }
    }
    function addHist(entry) { hist.unshift(entry); hist = hist.slice(0, 50); W.save('dl:hist', hist); drawHist(); }

    async function start() {
      const url = $('#url').value.trim();
      if (!/^https?:\/\//i.test(url)) { W.toast('Bitte einen vollständigen Link mit https:// eingeben.'); return; }
      if (/youtube\.com|youtu\.be|instagram\.com|tiktok\.com|facebook\.com|twitter\.com|x\.com|spotify\.com|netflix\.com/i.test(url)) {
        $('#status').innerHTML = '⚠️ Links von Streaming- und Social-Media-Plattformen werden nicht unterstützt (siehe Hinweis).';
        return;
      }
      if (ctrl) ctrl.abort();
      ctrl = new AbortController();
      const bar = $('#bar'); bar.hidden = false; bar.firstChild.style.width = '0';
      $('#status').textContent = 'Verbinde …';
      try {
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) throw new Error('Server antwortet mit ' + res.status);
        const total = +res.headers.get('content-length') || 0;
        const type = res.headers.get('content-type') || '';
        const reader = res.body.getReader(); const parts = []; let got = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          parts.push(value); got += value.length;
          bar.firstChild.style.width = total ? (got / total * 100) + '%' : '50%';
          $('#status').textContent = `Lade … ${W.fmtBytes(got)}${total ? ' von ' + W.fmtBytes(total) : ''}`;
        }
        const blob = new Blob(parts, { type });
        const name = $('#name').value.trim() || guessName(url, type);
        W.download(blob, name);
        bar.firstChild.style.width = '100%';
        $('#status').textContent = `✔ Gespeichert: ${name} (${W.fmtBytes(blob.size)})`;
        addHist({ url, name, size: blob.size, t: Date.now() });
      } catch (e) {
        if (e.name === 'AbortError') return;
        // Fallback: Server erlaubt keinen direkten Zugriff (CORS) → Browser übernimmt
        const name = $('#name').value.trim() || guessName(url);
        const a = document.createElement('a'); a.href = url; a.download = name; a.target = '_blank'; a.rel = 'noopener';
        document.body.appendChild(a); a.click(); a.remove();
        $('#status').innerHTML = `Der Server erlaubt keinen direkten Abruf – die Datei wurde in einem neuen Tab geöffnet. Dort mit <b>Rechtsklick → Speichern unter</b> sichern.`;
        addHist({ url, name, size: 0, t: Date.now() });
      } finally {
        setTimeout(() => { bar.hidden = true; }, 1500);
      }
    }
    drawHist();
    return () => { if (ctrl) ctrl.abort(); };
  }
});
