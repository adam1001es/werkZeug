/* werkZeug – Kern: Router, Speicher, Hilfsfunktionen */
(function () {
  'use strict';

  const CATEGORIES = [
    { id: 'create', name: 'Content erstellen' },
    { id: 'medien', name: 'Medien & Musik' },
    { id: 'social', name: 'Social Media', ico: '📱' },
    { id: 'text', name: 'Text & Schreiben', ico: '✍️' },
    { id: 'orga', name: 'Organisation', ico: '🗂️' },
    { id: 'schule', name: 'Unterricht', ico: '🎓' },
    { id: 'alltag', name: 'Alltag', ico: '🧰' }
  ];

  const tools = [];
  let cleanup = null;

  // ---------- Speicher (localStorage, Präfix wz:) ----------
  const PREFIX = 'wz:';
  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  function save(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (e) {
      toast('Speichern fehlgeschlagen – Browser-Speicher ist voll.');
      return false;
    }
  }
  function allData() {
    const out = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) out[k.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(k));
    }
    return out;
  }

  // ---------- Hilfen ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function toast(msg, ms) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.getElementById('toasts').appendChild(t);
    setTimeout(() => t.remove(), ms || 2600);
  }
  function download(blobOrUrl, filename) {
    const url = typeof blobOrUrl === 'string' ? blobOrUrl : URL.createObjectURL(blobOrUrl);
    const a = document.createElement('a');
    a.href = url; a.download = filename || 'download';
    document.body.appendChild(a); a.click(); a.remove();
    if (typeof blobOrUrl !== 'string') setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast('In die Zwischenablage kopiert ✔');
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('Kopiert ✔'); } catch (e2) { toast('Kopieren nicht möglich'); }
      ta.remove();
    }
  }
  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = Math.floor(sec % 60);
    const mm = String(m).padStart(h ? 2 : 1, '0'), ss = String(s).padStart(2, '0');
    return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  }
  function fmtBytes(b) {
    if (!b && b !== 0) return '–';
    const u = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    while (b >= 1024 && i < u.length - 1) { b /= 1024; i++; }
    return (i ? b.toFixed(1) : b) + ' ' + u[i];
  }
  function fmtDate(ts) {
    return new Date(ts).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
  }
  function debounce(fn, ms) {
    let t;
    return function () { clearTimeout(t); const a = arguments; t = setTimeout(() => fn.apply(this, a), ms); };
  }
  let audioCtx = null;
  function audio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }
  function beep(times, freq) {
    const ctx = audio();
    const n = times || 3;
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      const t0 = ctx.currentTime + i * 0.35;
      o.frequency.value = freq || 880; o.type = 'sine';
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.4, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
      o.connect(g).connect(ctx.destination);
      o.start(t0); o.stop(t0 + 0.3);
    }
  }
  /** Dateiauswahl + Drag & Drop. onFiles(FileList) */
  function dropzone(el, accept, onFiles, label, multiple) {
    el.classList.add('dropzone');
    el.innerHTML = `<div>${label || 'Datei hierher ziehen oder <u>auswählen</u>'}</div><input type="file" ${accept ? `accept="${accept}"` : ''} ${multiple ? 'multiple' : ''}>`;
    const inp = el.querySelector('input');
    el.addEventListener('click', e => { if (e.target !== inp) inp.click(); });
    inp.addEventListener('change', () => { if (inp.files.length) onFiles(inp.files); inp.value = ''; });
    el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('over'); });
    el.addEventListener('dragleave', () => el.classList.remove('over'));
    el.addEventListener('drop', e => {
      e.preventDefault(); el.classList.remove('over');
      if (e.dataTransfer.files.length) onFiles(e.dataTransfer.files);
    });
  }
  function loadScript(src) {
    return new Promise((res, rej) => {
      if (document.querySelector(`script[src="${src}"]`)) return res();
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => rej(new Error('Skript konnte nicht geladen werden: ' + src));
      document.head.appendChild(s);
    });
  }

  // ---------- Registrierung & Navigation ----------
  function register(tool) { tools.push(tool); }

  function buildNav() {
    const nav = document.getElementById('nav');
    let html = `<a class="nav-link" href="#/" data-id=""><span class="ico">▦</span>Übersicht</a>`;
    for (const c of CATEGORIES) {
      const list = tools.filter(t => t.cat === c.id);
      if (!list.length) continue;
      html += `<div class="nav-group"><div class="nav-group-title">${esc(c.name)}</div>`;
      for (const t of list) html += `<a class="nav-link" href="${t.href || '#/' + t.id}" data-id="${t.id}"><span class="ico">${t.ico}</span>${esc(t.name)}</a>`;
      html += `</div>`;
    }
    nav.innerHTML = html;
  }

  function toolCard(t, favs) {
    const on = favs.includes(t.id);
    return `<a class="tool-card" href="${t.href || '#/' + t.id}">
      <button class="fav ${on ? 'on' : ''}" data-fav="${t.id}" title="${on ? 'Von Favoriten entfernen' : 'Zu Favoriten'}" aria-label="Favorit" type="button">${on ? '★' : '☆'}</button>
      <span class="ico">${t.ico}</span><b>${esc(t.name)}</b></a>`;
  }

  function renderDashboard(view, query) {
    const favs = load('favs', []);
    const q = (query || '').trim().toLowerCase();
    const match = t => !q || (t.name + ' ' + t.desc + ' ' + (t.keywords || '')).toLowerCase().includes(q);
    let html = '';
    if (!q) {
      const favTools = favs.map(id => tools.find(t => t.id === id)).filter(Boolean);
      if (favTools.length) {
        html += `<div class="dash-section"><h2>Favoriten</h2><div class="tool-grid">${favTools.map(t => toolCard(t, favs)).join('')}</div></div>`;
      }
    }
    let any = false;
    for (const c of CATEGORIES) {
      const list = tools.filter(t => t.cat === c.id && match(t));
      if (!list.length) continue;
      any = true;
      html += `<div class="dash-section"><h2>${esc(c.name)}</h2><div class="tool-grid">${list.map(t => toolCard(t, favs)).join('')}</div></div>`;
    }
    if (!any) html += `<div class="empty">Kein Werkzeug gefunden für „${esc(query)}“.</div>`;
    view.innerHTML = html;
    view.querySelectorAll('[data-fav]').forEach(b => b.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      const id = b.dataset.fav;
      let f = load('favs', []);
      f = f.includes(id) ? f.filter(x => x !== id) : f.concat(id);
      save('favs', f);
      renderDashboard(view, document.getElementById('globalSearch').value);
    }));
  }

  // Handy: Vorschau oben fixiert, Größe umschaltbar, Schnellknöpfe neben schmaler (Hochformat-)Vorschau
  function stageControls(view) {
    view.querySelectorAll('.studio-stage .stage-wrap').forEach(wrap => {
      const stage = wrap.closest('.studio-stage');
      const sizes = ['s', 'm', 'l'];
      let i = Math.max(0, sizes.indexOf(load('stageSize', 'm')));
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'stage-size'; b.title = 'Vorschau-Größe';
      const apply = () => { stage.dataset.size = sizes[i]; b.textContent = i === 2 ? '⤡' : '⤢'; };
      b.addEventListener('click', e => { e.stopPropagation(); i = (i + 1) % 3; save('stageSize', sizes[i]); apply(); });
      b.addEventListener('pointerdown', e => e.stopPropagation());
      apply(); wrap.appendChild(b);

      // Vorschau + Schnellknöpfe nebeneinander
      const row = document.createElement('div'); row.className = 'stage-row';
      wrap.replaceWith(row); row.appendChild(wrap);
      const ql = document.createElement('div'); ql.className = 'stage-quick ql';
      const qr = document.createElement('div'); qr.className = 'stage-quick qr';
      row.prepend(ql); row.appendChild(qr);
      const origs = () => [...view.querySelectorAll('[data-quick]')].filter(o => !o.closest('.stage-quick'));
      const labelOf = o => o.hasAttribute('data-qlive') ? o.textContent.replace(/[▶⏸]/g, m => m === '▶' ? 'Play' : 'Pause').trim() : o.dataset.quick;
      let labels = '';
      const build = () => {
        const list = origs();
        const key = list.map(o => o.dataset.quick + (o.dataset.qside || '')).join('|');
        if (key !== labels) {
          labels = key; ql.innerHTML = ''; qr.innerHTML = '';
          list.forEach(o => {
            const k = o.dataset.quick;
            const q = document.createElement('button');
            q.type = 'button'; q.className = 'qb' + (o.hasAttribute('data-qmain') ? ' main' : '');
            q.dataset.k = k;
            q.addEventListener('click', () => {
              const orig = origs().find(x => x.dataset.quick === k);
              if (!orig) return;
              if (orig.disabled) { toast('Erst eine Datei laden'); return; }
              orig.click();
              const card = orig.closest('.studio-side .card');
              if (card && orig.tagName === 'BUTTON' && window.matchMedia('(max-width: 900px)').matches) setTimeout(() => card.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
              setTimeout(build, 30);
            });
            (o.dataset.qside === 'l' ? ql : qr).appendChild(q);
          });
          [ql, qr].forEach(c => c.querySelectorAll('.qb.main').forEach(m => c.appendChild(m)));
          ql.hidden = !ql.children.length; qr.hidden = !qr.children.length;
        }
        // Beschriftung + Zustand aktuell halten
        [...ql.children, ...qr.children].forEach(q => {
          const o = list.find(x => x.dataset.quick === q.dataset.k); if (!o) return;
          const t = labelOf(o); if (q.textContent !== t) q.textContent = t;
          q.classList.toggle('on', o.type === 'checkbox' && o.checked);
        });
      };
      build();
      let pend = 0;
      new MutationObserver(() => { if (!pend) pend = setTimeout(() => { pend = 0; build(); }, 150); }).observe(view, { childList: true, subtree: true, characterData: true });

      // schmal = Hochformat: Platz daneben für Knöpfe nutzen
      const check = () => {
        const c = wrap.querySelector('canvas, video, img');
        const narrow = !!c && c.width && c.height && (c.width / c.height) < 1.05;
        stage.classList.toggle('narrow', narrow);
        document.documentElement.style.setProperty('--sth', stage.offsetHeight + 'px');
      };
      if (window.ResizeObserver) { const ro = new ResizeObserver(check); ro.observe(wrap); ro.observe(stage); }
      new MutationObserver(check).observe(wrap, { childList: true, subtree: true, attributes: true, attributeFilter: ['width', 'height'] });
      check();
    });
  }

  function route() {
    if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { console.error(e); } }
    cleanup = null;
    const id = location.hash.replace(/^#\/?/, '').split('?')[0];
    // frisches Element: alte Event-Listener des vorigen Werkzeugs verschwinden mit
    const old = document.getElementById('view');
    const view = old.cloneNode(false);
    old.replaceWith(view);
    const tool = tools.find(t => t.id === id);
    document.querySelectorAll('.nav-link').forEach(a => a.classList.toggle('active', a.dataset.id === (tool ? tool.id : '')));
    document.querySelector('.app').classList.remove('nav-open');
    if (!tool) {
      document.getElementById('pageTitle').textContent = 'Übersicht';
      document.title = 'werkZeug – dein digitaler Werkzeugkasten';
      renderDashboard(view, document.getElementById('globalSearch').value);
    } else {
      document.getElementById('pageTitle').textContent = tool.name;
      document.title = tool.name + ' · werkZeug';
      try {
        cleanup = tool.render(view) || null;
        stageControls(view);
      } catch (e) {
        console.error(e);
        view.innerHTML = `<div class="card note warn">Dieses Werkzeug konnte nicht geladen werden: ${esc(e.message)}</div>`;
      }
    }
    window.scrollTo(0, 0);
  }

  function start() {
    buildNav();
    const tb = document.querySelector('.topbar');
    const setTb = () => document.documentElement.style.setProperty('--tbh', tb.offsetHeight + 'px');
    setTb(); if (window.ResizeObserver) new ResizeObserver(setTb).observe(tb);
    window.addEventListener('hashchange', route);
    const app = document.querySelector('.app');
    document.getElementById('menuBtn').addEventListener('click', () => app.classList.toggle('nav-open'));
    document.getElementById('scrim').addEventListener('click', () => app.classList.remove('nav-open'));
    document.getElementById('themeToggle').addEventListener('click', () => {
      const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = t;
      save('theme', t);
    });
    const search = document.getElementById('globalSearch');
    search.addEventListener('input', () => {
      if (location.hash && location.hash !== '#/' && location.hash !== '#') location.hash = '#/';
      else renderDashboard(document.getElementById('view'), search.value);
    });
    search.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const q = search.value.trim().toLowerCase();
        const hit = tools.find(t => (t.name + ' ' + t.desc + ' ' + (t.keywords || '')).toLowerCase().includes(q));
        if (hit) { search.value = ''; if (hit.href) location.href = hit.href; else location.hash = '#/' + hit.id; }
      }
    });
    document.addEventListener('keydown', e => {
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.activeElement.isContentEditable) {
        e.preventDefault(); search.focus();
      }
    });
    route();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  window.W = {
    register, start, tools, CATEGORIES,
    load, save, allData, PREFIX,
    esc, uid, toast, download, copy, fmtTime, fmtBytes, fmtDate, debounce,
    audio, beep, dropzone, loadScript
  };
})();
