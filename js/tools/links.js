/* Linksammlung mit Kategorien */
W.register({
  id: 'links', cat: 'orga', ico: '🔗', name: 'Linksammlung',
  desc: 'Lieblingsseiten, Tools & Material nach Kategorien sammeln und schnell öffnen.',
  keywords: 'links lesezeichen bookmarks favoriten webseiten sammlung',
  render(el) {
    let links = W.load('links', null);
    if (!links) {
      links = [
        { id: W.uid(), url: 'https://www.canva.com', title: 'Canva', cat: 'Design', note: 'Grafiken & Präsentationen' },
        { id: W.uid(), url: 'https://pixabay.com/de/', title: 'Pixabay', cat: 'Freie Medien', note: 'Freie Bilder, Videos & Musik' },
        { id: W.uid(), url: 'https://www.pexels.com/de-de/', title: 'Pexels', cat: 'Freie Medien', note: 'Freie Fotos & Videos' },
        { id: W.uid(), url: 'https://www.duden.de', title: 'Duden', cat: 'Schreiben', note: 'Rechtschreibung nachschlagen' },
        { id: W.uid(), url: 'https://www.deepl.com/translator', title: 'DeepL', cat: 'Schreiben', note: 'Übersetzen' },
        { id: W.uid(), url: 'https://learningapps.org', title: 'LearningApps', cat: 'Unterricht', note: 'Interaktive Übungen' }
      ];
      W.save('links', links);
    }
    el.innerHTML = `
    <div class="card" style="margin-bottom:1rem">
      <div class="grid" style="grid-template-columns:2fr 1.3fr 1fr auto;align-items:end">
        <label class="field"><span>Link</span><input type="url" id="url" placeholder="https://…"></label>
        <label class="field"><span>Titel</span><input type="text" id="ti" placeholder="automatisch aus Adresse"></label>
        <label class="field"><span>Kategorie</span><input type="text" id="cat" list="cats" placeholder="z. B. Unterricht"><datalist id="cats"></datalist></label>
        <button class="btn" id="add" type="button">＋ Speichern</button>
      </div>
      <label class="field" style="margin-top:.6rem"><span>Notiz (optional)</span><input type="text" id="note"></label>
    </div>
    <div class="row" style="margin-bottom:1rem"><input type="search" id="q" placeholder="Links durchsuchen …" style="max-width:320px"><span class="spacer"></span>
      <button class="btn ghost small" id="exp" type="button">⬇ Als HTML-Lesezeichen</button></div>
    <div id="out" class="grid two"></div>`;
    const $ = s => el.querySelector(s);
    const save = () => W.save('links', links);
    let editId = null;
    const hue = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
    const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };
    function draw() {
      const q = $('#q').value.toLowerCase();
      const cats = [...new Set(links.map(l => l.cat || 'Allgemein'))].sort((a, b) => a.localeCompare(b, 'de'));
      $('#cats').innerHTML = cats.map(c => `<option value="${W.esc(c)}">`).join('');
      const html = cats.map(c => {
        const list = links.filter(l => (l.cat || 'Allgemein') === c && (!q || (l.title + l.url + (l.note || '') + c).toLowerCase().includes(q)));
        if (!list.length) return '';
        return `<div class="card link-cat"><h3>${W.esc(c)} <span class="chip">${list.length}</span></h3>${list.map(l => `
          <div class="link-item"><div class="link-avatar" style="background:hsl(${hue(host(l.url))} 60% 50%)">${W.esc((l.title || host(l.url))[0])}</div>
          <div class="txt"><a href="${W.esc(l.url)}" target="_blank" rel="noopener noreferrer">${W.esc(l.title || host(l.url))}</a><small class="muted">${W.esc(l.note || host(l.url))}</small></div>
          <button class="btn ghost small" data-cp="${l.id}" type="button" title="Link kopieren">📋</button>
          <button class="btn ghost small" data-ed="${l.id}" type="button" title="Bearbeiten">✏️</button>
          <button class="btn danger small" data-del="${l.id}" type="button" title="Löschen">🗑</button></div>`).join('')}</div>`;
      }).join('');
      $('#out').innerHTML = html || '<div class="empty">Keine Links gefunden.</div>';
    }
    $('#add').addEventListener('click', () => {
      let url = $('#url').value.trim();
      if (!url) { $('#url').focus(); return; }
      if (!/^[a-z]+:\/\//i.test(url)) url = 'https://' + url;
      const data = { url, title: $('#ti').value.trim() || host(url), cat: $('#cat').value.trim() || 'Allgemein', note: $('#note').value.trim() };
      if (editId) Object.assign(links.find(l => l.id === editId), data); else links.push(Object.assign({ id: W.uid() }, data));
      editId = null; $('#add').textContent = '＋ Speichern';
      ['url', 'ti', 'note'].forEach(i => { $('#' + i).value = ''; });
      save(); draw();
    });
    $('#url').addEventListener('keydown', e => { if (e.key === 'Enter') $('#add').click(); });
    $('#q').addEventListener('input', draw);
    $('#out').addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.cp) W.copy(links.find(l => l.id === t.dataset.cp).url);
      if (t.dataset.del && confirm('Link löschen?')) { links = links.filter(l => l.id !== t.dataset.del); save(); draw(); }
      if (t.dataset.ed) {
        const l = links.find(x => x.id === t.dataset.ed); editId = l.id;
        $('#url').value = l.url; $('#ti').value = l.title; $('#cat').value = l.cat; $('#note').value = l.note || '';
        $('#add').textContent = '💾 Speichern'; $('#url').focus(); window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
    $('#exp').addEventListener('click', () => {
      const cats = [...new Set(links.map(l => l.cat))];
      const html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n<TITLE>Bookmarks</TITLE>\n<H1>werkZeug Links</H1>\n<DL><p>\n` +
        cats.map(c => `<DT><H3>${W.esc(c)}</H3>\n<DL><p>\n${links.filter(l => l.cat === c).map(l => `<DT><A HREF="${W.esc(l.url)}">${W.esc(l.title)}</A>`).join('\n')}\n</DL><p>`).join('\n') + '\n</DL><p>';
      W.download(new Blob([html], { type: 'text/html' }), 'werkzeug-links.html');
    });
    draw();
  }
});
