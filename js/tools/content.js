/* Content-Planer: Kanban-Board für Social-Media-Beiträge */
W.register({
  id: 'content', cat: 'social', ico: '📅', name: 'Content-Planer',
  desc: 'Ideen bis Veröffentlichung: Beiträge planen, verschieben & im Blick behalten.',
  keywords: 'content plan redaktionsplan social media kanban posts planen kalender',
  render(el) {
    const COLS = [['idee', '💡 Ideen'], ['arbeit', '🛠️ In Arbeit'], ['geplant', '📆 Geplant'], ['live', '✅ Veröffentlicht']];
    const PLAT = ['Instagram', 'TikTok', 'YouTube', 'Facebook', 'LinkedIn', 'X', 'Pinterest', 'Blog', 'Podcast', 'Sonstiges'];
    const FORMAT = ['Post', 'Reel / Short', 'Story', 'Karussell', 'Video', 'Live', 'Text'];
    let items = W.load('content', []);
    let editId = null;
    el.innerHTML = `
    <div class="card" style="margin-bottom:1rem">
      <div class="grid" style="grid-template-columns:2fr 1fr 1fr 1fr auto;align-items:end" id="form">
        <label class="field"><span>Titel / Idee</span><input type="text" id="ti" placeholder="z. B. 5 Tipps für bessere Handyfotos"></label>
        <label class="field"><span>Plattform</span><select id="pl">${PLAT.map(p => `<option>${p}</option>`).join('')}</select></label>
        <label class="field"><span>Format</span><select id="fo">${FORMAT.map(p => `<option>${p}</option>`).join('')}</select></label>
        <label class="field"><span>Datum</span><input type="date" id="da"></label>
        <button class="btn" id="add" type="button">＋ Hinzufügen</button>
      </div>
      <label class="field" style="margin-top:.7rem"><span>Notizen (Hook, Skript-Stichpunkte, Hashtags …)</span><textarea id="no" rows="2" style="min-height:60px"></textarea></label>
    </div>
    <div class="row" style="margin-bottom:.8rem"><span class="muted" style="font-size:.85rem">Karten per Drag & Drop oder mit ← → verschieben</span><span class="spacer"></span>
      <select id="filter" style="width:auto"><option value="">Alle Plattformen</option>${PLAT.map(p => `<option>${p}</option>`).join('')}</select>
      <button class="btn ghost small" id="csv" type="button">⬇ CSV-Export</button></div>
    <div class="kanban" id="board"></div>`;
    const $ = s => el.querySelector(s);
    const save = () => W.save('content', items);
    function draw() {
      const f = $('#filter').value;
      $('#board').innerHTML = COLS.map(([id, name]) => {
        const list = items.filter(i => i.status === id && (!f || i.plat === f)).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
        return `<div class="kanban-col" data-col="${id}"><h3><span>${name}</span><span class="chip">${list.length}</span></h3>${list.map(i => {
          const overdue = i.date && i.status !== 'live' && i.date < new Date().toISOString().slice(0, 10);
          return `<div class="k-card" draggable="true" data-id="${i.id}"><b>${W.esc(i.title)}</b>
          ${i.notes ? `<div class="muted" style="font-size:.8rem;margin-top:.2rem;white-space:pre-wrap;max-height:3.6em;overflow:hidden">${W.esc(i.notes)}</div>` : ''}
          <div class="meta"><span class="chip accent">${W.esc(i.plat)}</span><span class="chip">${W.esc(i.format)}</span>${i.date ? `<span class="chip" ${overdue ? 'style="color:var(--bad)"' : ''}>${new Date(i.date + 'T00:00').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' })}</span>` : ''}</div>
          <div class="row" style="margin-top:.4rem;gap:.25rem">${id !== 'idee' ? '<button class="btn ghost small" data-act="back" type="button" title="Zurück">←</button>' : ''}${id !== 'live' ? '<button class="btn ghost small" data-act="next" type="button" title="Weiter">→</button>' : ''}<span class="spacer"></span><button class="btn ghost small" data-act="edit" type="button" title="Bearbeiten">✏️</button><button class="btn ghost small" data-act="dup" type="button" title="Duplizieren">⧉</button><button class="btn danger small" data-act="del" type="button" title="Löschen">🗑</button></div></div>`;
        }).join('')}</div>`;
      }).join('');
    }
    function resetForm() { editId = null; $('#ti').value = ''; $('#no').value = ''; $('#da').value = ''; $('#add').textContent = '＋ Hinzufügen'; }
    $('#add').addEventListener('click', () => {
      const title = $('#ti').value.trim();
      if (!title) { $('#ti').focus(); return; }
      const data = { title, plat: $('#pl').value, format: $('#fo').value, date: $('#da').value, notes: $('#no').value.trim() };
      if (editId) Object.assign(items.find(i => i.id === editId), data);
      else items.push(Object.assign({ id: W.uid(), status: 'idee' }, data));
      save(); draw(); resetForm();
    });
    $('#ti').addEventListener('keydown', e => { if (e.key === 'Enter') $('#add').click(); });
    $('#filter').addEventListener('change', draw);
    $('#board').addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const i = items.find(x => x.id === b.closest('.k-card').dataset.id);
      const order = COLS.map(c => c[0]), idx = order.indexOf(i.status);
      switch (b.dataset.act) {
        case 'next': i.status = order[Math.min(order.length - 1, idx + 1)]; break;
        case 'back': i.status = order[Math.max(0, idx - 1)]; break;
        case 'dup': items.push(Object.assign({}, i, { id: W.uid(), status: 'idee', title: i.title + ' (Kopie)' })); break;
        case 'del': if (!confirm(`„${i.title}“ löschen?`)) return; items = items.filter(x => x !== i); break;
        case 'edit':
          editId = i.id; $('#ti').value = i.title; $('#pl').value = i.plat; $('#fo').value = i.format; $('#da').value = i.date || ''; $('#no').value = i.notes || '';
          $('#add').textContent = '💾 Speichern'; $('#ti').focus(); window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
      }
      save(); draw();
    });
    $('#board').addEventListener('dragstart', e => { const c = e.target.closest('.k-card'); if (c) e.dataTransfer.setData('text/plain', c.dataset.id); });
    $('#board').addEventListener('dragover', e => { const col = e.target.closest('.kanban-col'); if (col) { e.preventDefault(); col.classList.add('over'); } });
    $('#board').addEventListener('dragleave', e => { const col = e.target.closest('.kanban-col'); if (col) col.classList.remove('over'); });
    $('#board').addEventListener('drop', e => {
      const col = e.target.closest('.kanban-col'); if (!col) return;
      e.preventDefault();
      const i = items.find(x => x.id === e.dataTransfer.getData('text/plain'));
      if (i) { i.status = col.dataset.col; save(); draw(); }
    });
    $('#csv').addEventListener('click', () => {
      const q = s => '"' + String(s || '').replace(/"/g, '""') + '"';
      const rows = [['Titel', 'Plattform', 'Format', 'Datum', 'Status', 'Notizen']].concat(items.map(i => [i.title, i.plat, i.format, i.date, COLS.find(c => c[0] === i.status)[1].replace(/^\S+\s/, ''), i.notes]));
      W.download(new Blob(['﻿' + rows.map(r => r.map(q).join(';')).join('\n')], { type: 'text/csv' }), 'content-plan.csv');
    });
    draw();
  }
});
