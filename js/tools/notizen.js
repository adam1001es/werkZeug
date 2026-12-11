/* Notizen mit Suche, Farben, Anheften und Export */
W.register({
  id: 'notizen', cat: 'orga', ico: '🗒️', name: 'Notizen',
  desc: 'Schnelle Notizen mit Suche, Farben, Anheften und Export – speichert automatisch.',
  keywords: 'notizen notiz zettel memo schreiben ideen',
  render(el) {
    const COLORS = ['', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'];
    let notes = W.load('notes', []);
    let cur = notes[0] ? notes[0].id : null;
    el.innerHTML = `
    <div class="notes-layout">
      <div class="card" style="padding:.8rem;display:flex;flex-direction:column;gap:.6rem">
        <div class="row"><button class="btn" id="new" type="button" style="flex:1">＋ Neue Notiz</button></div>
        <input type="search" id="q" placeholder="Notizen durchsuchen …">
        <div id="list" style="overflow-y:auto;max-height:65vh"></div>
        <div class="row"><button class="btn ghost small" id="exp" type="button">⬇ Alle exportieren</button></div>
      </div>
      <div class="card note-editor" id="ed"></div>
    </div>`;
    const $ = s => el.querySelector(s);
    const save = () => W.save('notes', notes);
    const sorted = () => notes.slice().sort((a, b) => (b.pinned - a.pinned) || (b.t - a.t));
    function drawList() {
      const q = $('#q').value.toLowerCase();
      const list = sorted().filter(n => !q || (n.title + ' ' + n.body).toLowerCase().includes(q));
      $('#list').innerHTML = list.length ? list.map(n => `<div class="note-item ${n.id === cur ? 'active' : ''}" data-id="${n.id}" style="border-left-color:${n.color || 'transparent'}">
        <b>${n.pinned ? '📌 ' : ''}${W.esc(n.title || 'Ohne Titel')}</b><small class="muted">${W.esc((n.body || '').slice(0, 80)) || '—'}</small><small class="muted">${W.fmtDate(n.t)}</small></div>`).join('')
        : `<div class="empty">${q ? 'Nichts gefunden.' : 'Noch keine Notizen.'}</div>`;
    }
    function drawEditor() {
      const n = notes.find(x => x.id === cur);
      if (!n) { $('#ed').innerHTML = '<div class="empty">Wähle links eine Notiz oder lege eine neue an.</div>'; return; }
      $('#ed').innerHTML = `<div class="stack">
        <input type="text" class="note-title" id="ti" placeholder="Titel" value="${W.esc(n.title)}">
        <div class="row">${COLORS.map(c => `<button class="btn ghost icon-only" data-c="${c}" type="button" title="Farbe" style="width:30px;height:30px;padding:0;border-radius:50%;background:${c || 'var(--panel-2)'};${n.color === c ? 'outline:3px solid var(--accent);outline-offset:2px' : ''}"></button>`).join('')}
          <span class="spacer"></span>
          <button class="btn ghost small" id="pin" type="button">${n.pinned ? '📌 Lösen' : '📌 Anheften'}</button>
          <button class="btn ghost small" id="cp" type="button">📋</button>
          <button class="btn ghost small" id="dl" type="button">⬇ .txt</button>
          <button class="btn danger small" id="del" type="button">🗑</button></div>
        <textarea id="body" placeholder="Schreib los …">${W.esc(n.body)}</textarea>
        <small class="muted" id="meta">Zuletzt geändert: ${W.fmtDate(n.t)} · ${(n.body.match(/\S+/g) || []).length} Wörter</small></div>`;
      const touch = () => { n.t = Date.now(); save(); drawList(); $('#meta').textContent = `Gespeichert · ${(n.body.match(/\S+/g) || []).length} Wörter`; };
      const dTouch = W.debounce(touch, 400);
      $('#ti').addEventListener('input', e => { n.title = e.target.value; dTouch(); });
      $('#body').addEventListener('input', e => { n.body = e.target.value; dTouch(); });
      $('#ed').querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => { n.color = b.dataset.c; touch(); drawEditor(); }));
      $('#pin').addEventListener('click', () => { n.pinned = !n.pinned; touch(); drawEditor(); });
      $('#cp').addEventListener('click', () => W.copy((n.title ? n.title + '\n\n' : '') + n.body));
      $('#dl').addEventListener('click', () => W.download(new Blob([(n.title ? n.title + '\n\n' : '') + n.body], { type: 'text/plain' }), (n.title || 'notiz').replace(/[^\wäöüß-]+/gi, '_') + '.txt'));
      $('#del').addEventListener('click', () => {
        if (!confirm('Notiz löschen?')) return;
        notes = notes.filter(x => x !== n); save(); cur = sorted()[0] ? sorted()[0].id : null; drawList(); drawEditor();
      });
    }
    $('#new').addEventListener('click', () => {
      const n = { id: W.uid(), title: '', body: '', color: '', pinned: false, t: Date.now() };
      notes.unshift(n); cur = n.id; save(); $('#q').value = ''; drawList(); drawEditor(); $('#ti').focus();
    });
    $('#q').addEventListener('input', drawList);
    $('#list').addEventListener('click', e => { const it = e.target.closest('.note-item'); if (it) { cur = it.dataset.id; drawList(); drawEditor(); } });
    $('#exp').addEventListener('click', () => {
      const md = sorted().map(n => `# ${n.title || 'Ohne Titel'}\n_${W.fmtDate(n.t)}_\n\n${n.body}\n`).join('\n---\n\n');
      W.download(new Blob([md], { type: 'text/markdown' }), 'notizen.md');
    });
    drawList(); drawEditor();
  }
});
