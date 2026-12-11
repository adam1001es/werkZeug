/* Story-Planer: Erzählstrukturen + Storyboard */
W.register({
  id: 'story', cat: 'social', ico: '🎬', name: 'Story & Storyboard',
  desc: 'Geschichten nach bewährten Strukturen planen und Szenen fürs Video storyboarden.',
  keywords: 'storytelling heldenreise storyboard drehbuch szenen video planen geschichte erzählen',
  render(el) {
    const STRUCT = {
      'Story Spine (Pixar)': ['Es war einmal …', 'Jeden Tag …', 'Bis eines Tages …', 'Deshalb …', 'Deshalb …', 'Bis schließlich …', 'Und seitdem …'],
      'Drei-Akt-Struktur': ['Akt 1 – Ausgangslage: Wer? Wo? Was ist normal?', 'Auslösendes Ereignis: Was bringt alles ins Rollen?', 'Akt 2 – Konflikt: Welche Hindernisse gibt es?', 'Tiefpunkt: Wann scheint alles verloren?', 'Akt 3 – Höhepunkt: Die Entscheidung / der Kampf', 'Auflösung: Wie ist es danach?'],
      'Heldenreise (kurz)': ['Gewohnte Welt', 'Ruf zum Abenteuer', 'Weigerung', 'Begegnung mit dem Mentor', 'Überschreiten der Schwelle', 'Prüfungen, Verbündete, Feinde', 'Die größte Prüfung', 'Belohnung', 'Rückweg', 'Verwandlung', 'Rückkehr mit dem Elixier'],
      'Problem – Lösung – Ergebnis': ['Problem: Welches Problem hat deine Zielgruppe?', 'Aufregen: Warum ist das so schlimm / nervig?', 'Lösung: Was ist die Lösung?', 'Beweis: Beispiel, Zahl oder Erfahrung', 'Ergebnis: Wie sieht es danach aus?', 'Handlungsaufruf: Was soll der Zuschauer tun?'],
      'Vorher – Nachher – Brücke': ['Vorher: Wie ist die Situation jetzt?', 'Nachher: Wie könnte sie sein?', 'Brücke: Wie kommt man dorthin?'],
      'Unterrichtsstunde als Story': ['Einstieg / Hook: Rätsel, Bild, Frage', 'Problemstellung: Was wollen wir herausfinden?', 'Erarbeitung: Wie gehen wir vor?', 'Sicherung: Was haben wir herausgefunden?', 'Transfer: Wo hilft uns das im Alltag?']
    };
    const SHOTS = ['Totale', 'Halbtotale', 'Nahaufnahme', 'Detail', 'Over-Shoulder', 'POV', 'Vogelperspektive', 'Froschperspektive', 'B-Roll', 'Screen-Aufnahme', 'Text-Einblendung'];
    let data = W.load('story', { title: '', struct: 'Story Spine (Pixar)', beats: {}, scenes: [] });
    el.innerHTML = `
    <div class="card" style="margin-bottom:1rem"><div class="row">
      <input type="text" id="title" placeholder="Titel deiner Geschichte / deines Videos" style="flex:1;font-size:1.1rem;font-weight:700" value="${W.esc(data.title)}">
      <button class="btn ghost" id="export" type="button">⬇ Als Text</button><button class="btn ghost" id="print" type="button">🖨 Drucken</button><button class="btn danger" id="new" type="button">Neu</button>
    </div></div>
    <div class="grid two">
      <div class="card">
        <div class="row between"><h2 style="margin:0">📖 Struktur</h2><select id="struct" style="width:auto">${Object.keys(STRUCT).map(k => `<option ${k === data.struct ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
        <div id="beats" style="margin-top:1rem"></div>
      </div>
      <div class="card">
        <div class="row between"><h2 style="margin:0">🎞️ Storyboard</h2><span class="chip accent" id="total"></span></div>
        <div id="scenes"></div>
        <button class="btn soft" id="addScene" type="button" style="margin-top:.8rem">＋ Szene hinzufügen</button>
      </div>
    </div>`;
    const $ = s => el.querySelector(s);
    const save = () => W.save('story', data);
    function drawBeats() {
      const list = STRUCT[data.struct];
      $('#beats').innerHTML = list.map((b, i) => `<div class="beat"><label class="field"><span>${i + 1}. ${W.esc(b)}</span><textarea data-b="${i}" rows="2" style="min-height:56px">${W.esc(data.beats[data.struct + i] || '')}</textarea></label></div>`).join('');
    }
    function drawScenes() {
      let total = 0;
      $('#scenes').innerHTML = data.scenes.length ? data.scenes.map((s, i) => {
        total += +s.dur || 0;
        return `<div class="scene" data-i="${i}"><div class="num">${i + 1}</div><div class="stack">
          <div class="row"><select data-f="shot" style="flex:1">${SHOTS.map(o => `<option ${o === s.shot ? 'selected' : ''}>${o}</option>`).join('')}</select>
          <input type="number" data-f="dur" value="${s.dur || ''}" min="0" placeholder="Sek." style="width:80px">
          <button class="btn ghost small" data-m="up" type="button">↑</button><button class="btn ghost small" data-m="down" type="button">↓</button><button class="btn danger small" data-m="del" type="button">🗑</button></div>
          <textarea data-f="bild" rows="2" style="min-height:50px" placeholder="Was sieht man?">${W.esc(s.bild || '')}</textarea>
          <textarea data-f="ton" rows="2" style="min-height:50px" placeholder="Was hört man? (Sprechertext, Musik, Geräusch)">${W.esc(s.ton || '')}</textarea></div></div>`;
      }).join('') : '<div class="empty">Noch keine Szenen. Plane dein Video Einstellung für Einstellung.</div>';
      $('#total').textContent = 'Gesamt: ' + W.fmtTime(total);
    }
    $('#title').addEventListener('input', e => { data.title = e.target.value; save(); });
    $('#struct').addEventListener('change', e => { data.struct = e.target.value; save(); drawBeats(); });
    $('#beats').addEventListener('input', e => { const t = e.target.closest('[data-b]'); if (t) { data.beats[data.struct + t.dataset.b] = t.value; save(); } });
    $('#addScene').addEventListener('click', () => { data.scenes.push({ shot: 'Halbtotale', dur: 5, bild: '', ton: '' }); save(); drawScenes(); });
    $('#scenes').addEventListener('input', e => {
      const f = e.target.dataset.f; if (!f) return;
      const i = +e.target.closest('.scene').dataset.i;
      data.scenes[i][f] = e.target.value; save();
      if (f === 'dur') { const tot = data.scenes.reduce((a, s) => a + (+s.dur || 0), 0); $('#total').textContent = 'Gesamt: ' + W.fmtTime(tot); }
    });
    $('#scenes').addEventListener('click', e => {
      const m = e.target.dataset.m; if (!m) return;
      const i = +e.target.closest('.scene').dataset.i, s = data.scenes;
      if (m === 'del') s.splice(i, 1);
      if (m === 'up' && i > 0) [s[i - 1], s[i]] = [s[i], s[i - 1]];
      if (m === 'down' && i < s.length - 1) [s[i + 1], s[i]] = [s[i], s[i + 1]];
      save(); drawScenes();
    });
    function asText() {
      let t = `${data.title || 'Ohne Titel'}\n${'='.repeat((data.title || 'Ohne Titel').length)}\n\nSTRUKTUR: ${data.struct}\n\n`;
      STRUCT[data.struct].forEach((b, i) => { t += `${i + 1}. ${b}\n   ${data.beats[data.struct + i] || '–'}\n\n`; });
      if (data.scenes.length) {
        t += 'STORYBOARD\n\n';
        data.scenes.forEach((s, i) => { t += `Szene ${i + 1} · ${s.shot} · ${s.dur || 0} s\n  BILD: ${s.bild || '–'}\n  TON:  ${s.ton || '–'}\n\n`; });
      }
      return t;
    }
    $('#export').addEventListener('click', () => W.download(new Blob([asText()], { type: 'text/plain' }), (data.title || 'story').replace(/[^\wäöüß-]+/gi, '_') + '.txt'));
    $('#print').addEventListener('click', () => {
      const w = window.open('', '_blank');
      if (!w) { W.toast('Pop-up blockiert'); return; }
      w.document.write(`<pre style="font:14px/1.5 system-ui;white-space:pre-wrap;padding:2rem">${W.esc(asText())}</pre>`);
      w.document.close(); w.print();
    });
    $('#new').addEventListener('click', () => {
      if (!confirm('Aktuelle Story verwerfen und neu beginnen?')) return;
      data = { title: '', struct: data.struct, beats: {}, scenes: [] }; save(); $('#title').value = ''; drawBeats(); drawScenes();
    });
    drawBeats(); drawScenes();
  }
});
