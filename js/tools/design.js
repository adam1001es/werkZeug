/* Design-Studio: Grafiken mit Ebenen für alle Social-Media-Formate, inkl. Karussell */
W.register({
  id: 'design', cat: 'create', ico: '🎨', name: 'Design-Studio',
  desc: 'Posts, Storys, Thumbnails & Karussells: Foto, Text, Sticker und Bilder frei kombinieren.',
  keywords: 'design grafik post story thumbnail karussell text zu bild sticker foto ebenen canva instagram tiktok youtube facebook',
  render(el) {
    el.innerHTML = `
    <div class="studio">
      <div class="studio-stage card">
        <div class="stage-wrap"><canvas id="cv"></canvas></div>
        <div class="row" style="margin-top:.5rem" id="pages"></div>
      </div>
      <div class="studio-side">
        <div class="card stack">
          <div class="row">
            <select id="fmt" style="flex:1;min-width:0">${W.FORMATS.map((f, i) => `<option value="${i}">${f.name} · ${f.ratio}</option>`).join('')}</select>
            <label class="row" style="font-size:.85rem"><input type="checkbox" id="safe" data-quick="Zonen"> Zonen</label>
          </div>
          <div class="row">
            <select id="type" style="width:auto"><option value="image/png">PNG</option><option value="image/jpeg">JPG</option></select>
            <button class="btn" id="save" data-quick="Speichern" data-qmain type="button">⬇ Speichern</button>
            <button class="btn ghost" id="saveAll" type="button" hidden>⬇ Alle Seiten</button>
            <button class="btn ghost" id="share" type="button" hidden>Teilen</button>
          </div>
        </div>
        <div class="card"><h3>Vorlage</h3><div class="row" id="tpl" style="gap:.35rem"></div></div>
        <div class="card"><h3>Hintergrund</h3><div id="bg"></div></div>
        <div class="card"><h3>Ebenen</h3><div id="layers"></div></div>
      </div>
    </div>`;
    const $ = s => el.querySelector(s);
    const st = new W.Stage($('#cv'), 1080, 1920);
    let fmt = W.FORMATS[W.load('design:fmt', 0)] || W.FORMATS[0];
    $('#fmt').value = W.FORMATS.indexOf(fmt);
    const pages = [{ bg: st.bg, layers: st.layers }];
    let cur = 0;

    function applyFormat() {
      pages[cur] = { bg: st.bg, layers: st.layers };
      const oldW = st.W, oldH = st.H;
      st.safe = fmt.safe || null;
      st.setSize(fmt.w, fmt.h);
      // Ebenen proportional mitnehmen
      for (const p of pages) for (const l of p.layers) {
        l.x = l.x / oldW * fmt.w; l.y = l.y / oldH * fmt.h;
        const k = fmt.w / oldW; if (l.size) l.size *= k; if (l.w) l.w *= k;
      }
      st.draw();
    }
    $('#fmt').addEventListener('change', () => { fmt = W.FORMATS[+$('#fmt').value]; W.save('design:fmt', +$('#fmt').value); applyFormat(); });
    $('#safe').addEventListener('change', e => { st.showSafe = e.target.checked; st.draw(); });

    const bgp = W.bgPanel(st, $('#bg'));
    const lp = W.layerPanel(st, $('#layers'));

    // ---- Karussell-Seiten ----
    function drawPages() {
      $('#pages').innerHTML = pages.map((p, i) => `<button class="btn small ${i === cur ? '' : 'ghost'}" data-pg="${i}" type="button">${i + 1}</button>`).join('') +
        `<button class="btn soft small" id="addPg" type="button" title="Neue Seite (Karussell)">＋ Seite</button>${pages.length > 1 ? '<button class="btn ghost small" id="dupPg" type="button">⧉ Kopieren</button><button class="btn danger small" id="delPg" type="button">✕</button>' : ''}`;
      $('#saveAll').hidden = pages.length < 2;
    }
    function go(i) {
      pages[cur] = { bg: st.bg, layers: st.layers };
      cur = i; st.bg = pages[i].bg; st.layers = pages[i].layers; st.select(null);
      bgp.refresh(); lp.refresh(); drawPages(); st.draw();
    }
    $('#pages').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.pg) go(+b.dataset.pg);
      if (b.id === 'addPg') { pages[cur] = { bg: st.bg, layers: st.layers }; pages.push({ bg: Object.assign({}, st.bg), layers: [] }); go(pages.length - 1); }
      if (b.id === 'dupPg') { pages[cur] = { bg: st.bg, layers: st.layers }; pages.splice(cur + 1, 0, { bg: Object.assign({}, st.bg), layers: st.layers.map(l => Object.assign({}, l, { id: W.uid() })) }); go(cur + 1); }
      if (b.id === 'delPg' && confirm('Seite löschen?')) { pages.splice(cur, 1); cur = Math.max(0, cur - 1); st.bg = pages[cur].bg; st.layers = pages[cur].layers; go(cur); }
    });

    // ---- Vorlagen ----
    const TPL = {
      'Zitat': () => {
        Object.assign(st.bg, { type: 'gradient', color: '#0f172a', color2: '#7c3aed', angle: 135 });
        st.layers.length = 0;
        st.add({ type: 'text', text: '„Ein inspirierendes Zitat steht hier.“', font: 4, color: '#ffffff', style: 'none', size: st.W * .085, y: st.H * .45 });
        st.add({ type: 'text', text: '— Name', font: 5, color: '#facc15', style: 'none', size: st.W * .06, y: st.H * .62 });
      },
      'Tipp-Liste': () => {
        Object.assign(st.bg, { type: 'gradient', color: '#fde68a', color2: '#fca5a5', angle: 160 });
        st.layers.length = 0;
        st.add({ type: 'text', text: '3 TIPPS FÜR …', font: 1, color: '#111111', style: 'none', size: st.W * .11, y: st.H * .2 });
        st.add({ type: 'text', text: '1. Erster Tipp\n2. Zweiter Tipp\n3. Dritter Tipp', font: 0, color: '#111111', style: 'none', align: 'left', size: st.W * .065, y: st.H * .5 });
        st.add({ type: 'text', text: 'SPEICHERN 🔖', font: 0, color: '#ffffff', style: 'pill', boxColor: '#111111', size: st.W * .045, y: st.H * .82 });
      },
      'Ankündigung': () => {
        Object.assign(st.bg, { type: 'gradient', color: '#4f46e5', color2: '#ec4899', angle: 135 });
        st.layers.length = 0;
        st.add({ type: 'text', text: 'NEU', font: 0, color: '#ffffff', style: 'pill', boxColor: '#ef4444', size: st.W * .05, y: st.H * .3 });
        st.add({ type: 'text', text: 'Große Ankündigung', font: 1, color: '#ffffff', style: 'shadow', size: st.W * .12, y: st.H * .45 });
        st.add({ type: 'text', text: 'Datum · Ort · Details', font: 0, color: '#ffffff', style: 'none', size: st.W * .05, y: st.H * .6 });
        st.add({ type: 'emoji', text: '🎉', size: st.W * .18, x: st.W * .78, y: st.H * .2, rot: 15 });
      },
      'Thumbnail': () => {
        Object.assign(st.bg, { type: 'gradient', color: '#facc15', color2: '#f97316', angle: 90 });
        st.layers.length = 0;
        st.add({ type: 'text', text: 'DAS MUSST DU WISSEN!', font: 1, color: '#ffffff', style: 'outline', boxColor: '#000000', size: st.W * .1, y: st.H * .5, rot: -4 });
        st.add({ type: 'emoji', text: '😱', size: st.W * .2, x: st.W * .82, y: st.H * .72 });
      },
      'Leer': () => { Object.assign(st.bg, { type: 'color', color: '#ffffff' }); st.layers.length = 0; }
    };
    $('#tpl').innerHTML = Object.keys(TPL).map(k => `<button class="btn ghost small" data-t="${k}" type="button">${k}</button>`).join('');
    $('#tpl').addEventListener('click', async e => {
      const b = e.target.closest('[data-t]'); if (!b) return;
      if (st.layers.length && !confirm('Aktuelle Seite durch Vorlage ersetzen?')) return;
      await W.loadFonts();
      TPL[b.dataset.t](); st.select(null); bgp.refresh(); lp.refresh(); st.draw();
    });

    // ---- Export ----
    const ext = () => $('#type').value === 'image/png' ? 'png' : 'jpg';
    const blobOf = () => new Promise(res => { st.renderClean(); $('#cv').toBlob(b => { st.draw(); res(b); }, $('#type').value, .92); });
    $('#save').addEventListener('click', async () => W.download(await blobOf(), `design-${fmt.id}-${cur + 1}.${ext()}`));
    $('#saveAll').addEventListener('click', async () => {
      const keep = cur;
      for (let i = 0; i < pages.length; i++) { go(i); W.download(await blobOf(), `karussell-${i + 1}.${ext()}`); await new Promise(r => setTimeout(r, 400)); }
      go(keep);
    });
    if (navigator.canShare) {
      $('#share').hidden = false;
      $('#share').addEventListener('click', async () => {
        const f = new File([await blobOf()], `design.${ext()}`, { type: $('#type').value });
        if (navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(() => {}); else W.toast('Teilen wird hier nicht unterstützt.');
      });
    }

    W.loadFonts().then(() => {
      applyFormat();
      if (!st.layers.length) st.add({ type: 'text', text: 'Dein Text', font: 0, color: '#ffffff', style: 'shadow', boxColor: '#000000' });
      st.select(null);
    });
    drawPages();
    // Text bearbeiten per Tastatur: Entf löscht Ebene
    const onKey = e => {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && st.sel) { e.preventDefault(); st.remove(st.sel); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }
});
