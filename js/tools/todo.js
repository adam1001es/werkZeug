/* Aufgaben / To-do-Liste */
W.register({
  id: 'todo', cat: 'orga', ico: '✅', name: 'Aufgaben',
  desc: 'To-dos mit Priorität, Fälligkeit und Listen – Erledigtes abhaken.',
  keywords: 'todo aufgaben liste erledigen checkliste einkauf',
  render(el) {
    let todos = W.load('todos', []);
    let list = W.load('todos:list', 'Alle');
    el.innerHTML = `
    <div class="card" style="margin-bottom:1rem">
      <div class="grid" style="grid-template-columns:2fr 1fr 1fr 1fr auto;align-items:end">
        <label class="field"><span>Neue Aufgabe</span><input type="text" id="ti" placeholder="Was ist zu tun?"></label>
        <label class="field"><span>Liste</span><input type="text" id="li" list="lists" placeholder="z. B. Schule"><datalist id="lists"></datalist></label>
        <label class="field"><span>Fällig</span><input type="date" id="du"></label>
        <label class="field"><span>Priorität</span><select id="pr"><option value="mittel">Mittel</option><option value="hoch">Hoch</option><option value="niedrig">Niedrig</option></select></label>
        <button class="btn" id="add" type="button">＋</button>
      </div>
    </div>
    <div class="row" style="margin-bottom:1rem"><div class="seg" id="tabs"></div><span class="spacer"></span><button class="btn ghost small" id="clean" type="button">Erledigte löschen</button></div>
    <div class="card"><ul class="list" id="out"></ul></div>`;
    const $ = s => el.querySelector(s);
    const save = () => W.save('todos', todos);
    const today = () => new Date().toISOString().slice(0, 10);
    function draw() {
      const lists = ['Alle', 'Heute', ...new Set(todos.map(t => t.list || 'Allgemein'))];
      if (!lists.includes(list)) list = 'Alle';
      $('#lists').innerHTML = lists.slice(2).map(l => `<option value="${W.esc(l)}">`).join('');
      $('#tabs').innerHTML = lists.map(l => `<button class="${l === list ? 'active' : ''}" data-l="${W.esc(l)}" type="button">${W.esc(l)}</button>`).join('');
      const P = { hoch: 0, mittel: 1, niedrig: 2 };
      const items = todos.filter(t => list === 'Alle' || (list === 'Heute' ? t.due && t.due <= today() && !t.done : (t.list || 'Allgemein') === list))
        .sort((a, b) => (a.done - b.done) || ((a.due || '9') .localeCompare(b.due || '9')) || (P[a.prio] - P[b.prio]));
      const open = todos.filter(t => !t.done).length;
      $('#out').innerHTML = items.length ? items.map(t => {
        const late = t.due && !t.done && t.due < today();
        return `<li class="todo-item ${t.done ? 'done' : ''}" data-id="${t.id}">
          <input type="checkbox" ${t.done ? 'checked' : ''} data-a="tog">
          <span class="prio-${t.prio}" title="Priorität ${t.prio}">●</span>
          <span class="t">${W.esc(t.title)}</span>
          ${t.list && list === 'Alle' ? `<span class="chip">${W.esc(t.list)}</span>` : ''}
          ${t.due ? `<span class="chip" ${late ? 'style="color:var(--bad)"' : ''}>${t.due === today() ? 'heute' : new Date(t.due + 'T00:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}</span>` : ''}
          <button class="btn danger small" data-a="del" type="button">✕</button></li>`;
      }).join('') : `<li class="empty">${list === 'Heute' ? 'Heute nichts fällig 🎉' : 'Keine Aufgaben.'}</li>`;
      W.save('todos:list', list);
      document.getElementById('pageTitle').textContent = `✅ Aufgaben · ${open} offen`;
    }
    $('#add').addEventListener('click', () => {
      const title = $('#ti').value.trim(); if (!title) { $('#ti').focus(); return; }
      todos.push({ id: W.uid(), title, list: $('#li').value.trim() || (list !== 'Alle' && list !== 'Heute' ? list : 'Allgemein'), due: $('#du').value, prio: $('#pr').value, done: false });
      $('#ti').value = ''; save(); draw(); $('#ti').focus();
    });
    $('#ti').addEventListener('keydown', e => { if (e.key === 'Enter') $('#add').click(); });
    $('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) { list = b.dataset.l; draw(); } });
    $('#out').addEventListener('click', e => {
      const a = e.target.dataset.a; if (!a) return;
      const id = e.target.closest('[data-id]').dataset.id, t = todos.find(x => x.id === id);
      if (a === 'tog') t.done = e.target.checked;
      if (a === 'del') todos = todos.filter(x => x !== t);
      save(); draw();
    });
    $('#out').addEventListener('dblclick', e => {
      const s = e.target.closest('.t'); if (!s) return;
      const t = todos.find(x => x.id === s.closest('[data-id]').dataset.id);
      const v = prompt('Aufgabe bearbeiten:', t.title);
      if (v && v.trim()) { t.title = v.trim(); save(); draw(); }
    });
    $('#clean').addEventListener('click', () => { todos = todos.filter(t => !t.done); save(); draw(); });
    draw();
  }
});
