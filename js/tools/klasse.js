/* Klassen-Werkzeug: Zufallsauswahl, Gruppen, Würfel, Lautstärke-Ampel */
W.register({
  id: 'klasse', cat: 'schule', ico: '🎲', name: 'Klassen-Werkzeug',
  desc: 'Zufällig jemanden aufrufen, Gruppen bilden, würfeln und Lautstärke-Ampel.',
  keywords: 'schule lehrer klasse zufall namen gruppen würfel münze lautstärke ampel schüler',
  render(el) {
    const st = W.load('klasse', { classes: { 'Meine Klasse': 'Anna\nBen\nClara\nDavid\nEmma\nFinn\nGreta\nHannes' }, cur: 'Meine Klasse', noRepeat: true, used: [] });
    el.innerHTML = `
    <div class="seg" id="tabs" style="margin-bottom:1rem">
      <button data-t="pick" class="active">🎯 Zufallsauswahl</button><button data-t="groups">👥 Gruppen</button><button data-t="dice">🎲 Würfel & Co.</button><button data-t="noise">🚦 Lautstärke-Ampel</button>
    </div>
    <div class="grid side">
      <div class="card stack" id="classBox">
        <div class="row"><select id="cls" style="flex:1"></select><button class="btn ghost small" id="newCls" type="button">＋</button><button class="btn danger small" id="delCls" type="button">🗑</button></div>
        <label class="field"><span>Namen (einer pro Zeile) · <b id="cnt"></b></span><textarea id="names" rows="12"></textarea></label>
      </div>
      <div id="panel"></div>
    </div>`;
    const $ = s => el.querySelector(s);
    const save = () => W.save('klasse', st);
    const names = () => (st.classes[st.cur] || '').split('\n').map(s => s.trim()).filter(Boolean);
    const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    let tab = 'pick', cleanupTab = null;

    function drawClasses() {
      $('#cls').innerHTML = Object.keys(st.classes).map(c => `<option ${c === st.cur ? 'selected' : ''}>${W.esc(c)}</option>`).join('');
      $('#names').value = st.classes[st.cur] || '';
      $('#cnt').textContent = names().length + ' Personen';
    }
    $('#cls').addEventListener('change', e => { st.cur = e.target.value; st.used = []; save(); drawClasses(); });
    $('#newCls').addEventListener('click', () => { const n = prompt('Name der Klasse / Gruppe:'); if (n && n.trim()) { st.classes[n.trim()] = ''; st.cur = n.trim(); save(); drawClasses(); $('#names').focus(); } });
    $('#delCls').addEventListener('click', () => {
      if (Object.keys(st.classes).length < 2) { W.toast('Mindestens eine Klasse bleibt bestehen.'); return; }
      if (!confirm(`„${st.cur}“ löschen?`)) return;
      delete st.classes[st.cur]; st.cur = Object.keys(st.classes)[0]; save(); drawClasses();
    });
    $('#names').addEventListener('input', e => { st.classes[st.cur] = e.target.value; st.used = []; save(); $('#cnt').textContent = names().length + ' Personen'; });

    const TABS = {
      pick(p) {
        p.innerHTML = `<div class="card stack"><div class="pick-display" id="out">?</div>
          <div class="row" style="justify-content:center"><button class="btn big" id="go" type="button">🎯 Wer ist dran?</button></div>
          <div class="row" style="justify-content:center"><label class="row"><input type="checkbox" id="nr" ${st.noRepeat ? 'checked' : ''}> Niemand doppelt, bis alle dran waren</label><button class="btn ghost small" id="reset" type="button">Neu starten</button></div>
          <div class="muted" id="left" style="text-align:center"></div></div>`;
        const left = () => { const n = names(); $('#left').textContent = st.noRepeat ? `Noch ${n.filter(x => !st.used.includes(x)).length} von ${n.length} übrig` : ''; };
        let timer;
        $('#go').addEventListener('click', () => {
          const all = names(); if (!all.length) { W.toast('Bitte erst Namen eintragen.'); return; }
          let pool = st.noRepeat ? all.filter(x => !st.used.includes(x)) : all;
          if (!pool.length) { st.used = []; pool = all; }
          const final = shuffle(pool)[0];
          let n = 0; clearInterval(timer); $('#go').disabled = true;
          timer = setInterval(() => {
            $('#out').textContent = all[Math.floor(Math.random() * all.length)];
            if (++n > 18) { clearInterval(timer); $('#out').textContent = '🎉 ' + final; $('#go').disabled = false; if (st.noRepeat) st.used.push(final); save(); left(); W.beep(1, 1046); }
          }, 70);
        });
        $('#nr').addEventListener('change', e => { st.noRepeat = e.target.checked; save(); left(); });
        $('#reset').addEventListener('click', () => { st.used = []; save(); left(); $('#out').textContent = '?'; });
        left();
        return () => clearInterval(timer);
      },
      groups(p) {
        p.innerHTML = `<div class="card stack"><div class="row">
          <div class="seg" id="mode"><button data-m="size" class="active">Personen pro Gruppe</button><button data-m="count">Anzahl Gruppen</button></div>
          <input type="number" id="n" value="4" min="1" style="width:90px"><button class="btn" id="go" type="button">👥 Gruppen bilden</button><button class="btn ghost" id="cp" type="button">📋</button></div>
          <div class="groups" id="out"></div></div>`;
        let mode = 'size', result = [];
        $('#mode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.m; $('#mode').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b)); });
        $('#go').addEventListener('click', () => {
          const all = shuffle(names()), n = Math.max(1, +$('#n').value || 1);
          if (!all.length) { W.toast('Bitte erst Namen eintragen.'); return; }
          const g = mode === 'size' ? Math.max(1, Math.round(all.length / n)) : Math.min(n, all.length);
          result = Array.from({ length: g }, () => []);
          all.forEach((x, i) => result[i % g].push(x));
          $('#out').innerHTML = result.map((gr, i) => `<div class="card"><b>Gruppe ${i + 1}</b><ul class="list">${gr.map(x => `<li>${W.esc(x)}</li>`).join('')}</ul></div>`).join('');
        });
        $('#cp').addEventListener('click', () => W.copy(result.map((g, i) => `Gruppe ${i + 1}: ${g.join(', ')}`).join('\n')));
      },
      dice(p) {
        p.innerHTML = `<div class="card stack" style="text-align:center"><div class="pick-display" id="out">🎲</div>
          <div class="row" style="justify-content:center">
            <button class="btn" data-d="6" type="button">🎲 Würfel (W6)</button><button class="btn soft" data-d="2x6" type="button">2 Würfel</button>
            <button class="btn soft" data-d="20" type="button">W20</button><button class="btn soft" data-d="coin" type="button">🪙 Münze</button>
            <button class="btn soft" data-d="abc" type="button">🔤 Buchstabe</button></div>
          <div class="row" style="justify-content:center"><span>Zufallszahl von</span><input type="number" id="a" value="1" style="width:80px"><span>bis</span><input type="number" id="b" value="100" style="width:90px"><button class="btn ghost" data-d="range" type="button">Los</button></div></div>`;
        const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
        const F = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
        p.addEventListener('click', e => {
          const d = e.target.dataset.d; if (!d) return;
          let r;
          if (d === '6') { const v = rnd(6); r = F[v] + ' ' + (v + 1); }
          else if (d === '2x6') { const a = rnd(6), b = rnd(6); r = `${F[a]}${F[b]} = ${a + b + 2}`; }
          else if (d === '20') r = rnd(20) + 1;
          else if (d === 'coin') r = rnd(2) ? 'Kopf 👑' : 'Zahl 🔢';
          else if (d === 'abc') r = 'ABCDEFGHIJKLMNOPRSTUVWZ'[rnd(23)];
          else { const a = Math.round(+$('#a').value), b = Math.round(+$('#b').value); r = Math.min(a, b) + rnd(Math.abs(b - a) + 1); }
          const o = $('#out'); o.style.transform = 'scale(.7)'; o.textContent = r;
          setTimeout(() => { o.style.transition = 'transform .15s'; o.style.transform = 'scale(1)'; }, 10);
        });
      },
      noise(p) {
        p.innerHTML = `<div class="card stack"><div class="ampel" id="amp">🟢</div>
          <div class="meter-big"><i id="m" style="width:0"></i><i id="th" style="width:3px;background:var(--text);left:70%"></i></div>
          <label class="field"><span>Grenze: <b id="tv">70</b> % – darüber wird's rot</span><input type="range" id="t" min="10" max="100" value="70"></label>
          <div class="row" style="justify-content:center"><button class="btn big" id="go" type="button">🎤 Mikrofon starten</button></div>
          <p class="muted" style="font-size:.85rem;text-align:center">Der Ton wird nur gemessen, nicht aufgenommen oder gespeichert.</p></div>`;
        let stream = null, raf = null, src = null, red = 0;
        const stop = () => { cancelAnimationFrame(raf); if (src) src.disconnect(); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; };
        $('#t').addEventListener('input', e => { $('#tv').textContent = e.target.value; $('#th').style.left = e.target.value + '%'; });
        $('#go').addEventListener('click', async () => {
          if (stream) { stop(); $('#go').textContent = '🎤 Mikrofon starten'; return; }
          try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
          catch (e) { W.toast('Kein Mikrofonzugriff.'); return; }
          $('#go').textContent = '⏹ Stopp';
          const ctx = W.audio(); src = ctx.createMediaStreamSource(stream);
          const an = ctx.createAnalyser(); an.fftSize = 1024; src.connect(an);
          const d = new Uint8Array(an.fftSize); let smooth = 0;
          const loop = () => {
            an.getByteTimeDomainData(d);
            let s = 0; for (let i = 0; i < d.length; i++) { const v = (d[i] - 128) / 128; s += v * v; }
            const lvl = Math.min(100, Math.sqrt(s / d.length) * 400);
            smooth = smooth * .85 + lvl * .15;
            const t = +$('#t').value;
            $('#m').style.width = smooth + '%';
            const col = smooth > t ? 'var(--bad)' : smooth > t * .7 ? 'var(--warn)' : 'var(--ok)';
            $('#m').style.background = col;
            red = smooth > t ? Math.min(red + 1, 60) : Math.max(0, red - 1);
            $('#amp').textContent = red > 25 ? '🔴' : smooth > t * .7 ? '🟡' : '🟢';
            raf = requestAnimationFrame(loop);
          };
          loop();
        });
        return stop;
      }
    };
    function showTab() {
      if (cleanupTab) cleanupTab();
      $('#tabs').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.t === tab));
      $('#classBox').style.display = tab === 'dice' || tab === 'noise' ? 'none' : '';
      el.querySelector('.grid').style.gridTemplateColumns = tab === 'dice' || tab === 'noise' ? 'minmax(0,1fr)' : '';
      const p = document.createElement('div'); p.id = 'panel';
      $('#panel').replaceWith(p); // frisches Element → keine doppelten Event-Listener
      cleanupTab = TABS[tab](p) || null;
    }
    $('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; showTab(); } });
    drawClasses(); showTab();
    return () => { if (cleanupTab) cleanupTab(); };
  }
});
