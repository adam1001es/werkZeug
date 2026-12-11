/* Passwort-Generator (kryptografisch sicherer Zufall) */
W.register({
  id: 'passwort', cat: 'alltag', ico: '🔐', name: 'Passwort-Generator',
  desc: 'Sichere Passwörter und gut merkbare Passphrasen – nur auf deinem Gerät erzeugt.',
  keywords: 'passwort password sicher generator passphrase pin',
  render(el) {
    const WORDS = 'apfel anker bach baum berg blume boot brief brot burg dach dose eiche eimer engel ente erde feder fels fenster fisch flamme flasche floh fluss garten gabel geist gold gras hafen hammer hand haus himmel honig hut igel insel jacke kaffee kamel kerze kiste klee knopf koffer krone kugel lampe laub licht lowe mantel markt maus meer mond moos nebel nest nudel ofen orgel palme papier pferd pilz planet quelle rabe regen ring rose sand schaf schiff schnee sonne spiegel stern stuhl tal tanne teller tiger tisch tor turm uhr vogel wald wasser welle wind wolke zahn zelt zucker zwerg'.split(' ');
    const st = W.load('pw', { mode: 'pw', len: 16, upper: true, lower: true, digits: true, symbols: true, words: 4, sep: '-', ambig: true });
    el.innerHTML = `
    <div class="card stack" style="max-width:720px">
      <div class="seg" id="mode"><button data-m="pw">Passwort</button><button data-m="phrase">Passphrase</button><button data-m="pin">PIN</button></div>
      <div class="row"><input type="text" id="out" readonly style="flex:1;font-family:var(--mono);font-size:1.25rem;font-weight:600"><button class="btn" id="cp" type="button">📋</button><button class="btn ghost" id="re" type="button">↻</button></div>
      <div class="bar" id="strength"><i></i></div><small class="muted" id="sl"></small>
      <div id="opts" class="stack"></div>
      <div class="note" style="font-size:.85rem">Die Passwörter werden mit dem Zufallsgenerator deines Browsers erzeugt und nirgends gespeichert oder gesendet. Nutze für jeden Dienst ein eigenes Passwort und am besten einen Passwort-Manager.</div>
    </div>`;
    const $ = s => el.querySelector(s);
    const rnd = n => { const lim = Math.floor(0x100000000 / n) * n; let x; do { x = crypto.getRandomValues(new Uint32Array(1))[0]; } while (x >= lim); return x % n; };
    function opts() {
      $('#mode').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.m === st.mode));
      if (st.mode === 'pw') $('#opts').innerHTML = `<label class="field"><span>Länge: <b>${st.len}</b></span><input type="range" data-k="len" min="6" max="64" value="${st.len}"></label>
        <div class="row">${[['upper', 'A–Z'], ['lower', 'a–z'], ['digits', '0–9'], ['symbols', '!@#$…'], ['ambig', 'Verwechselbare weglassen (l, 1, O, 0)']].map(([k, l]) => `<label class="row"><input type="checkbox" data-k="${k}" ${st[k] ? 'checked' : ''}> ${l}</label>`).join('')}</div>`;
      else if (st.mode === 'phrase') $('#opts').innerHTML = `<label class="field"><span>Wörter: <b>${st.words}</b></span><input type="range" data-k="words" min="3" max="8" value="${st.words}"></label>
        <label class="field"><span>Trennzeichen</span><select data-k="sep">${['-', '.', '_', ' ', '+'].map(s => `<option value="${s}" ${st.sep === s ? 'selected' : ''}>${s === ' ' ? 'Leerzeichen' : s}</option>`).join('')}</select></label>`;
      else $('#opts').innerHTML = `<label class="field"><span>Stellen: <b>${st.pinLen || 6}</b></span><input type="range" data-k="pinLen" min="4" max="12" value="${st.pinLen || 6}"></label>`;
      $('#opts').querySelectorAll('[data-k]').forEach(i => i.addEventListener('input', () => { st[i.dataset.k] = i.type === 'checkbox' ? i.checked : i.type === 'range' ? +i.value : i.value; W.save('pw', st); opts(); gen(); }));
    }
    function gen() {
      let out = '', bits = 0;
      if (st.mode === 'pw') {
        let sets = [];
        if (st.upper) sets.push('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
        if (st.lower) sets.push('abcdefghijklmnopqrstuvwxyz');
        if (st.digits) sets.push('0123456789');
        if (st.symbols) sets.push('!@#$%&*?+-=_.:;');
        if (!sets.length) sets = ['abcdefghijklmnopqrstuvwxyz'];
        if (st.ambig) sets = sets.map(s => s.replace(/[lI1O0o]/g, ''));
        const all = sets.join('');
        const chars = sets.map(s => s[rnd(s.length)]);
        while (chars.length < st.len) chars.push(all[rnd(all.length)]);
        for (let i = chars.length - 1; i > 0; i--) { const j = rnd(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
        out = chars.slice(0, st.len).join(''); bits = st.len * Math.log2(all.length);
      } else if (st.mode === 'phrase') {
        const ws = Array.from({ length: st.words }, () => { const w = WORDS[rnd(WORDS.length)]; return w[0].toUpperCase() + w.slice(1); });
        out = ws.join(st.sep) + st.sep + rnd(100); bits = st.words * Math.log2(WORDS.length) + Math.log2(100);
      } else {
        const l = st.pinLen || 6; out = Array.from({ length: l }, () => rnd(10)).join(''); bits = l * Math.log2(10);
      }
      $('#out').value = out;
      const p = Math.min(100, bits / 100 * 100), lab = bits < 40 ? ['schwach', 'bad'] : bits < 60 ? ['mittel', 'warn'] : bits < 80 ? ['stark', 'ok'] : ['sehr stark', 'ok'];
      $('#strength').className = 'bar ' + lab[1]; $('#strength').firstChild.style.width = p + '%';
      $('#sl').textContent = `Stärke: ${lab[0]} (≈ ${Math.round(bits)} Bit Zufall)`;
    }
    $('#mode').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { st.mode = b.dataset.m; W.save('pw', st); opts(); gen(); } });
    $('#cp').addEventListener('click', () => W.copy($('#out').value));
    $('#re').addEventListener('click', gen);
    opts(); gen();
  }
});
