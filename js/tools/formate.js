/* Formate & Rahmen: Größen-Übersicht + Rahmen-Vorlagen mit Sicherheitszonen */
W.register({
  id: 'formate', cat: 'create', ico: '📐', name: 'Formate & Rahmen',
  desc: 'Alle Größen für Instagram, TikTok, Facebook & YouTube – mit Rahmen-Vorlagen zum Download.',
  keywords: 'formate größen maße pixel seitenverhältnis instagram tiktok facebook youtube rahmen vorlage sicherheitszone safe zone',
  render(el) {
    const ROWS = [
      ['Instagram', 'Feed-Post Hochformat', '1080 × 1350', '4:5', 'ig-portrait'],
      ['Instagram', 'Feed-Post Quadrat', '1080 × 1080', '1:1', 'ig-post'],
      ['Instagram', 'Story / Reel', '1080 × 1920', '9:16', 'reel'],
      ['Instagram', 'Profilbild', '320 × 320 (rund)', '1:1', null],
      ['TikTok', 'Video', '1080 × 1920', '9:16', 'reel'],
      ['TikTok', 'Profilbild', '200 × 200 (rund)', '1:1', null],
      ['Facebook', 'Post Quadrat / Hochformat', '1080 × 1080 / 1080 × 1350', '1:1 / 4:5', 'ig-post'],
      ['Facebook', 'Link-Bild', '1200 × 630', '1.91:1', 'fb-post'],
      ['Facebook', 'Story / Reel', '1080 × 1920', '9:16', 'reel'],
      ['Facebook', 'Titelbild', '1640 × 624', '2.63:1', 'fb-cover'],
      ['YouTube', 'Video', '1920 × 1080 (oder 3840 × 2160)', '16:9', 'yt'],
      ['YouTube', 'Short', '1080 × 1920', '9:16', 'reel'],
      ['YouTube', 'Thumbnail', '1280 × 720', '16:9', 'yt-thumb'],
      ['YouTube', 'Kanalbanner', '2560 × 1440 (sicher: 1546 × 423)', '16:9', 'yt-banner'],
      ['Pinterest', 'Pin', '1000 × 1500', '2:3', 'pin'],
      ['LinkedIn', 'Post Bild', '1200 × 627 / 1080 × 1080', '1.91:1 / 1:1', 'fb-post'],
      ['X / Twitter', 'Bild im Post', '1600 × 900', '16:9', 'x']
    ];
    el.innerHTML = `
    <div class="card" style="overflow-x:auto">
      <table class="simple">
        <tr><th>Plattform</th><th>Was</th><th>Größe (Pixel)</th><th>Verhältnis</th><th></th></tr>
        ${ROWS.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td style="white-space:nowrap">${r[2]}</td><td>${r[3]}</td>
          <td style="white-space:nowrap">${r[4] ? `<button class="btn ghost small" data-frame="${r[4]}" type="button">⬇ Rahmen</button> <button class="btn soft small" data-open="${r[4]}" type="button">Gestalten</button>` : ''}</td></tr>`).join('')}
      </table>
    </div>
    <div class="grid two" style="margin-top:1rem">
      <div class="card stack"><h3>Sicherheitszonen bei 9:16 (Reels, TikTok, Shorts)</h3>
        <div class="stage-wrap"><canvas id="demo" width="540" height="960"></canvas></div>
      </div>
      <div class="card stack"><h3>Gut zu wissen</h3>
        <ul class="list">
          <li><b>Wichtiges in die Mitte:</b> Oben verdecken Profil & Suche, unten Beschreibung & Ton, rechts die Like-/Kommentar-Buttons.</li>
          <li><b>Hochformat schlägt Quadrat:</b> 4:5 im Feed und 9:16 bei Video nehmen am meisten Platz auf dem Handy ein.</li>
          <li><b>Raster-Vorschau:</b> Instagram zeigt im Profil-Raster Hochformat-Posts mittig auf 3:4 beschnitten.</li>
          <li><b>Thumbnails:</b> Große Schrift (max. 3–5 Wörter), starker Kontrast, Gesicht mit Emotion.</li>
          <li><b>Rahmen-Vorlage:</b> PNG mit transparenter Mitte und markierten Zonen – in CapCut, Canva o. Ä. als oberste Ebene einsetzen und zum Export ausblenden.</li>
        </ul>
      </div>
    </div>`;
    const $ = s => el.querySelector(s);
    function frame(id, w, h, preview) {
      const f = W.FORMATS.find(x => x.id === id);
      const c = document.createElement('canvas'); c.width = w || f.w; c.height = h || f.h;
      const st = new W.Stage(c, c.width, c.height);
      st.bg = { type: 'color', color: preview ? '#1f2937' : 'rgba(0,0,0,0)' };
      st.safe = f.safe || null; st.showSafe = true;
      st.draw();
      const x = c.getContext('2d');
      x.strokeStyle = 'rgba(79,70,229,.9)'; x.lineWidth = Math.max(2, c.width / 400); x.setLineDash([]);
      x.strokeRect(1, 1, c.width - 2, c.height - 2);
      x.beginPath(); x.moveTo(c.width / 2, 0); x.lineTo(c.width / 2, c.height); x.moveTo(0, c.height / 2); x.lineTo(c.width, c.height / 2);
      x.strokeStyle = 'rgba(79,70,229,.35)'; x.stroke();
      return c;
    }
    const demo = frame('reel', 540, 960, true);
    $('#demo').getContext('2d').drawImage(demo, 0, 0);
    el.addEventListener('click', e => {
      const fb = e.target.closest('[data-frame]');
      if (fb) frame(fb.dataset.frame).toBlob(b => W.download(b, `rahmen-${fb.dataset.frame}.png`));
      const ob = e.target.closest('[data-open]');
      if (ob) { W.save('design:fmt', W.FORMATS.findIndex(f => f.id === ob.dataset.open)); location.hash = '#/design'; }
    });
  }
});
