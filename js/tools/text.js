/* Text-Werkstatt: kürzen, verbessern, analysieren */
W.register({
  id: 'text', cat: 'text', ico: '📝', name: 'Text-Werkstatt',
  desc: 'Texte kürzen, verbessern, Füllwörter finden, Zeichen zählen & Lesbarkeit prüfen.',
  keywords: 'text kürzen verbessern zusammenfassen füllwörter zeichen zählen wörter lesbarkeit rechtschreibung',
  render(el) {
    const FILLERS = ['eigentlich', 'halt', 'quasi', 'irgendwie', 'sozusagen', 'gewissermaßen', 'ziemlich', 'relativ', 'eben', 'mal', 'wohl', 'einfach', 'wirklich', 'tatsächlich', 'natürlich', 'grundsätzlich', 'praktisch', 'letztendlich', 'schlussendlich', 'ja', 'doch', 'echt', 'total', 'eher', 'etwas', 'gewisse', 'gewissen', 'gewisser', 'durchaus', 'im Grunde', 'an sich', 'irgendwo', 'nun', 'also', 'bereits', 'ohnehin', 'sicherlich', 'vielleicht', 'überhaupt', 'absolut', 'definitiv', 'ganz', 'sehr', 'gerade'];
    const STOP = new Set('der die das und oder aber in im ist sind war waren ein eine einer eines einem einen zu zum zur mit von auf für an am als auch es er sie wir ihr ich du nicht noch nur so wie bei aus dem den des dass daß wird werden hat haben hatte kann können man sich sein seine ihre ihr was wenn dann denn da hier dort um über nach vor durch bis ab sehr mehr schon immer wieder alle alles diese dieser dieses diesen the a an of to and is are'.split(' '));
    const LIMITS = [['X / Twitter', 280], ['Threads', 500], ['Instagram-Caption', 2200], ['TikTok-Beschreibung', 4000], ['YouTube-Titel', 100], ['YouTube-Beschreibung', 5000], ['LinkedIn-Post', 3000], ['SMS', 160], ['Meta-Beschreibung (SEO)', 160]];

    el.innerHTML = `
    <div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,340px)">
      <div class="stack">
        <div class="card stack">
          <textarea id="ta" rows="14" placeholder="Füge hier deinen Text ein …" style="min-height:300px"></textarea>
          <div class="row">
            <button class="btn" data-a="improve" type="button">✨ Verbessern</button>
            <button class="btn soft" data-a="shorten" type="button">✂️ Kürzen auf</button>
            <select id="ratio" style="width:auto"><option value="0.7">70 %</option><option value="0.5" selected>50 %</option><option value="0.3">30 %</option><option value="1s">1 Satz</option><option value="3s">3 Sätze</option></select>
            <button class="btn soft" data-a="fillers" type="button">🧹 Füllwörter entfernen</button>
            <span class="spacer"></span>
            <button class="btn ghost small" data-a="undo" type="button" title="Rückgängig">↶ Zurück</button>
            <button class="btn ghost small" data-a="copy" type="button">📋 Kopieren</button>
          </div>
          <div class="row">
            <button class="btn ghost small" data-a="upper" type="button">GROSS</button>
            <button class="btn ghost small" data-a="lower" type="button">klein</button>
            <button class="btn ghost small" data-a="sentence" type="button">Satzanfänge groß</button>
            <button class="btn ghost small" data-a="oneline" type="button">Zeilenumbrüche entfernen</button>
            <button class="btn ghost small" data-a="sort" type="button">Zeilen sortieren</button>
            <button class="btn ghost small" data-a="dedupe" type="button">Doppelte Zeilen weg</button>
            <button class="btn ghost small" data-a="bullets" type="button">• Aufzählung</button>
            <button class="btn ghost small" data-a="hashtags" type="button"># Hashtags aus Wörtern</button>
            <button class="btn ghost small" data-a="clear" type="button">Leeren</button>
          </div>
        </div>
        <div class="card"><h3>Hinweise zum Text</h3><div id="tips" class="muted">Schreib oder füge Text ein.</div></div>
      </div>
      <div class="stack">
        <div class="card"><div class="kpis" id="kpis"></div></div>
        <div class="card"><h3>Lesbarkeit</h3><div id="read"></div></div>
        <div class="card"><h3>Zeichen-Limits</h3><div id="limits" class="stack"></div></div>
      </div>
    </div>`;
    const $ = s => el.querySelector(s);
    const ta = $('#ta');
    ta.value = W.load('text:draft', '');
    const undo = [];
    const setText = (v) => { undo.push(ta.value); if (undo.length > 50) undo.shift(); ta.value = v; update(); };

    const sentencesOf = t => (t.replace(/\s+/g, ' ').match(/[^.!?…]+(?:[.!?…]+["“”»«']?|$)/g) || []).map(s => s.trim()).filter(Boolean);
    const wordsOf = t => t.match(/[A-Za-zÄÖÜäöüß0-9][\wÄÖÜäöüß'-]*/g) || [];
    const syll = w => Math.max(1, (w.toLowerCase().match(/[aeiouyäöü]+/g) || []).length);

    function improve(t) {
      let s = t.replace(/\r/g, '');
      s = s.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n');
      s = s.replace(/ +([,.;:!?])/g, '$1');
      s = s.replace(/([,;:!?])(?=[A-Za-zÄÖÜäöüß])/g, '$1 ');
      s = s.replace(/\.(?=[A-ZÄÖÜ][a-zäöüß])/g, '. ');
      s = s.replace(/(\p{Ll}{3,})\.(\p{Ll}{3,})\b/gu, (m, a, b) => /^(com|org|net|info|html?|php|pdf|jpe?g|png|mp[34]|txt|docx?)$/i.test(b) ? m : a + '. ' + b);
      s = s.replace(/\.{3}/g, '…').replace(/([!?]){2,}/g, '$1');
      s = s.replace(/ - /g, ' – ');
      s = s.replace(/"([^"\n]+)"/g, '„$1“');
      s = s.replace(/\b(\p{L}+) \1\b/giu, '$1');
      s = s.replace(/(^|[.!?…]\s+|\n)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());
      s = s.replace(/\bi\b/g, 'I').replace(/\bz\.b\./gi, 'z. B.').replace(/\bd\.h\./gi, 'd. h.').replace(/\bu\.a\./gi, 'u. a.');
      return s.trim();
    }
    function shorten(t, ratio) {
      const paras = sentencesOf(t);
      if (paras.length < 2) return t;
      const freq = {};
      for (const w of wordsOf(t)) { const k = w.toLowerCase(); if (!STOP.has(k) && k.length > 2) freq[k] = (freq[k] || 0) + 1; }
      const scored = paras.map((s, i) => {
        const ws = wordsOf(s); let sc = 0;
        for (const w of ws) sc += freq[w.toLowerCase()] || 0;
        sc = ws.length ? sc / Math.pow(ws.length, .6) : 0;
        if (i === 0) sc *= 1.5;
        if (/\d/.test(s)) sc *= 1.1;
        return { s, i, sc };
      });
      let keep;
      if (String(ratio).endsWith('s')) keep = parseInt(ratio, 10);
      else {
        const target = t.length * ratio; let len = 0; keep = 0;
        for (const x of scored.slice().sort((a, b) => b.sc - a.sc)) { if (len >= target && keep) break; len += x.s.length; keep++; }
      }
      return scored.slice().sort((a, b) => b.sc - a.sc).slice(0, Math.max(1, keep)).sort((a, b) => a.i - b.i).map(x => x.s).join(' ');
    }
    function removeFillers(t) {
      let s = t;
      for (const f of FILLERS) s = s.replace(new RegExp(`(^|[\\s(„"])${f}(?=[\\s,.!?;:)“"]|$)`, 'giu'), '$1');
      return s.replace(/ {2,}/g, ' ').replace(/ +([,.!?;:])/g, '$1').replace(/,\s*,/g, ',').replace(/(^|[.!?…]\s+)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());
    }

    function update() {
      if (!ta.isConnected) return;
      const t = ta.value;
      W.save('text:draft', t);
      const words = wordsOf(t), sents = sentencesOf(t);
      const paras = t.split(/\n\s*\n/).filter(p => p.trim()).length;
      $('#kpis').innerHTML = [
        ['Zeichen', t.length], ['ohne Leerz.', t.replace(/\s/g, '').length], ['Wörter', words.length], ['Sätze', sents.length],
        ['Absätze', paras], ['Lesezeit', W.fmtTime(words.length / 220 * 60)], ['Sprechzeit', W.fmtTime(words.length / 140 * 60)], ['Ø Wörter/Satz', sents.length ? (words.length / sents.length).toFixed(1) : 0]
      ].map(([k, v]) => `<div><small class="muted">${k}</small><span class="kpi" style="font-size:1.15rem">${v}</span></div>`).join('');

      // Lesbarkeit nach Amstad (deutsche Flesch-Formel)
      if (words.length >= 5 && sents.length) {
        const asl = words.length / sents.length;
        const asw = words.reduce((a, w) => a + syll(w), 0) / words.length;
        const f = Math.max(0, Math.min(100, Math.round(180 - asl - 58.5 * asw)));
        const lab = f >= 80 ? ['sehr leicht', 'ok'] : f >= 60 ? ['leicht', 'ok'] : f >= 50 ? ['mittel', 'warn'] : f >= 30 ? ['schwer', 'warn'] : ['sehr schwer', 'bad'];
        $('#read').innerHTML = `<div class="row between"><span class="kpi">${f}</span><span class="chip">${lab[0]}</span></div><div class="bar ${lab[1]}"><i style="width:${f}%"></i></div><small class="muted">Flesch-Index (0 = schwer, 100 = leicht). Für Social Media & Schüler: 60+ anpeilen.</small>`;
      } else $('#read').innerHTML = '<small class="muted">Mindestens ein paar Sätze eingeben.</small>';

      $('#limits').innerHTML = LIMITS.map(([n, max]) => {
        const p = t.length / max, cls = p > 1 ? 'bad' : p > .9 ? 'warn' : 'ok';
        return `<div><div class="row between" style="font-size:.85rem"><span>${n}</span><span class="${p > 1 ? 'prio-hoch' : 'muted'}">${t.length} / ${max}</span></div><div class="bar ${cls}"><i style="width:${Math.min(100, p * 100)}%"></i></div></div>`;
      }).join('');

      const tips = [];
      const found = {};
      for (const f of FILLERS) {
        const m = t.match(new RegExp(`(^|[\\s(„"])${f}(?=[\\s,.!?;:)“"]|$)`, 'giu'));
        if (m) found[f] = m.length;
      }
      const fl = Object.entries(found).sort((a, b) => b[1] - a[1]);
      if (fl.length) tips.push(`🧹 <b>Füllwörter:</b> ${fl.slice(0, 12).map(([w, n]) => `<span class="mark-filler">${W.esc(w)}</span>${n > 1 ? ' ×' + n : ''}`).join(', ')}`);
      const longS = sents.filter(s => wordsOf(s).length > 25);
      if (longS.length) tips.push(`📏 <b>${longS.length} lange${longS.length > 1 ? '' : 'r'} Satz/Sätze</b> (über 25 Wörter) – teile sie auf. Z. B.: „${W.esc(longS[0].slice(0, 90))}…“`);
      const passive = (t.match(/\b(wird|werden|wurde|wurden|worden)\b[^.!?]{0,60}\b(ge\w+t|ge\w+en)\b/gi) || []).length;
      if (passive) tips.push(`🔁 <b>${passive}× Passiv</b> gefunden – aktive Sätze wirken direkter.`);
      const freq = {};
      for (const w of wordsOf(t)) { const k = w.toLowerCase(); if (!STOP.has(k) && k.length > 4) freq[k] = (freq[k] || 0) + 1; }
      const reps = Object.entries(freq).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 6);
      if (reps.length) tips.push(`🔂 <b>Wiederholungen:</b> ${reps.map(([w, n]) => `${W.esc(w)} (${n}×)`).join(', ')}`);
      if (/  |\s[,.!?]/.test(t)) tips.push('␣ Doppelte Leerzeichen oder Leerzeichen vor Satzzeichen – „Verbessern“ behebt das.');
      if (/!{2,}|\?{2,}/.test(t)) tips.push('❗ Mehrfache Ausrufe-/Fragezeichen wirken unprofessionell.');
      const caps = (t.match(/\b[A-ZÄÖÜ]{4,}\b/g) || []).length;
      if (caps > 2) tips.push(`🔠 ${caps} Wörter in GROSSBUCHSTABEN – wirkt wie Schreien.`);
      $('#tips').innerHTML = !t.trim() ? 'Schreib oder füge Text ein.' : tips.length ? tips.map(x => `<p>${x}</p>`).join('') : '✅ Sieht gut aus!';
    }

    el.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const t = ta.value;
      switch (b.dataset.a) {
        case 'improve': setText(improve(t)); W.toast('Text aufgeräumt ✨'); break;
        case 'shorten': { const r = $('#ratio').value; const out = shorten(t, r.endsWith('s') ? r : +r); setText(out); W.toast(`Gekürzt: ${t.length} → ${out.length} Zeichen`); break; }
        case 'fillers': setText(removeFillers(t)); break;
        case 'upper': setText(t.toUpperCase()); break;
        case 'lower': setText(t.toLowerCase()); break;
        case 'sentence': setText(t.toLowerCase().replace(/(^|[.!?…]\s+|\n)(\p{Ll})/gu, (m, a, c) => a + c.toUpperCase())); break;
        case 'oneline': setText(t.replace(/\s*\n\s*/g, ' ')); break;
        case 'sort': setText(t.split('\n').sort((a, c) => a.localeCompare(c, 'de')).join('\n')); break;
        case 'dedupe': setText([...new Set(t.split('\n'))].join('\n')); break;
        case 'bullets': setText(t.split('\n').filter(l => l.trim()).map(l => '• ' + l.replace(/^[-•*]\s*/, '')).join('\n')); break;
        case 'hashtags': {
          const ws = [...new Set(wordsOf(t).filter(w => w.length > 3 && !STOP.has(w.toLowerCase())).map(w => w.toLowerCase()))];
          const top = ws.sort((a, c) => t.split(c).length - t.split(a).length).slice(0, 12);
          setText(t + '\n\n' + top.map(w => '#' + w.replace(/[^\wäöüß]/gi, '')).join(' '));
          break;
        }
        case 'clear': setText(''); break;
        case 'undo': if (undo.length) { ta.value = undo.pop(); update(); } break;
        case 'copy': W.copy(t); break;
      }
    });
    ta.addEventListener('input', W.debounce(update, 150));
    update();
  }
});
