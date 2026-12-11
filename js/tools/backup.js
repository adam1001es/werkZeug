/* Datensicherung: Export / Import aller werkZeug-Daten */
W.register({
  id: 'backup', cat: 'orga', ico: '💾', name: 'Sicherung & Daten',
  desc: 'Alle Notizen, Links, Pläne & Einstellungen sichern, auf ein anderes Gerät übertragen.',
  keywords: 'backup sicherung export import daten übertragen löschen',
  render(el) {
    const data = W.allData();
    const size = new Blob([JSON.stringify(data)]).size;
    const count = k => (Array.isArray(data[k]) ? data[k].length : 0);
    el.innerHTML = `
    <div class="grid two">
      <div class="card stack">
        <h3>Was ist gespeichert?</h3>
        <div class="kpis">
          <div><small class="muted">Notizen</small><span class="kpi">${count('notes')}</span></div>
          <div><small class="muted">Links</small><span class="kpi">${count('links')}</span></div>
          <div><small class="muted">Aufgaben</small><span class="kpi">${count('todos')}</span></div>
          <div><small class="muted">Content-Ideen</small><span class="kpi">${count('content')}</span></div>
          <div><small class="muted">Speicher</small><span class="kpi" style="font-size:1.2rem">${W.fmtBytes(size)}</span></div>
        </div>
        <div class="note">Alle Daten liegen <b>nur in diesem Browser</b> auf diesem Gerät. Wenn du den Browserverlauf/Websitedaten löschst, sind sie weg – mach ab und zu eine Sicherung!</div>
      </div>
      <div class="card stack">
        <h3>Sichern & Wiederherstellen</h3>
        <button class="btn" id="exp" type="button">⬇ Sicherung herunterladen (.json)</button>
        <div id="imp"></div>
        <label class="row"><input type="checkbox" id="merge" checked> Beim Import mit vorhandenen Daten zusammenführen (sonst ersetzen)</label>
        <hr>
        <button class="btn danger" id="wipe" type="button">🗑 Alle werkZeug-Daten löschen</button>
      </div>
    </div>`;
    const $ = s => el.querySelector(s);
    $('#exp').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify({ app: 'werkZeug', version: 1, date: new Date().toISOString(), data: W.allData() }, null, 2)], { type: 'application/json' });
      W.download(blob, `werkzeug-sicherung-${new Date().toISOString().slice(0, 10)}.json`);
    });
    W.dropzone($('#imp'), '.json,application/json', async files => {
      try {
        const obj = JSON.parse(await files[0].text());
        if (obj.app !== 'werkZeug' || !obj.data) throw new Error('Keine werkZeug-Sicherung');
        const merge = $('#merge').checked;
        if (!merge && !confirm('Alle aktuellen Daten durch die Sicherung ersetzen?')) return;
        if (!merge) Object.keys(W.allData()).forEach(k => localStorage.removeItem(W.PREFIX + k));
        for (const [k, v] of Object.entries(obj.data)) {
          const cur = W.load(k, null);
          if (merge && Array.isArray(cur) && Array.isArray(v)) {
            const ids = new Set(cur.map(x => x && x.id));
            W.save(k, cur.concat(v.filter(x => !(x && x.id && ids.has(x.id)))));
          } else W.save(k, v);
        }
        W.toast('Sicherung eingespielt ✔'); W.tools.find(t => t.id === 'backup').render(el);
      } catch (e) { W.toast('Import fehlgeschlagen: ' + e.message); }
    }, '⬆ Sicherung hierher ziehen oder <u>auswählen</u>');
    $('#wipe').addEventListener('click', () => {
      if (!confirm('Wirklich ALLE Notizen, Links, Aufgaben, Pläne und Einstellungen löschen? Das kann nicht rückgängig gemacht werden.')) return;
      Object.keys(W.allData()).forEach(k => localStorage.removeItem(W.PREFIX + k));
      W.toast('Alles gelöscht.'); location.hash = '#/';
    });
  }
});
