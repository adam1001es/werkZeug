/* Text-Schreiber: Vorlagen für Social Media, Schule & Alltag + Hook-Ideen */
W.register({
  id: 'schreiber', cat: 'text', ico: '🖋️', name: 'Text-Schreiber',
  desc: 'Fertige Vorlagen: Captions, YouTube-Texte, Elternbriefe, E-Mails, Einladungen & Hooks.',
  keywords: 'schreiben vorlage caption elternbrief email einladung bewerbung hook ideen',
  render(el) {
    const T = {
      'Instagram-Caption': {
        f: [['hook', 'Hook (erste Zeile)', 'Das hat mein Leben verändert …'], ['inhalt', 'Worum geht es?', 'Kurz die Geschichte / den Tipp'], ['tipp', 'Wichtigster Tipp / Erkenntnis', ''], ['cta', 'Handlungsaufruf', 'Speicher dir den Post für später!'], ['tags', 'Hashtags (mit Leerzeichen)', 'reels tipps alltag']],
        out: v => `${v.hook}\n\n${v.inhalt}\n\n💡 ${v.tipp}\n\n👉 ${v.cta}\n.\n.\n${tags(v.tags)}`
      },
      'YouTube-Beschreibung': {
        f: [['titel', 'Videotitel', ''], ['worum', 'In diesem Video …', 'zeige ich dir …'], ['kapitel', 'Kapitel (eine pro Zeile: 0:00 Intro)', '0:00 Intro\n1:20 Teil 1'], ['links', 'Links / Material', ''], ['tags', 'Hashtags', '']],
        out: v => `${v.titel}\n\nIn diesem Video ${v.worum}\n\n⏱ KAPITEL\n${v.kapitel}\n\n🔗 LINKS & MATERIAL\n${v.links}\n\n👍 Wenn dir das Video gefällt: Daumen hoch & abonnieren!\n\n${tags(v.tags)}`
      },
      'TikTok / Reel-Skript': {
        f: [['hook', 'Hook (0–3 Sek.)', 'Hör auf, das falsch zu machen!'], ['problem', 'Problem', ''], ['loesung', 'Lösung in 3 Schritten (eine pro Zeile)', ''], ['cta', 'Schluss / CTA', 'Folge für Teil 2']],
        out: v => `🎬 HOOK (0–3 s)\n${v.hook}\n\n😩 PROBLEM (3–8 s)\n${v.problem}\n\n✅ LÖSUNG\n${lines(v.loesung).map((l, i) => `${i + 1}. ${l}`).join('\n')}\n\n📣 ENDE\n${v.cta}`
      },
      'Elternbrief': {
        f: [['klasse', 'Klasse', '5b'], ['anlass', 'Anlass / Betreff', 'Wandertag am 12. Mai'], ['details', 'Details (Ort, Zeit, Kosten …)', ''], ['mitbringen', 'Bitte mitbringen', ''], ['frist', 'Rückmeldung bis', ''], ['name', 'Dein Name', '']],
        out: v => `Liebe Eltern der Klasse ${v.klasse},\n\nhiermit möchte ich Sie über Folgendes informieren: ${v.anlass}.\n\n${v.details}\n${v.mitbringen ? `\nBitte geben Sie Ihrem Kind Folgendes mit: ${v.mitbringen}\n` : ''}${v.frist ? `\nBitte geben Sie den unteren Abschnitt bis ${v.frist} unterschrieben zurück.\n` : ''}\nBei Fragen können Sie sich jederzeit gern an mich wenden.\n\nMit freundlichen Grüßen\n${v.name}\n\n✂ - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -\n\nName des Kindes: ______________________  Klasse: ${v.klasse}\n\nIch habe die Information „${v.anlass}“ zur Kenntnis genommen.\n\n______________________________\nDatum, Unterschrift Erziehungsberechtigte/r`
      },
      'E-Mail (formell)': {
        f: [['anrede', 'Anrede', 'Sehr geehrte Frau Müller'], ['anliegen', 'Anliegen', ''], ['bitte', 'Konkrete Bitte / nächster Schritt', ''], ['name', 'Dein Name', '']],
        out: v => `${v.anrede},\n\n${v.anliegen}\n\n${v.bitte}\n\nFür Rückfragen stehe ich Ihnen gern zur Verfügung.\n\nMit freundlichen Grüßen\n${v.name}`
      },
      'E-Mail (locker)': {
        f: [['an', 'An', 'Lisa'], ['anliegen', 'Worum geht es?', ''], ['name', 'Dein Name', '']],
        out: v => `Hi ${v.an},\n\n${v.anliegen}\n\nSag mir einfach kurz Bescheid, was du denkst!\n\nLiebe Grüße\n${v.name}`
      },
      'Einladung': {
        f: [['anlass', 'Anlass', 'Mein 30. Geburtstag'], ['datum', 'Datum & Uhrzeit', ''], ['ort', 'Ort', ''], ['extra', 'Gut zu wissen (Dresscode, Essen …)', ''], ['rsvp', 'Zusage bis', ''], ['name', 'Von', '']],
        out: v => `🎉 Einladung: ${v.anlass} 🎉\n\nIch würde mich riesig freuen, wenn du dabei bist!\n\n📅 ${v.datum}\n📍 ${v.ort}\n${v.extra ? `\nℹ️ ${v.extra}\n` : ''}\nBitte gib mir bis ${v.rsvp} Bescheid, ob du kommst.\n\nBis bald!\n${v.name}`
      },
      'Story (Storytelling-Post)': {
        f: [['vorher', 'Ausgangslage – wie war es vorher?', ''], ['wendepunkt', 'Wendepunkt – was ist passiert?', ''], ['nachher', 'Ergebnis – wie ist es jetzt?', ''], ['lehre', 'Lehre für die Leser', '']],
        out: v => `Vor einiger Zeit: ${v.vorher}\n\nDann kam der Moment, der alles verändert hat: ${v.wendepunkt}\n\nHeute? ${v.nachher}\n\nWas ich daraus gelernt habe: ${v.lehre}\n\nKennst du das auch? Schreib's in die Kommentare 👇`
      },
      'Kurz-Bio (Profil)': {
        f: [['wer', 'Wer bist du?', 'Lehrerin & Content Creator'], ['was', 'Was bietest du?', 'Tipps für entspanntes Lernen'], ['emoji', 'Emojis', '📚✨'], ['cta', 'Link/CTA', 'Gratis-Material ↓']],
        out: v => `${v.emoji} ${v.wer}\n💡 ${v.was}\n👇 ${v.cta}`
      },
      'Arbeitsauftrag (Schule)': {
        f: [['thema', 'Thema', ''], ['ziel', 'Ziel', 'Du kannst …'], ['schritte', 'Aufgaben (eine pro Zeile)', ''], ['zeit', 'Zeit', '20 Minuten'], ['sozial', 'Sozialform', 'Partnerarbeit']],
        out: v => `📘 ${v.thema}\n\n🎯 Ziel: ${v.ziel}\n⏱ Zeit: ${v.zeit}\n👥 Sozialform: ${v.sozial}\n\nAUFGABEN\n${lines(v.schritte).map((l, i) => `${i + 1}. ${l}`).join('\n')}\n\n✅ Fertig? Vergleiche deine Ergebnisse mit einem Partner / einer Partnerin.`
      }
    };
    const HOOKS = [
      'Niemand sagt dir das über {t} …', '3 Fehler bei {t}, die fast alle machen', 'So habe ich {t} in 7 Tagen gelernt', 'Hör auf mit {t}, bevor du das gesehen hast',
      'Das Geheimnis hinter {t}, das keiner verrät', 'Ich habe {t} 30 Tage lang getestet – das ist passiert', 'Wenn du {t} willst, speicher dir das', '{t} in unter 60 Sekunden erklärt',
      'Unpopular Opinion: {t} wird überbewertet', 'Der einfachste Trick für {t}', 'POV: Du verstehst endlich {t}', 'Warum {t} bei dir nicht klappt (und wie doch)',
      'Das hätte ich gern früher über {t} gewusst', 'Spar dir Stunden bei {t} mit diesem Trick', 'Vorher vs. nachher: {t}', 'Mach DAS, bevor du mit {t} anfängst'
    ];
    function tags(s) { return (s || '').split(/[\s,]+/).filter(Boolean).map(t => '#' + t.replace(/^#/, '')).join(' '); }
    function lines(s) { return (s || '').split('\n').map(x => x.trim()).filter(Boolean); }

    const vals = W.load('schreiber:vals', {});
    let cur = W.load('schreiber:cur', 'Instagram-Caption');
    if (!T[cur]) cur = 'Instagram-Caption';
    el.innerHTML = `
    <div class="grid two">
      <div class="card stack">
        <label class="field"><span>Vorlage</span><select id="tpl">${Object.keys(T).map(k => `<option ${k === cur ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
        <div id="fields" class="stack"></div>
      </div>
      <div class="stack">
        <div class="card stack">
          <div class="row between"><h3 style="margin:0">Ergebnis</h3><span class="muted" id="cnt"></span></div>
          <textarea id="out" rows="14" style="min-height:280px"></textarea>
          <div class="row"><button class="btn" id="copy" type="button">📋 Kopieren</button><button class="btn ghost" id="toText" type="button">📝 In Text-Werkstatt prüfen</button><button class="btn ghost" id="toNote" type="button">🗒️ Als Notiz speichern</button></div>
        </div>
        <div class="card stack">
          <h3>💡 Hook-Ideen-Generator</h3>
          <div class="row"><input type="text" id="topic" placeholder="Thema, z. B. Zeitmanagement" style="flex:1"><button class="btn soft" id="gen" type="button">Ideen</button></div>
          <ul class="list" id="hooks"></ul>
        </div>
      </div>
    </div>`;
    const $ = s => el.querySelector(s);
    function drawFields() {
      $('#fields').innerHTML = T[cur].f.map(([k, label, ph]) => {
        const v = W.esc(vals[cur + '.' + k] || '');
        const multi = /pro Zeile|Details|Worum|Anliegen|Ausgangslage|Wendepunkt|Ergebnis|Lehre|Problem|inhalt/i.test(label) || k === 'inhalt';
        return `<label class="field"><span>${label}</span>${multi ? `<textarea data-k="${k}" rows="3" style="min-height:70px" placeholder="${W.esc(ph)}">${v}</textarea>` : `<input type="text" data-k="${k}" value="${v}" placeholder="${W.esc(ph)}">`}</label>`;
      }).join('');
      $('#fields').querySelectorAll('[data-k]').forEach(i => i.addEventListener('input', () => { vals[cur + '.' + i.dataset.k] = i.value; W.save('schreiber:vals', vals); gen(); }));
      gen();
    }
    function gen() {
      const v = {};
      for (const [k, , ph] of T[cur].f) v[k] = (vals[cur + '.' + k] || '').trim() || (ph && !/pro Zeile/.test(ph) ? ph : '…');
      $('#out').value = T[cur].out(v).replace(/\n{3,}/g, '\n\n');
      $('#cnt').textContent = $('#out').value.length + ' Zeichen';
    }
    $('#tpl').addEventListener('change', () => { cur = $('#tpl').value; W.save('schreiber:cur', cur); drawFields(); });
    $('#out').addEventListener('input', () => { $('#cnt').textContent = $('#out').value.length + ' Zeichen'; });
    $('#copy').addEventListener('click', () => W.copy($('#out').value));
    $('#toText').addEventListener('click', () => { W.save('text:draft', $('#out').value); location.hash = '#/text'; });
    $('#toNote').addEventListener('click', () => {
      const notes = W.load('notes', []);
      notes.unshift({ id: W.uid(), title: cur, body: $('#out').value, color: '', pinned: false, t: Date.now() });
      W.save('notes', notes); W.toast('Als Notiz gespeichert 🗒️');
    });
    function hooks() {
      const t = $('#topic').value.trim() || 'dein Thema';
      const pick = HOOKS.slice().sort(() => Math.random() - .5).slice(0, 6);
      $('#hooks').innerHTML = pick.map(h => { const s = h.replace('{t}', t); return `<li class="row"><span style="flex:1">${W.esc(s)}</span><button class="btn ghost small" data-c="${W.esc(s)}" type="button">📋</button></li>`; }).join('');
    }
    $('#gen').addEventListener('click', hooks);
    $('#topic').addEventListener('keydown', e => { if (e.key === 'Enter') hooks(); });
    $('#hooks').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) W.copy(b.dataset.c); });
    drawFields(); hooks();
  }
});
