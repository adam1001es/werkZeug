/* Teleprompter für Videoaufnahmen */
W.register({
  id: 'teleprompter', cat: 'social', ico: '📜', name: 'Teleprompter',
  desc: 'Text läuft automatisch durch – perfekt für Videos, Reels & Präsentationen.',
  keywords: 'teleprompter prompter video ablesen skript sprechen',
  render(el) {
    const st = W.load('tp', { text: 'Hallo und willkommen!\n\nHier steht dein Skript. Schreib es links in das Feld, stell Tempo und Schriftgröße ein und drück auf Start.\n\nTipp: Leertaste = Start/Pause, Pfeiltasten = Tempo.', speed: 40, size: 48, mirror: false });
    el.innerHTML = `
    <div class="grid side">
      <div class="card stack">
        <label class="field"><span>Skript</span><textarea id="txt" rows="12">${W.esc(st.text)}</textarea></label>
        <label class="field"><span>Tempo: <b id="spV"></b></span><input type="range" id="sp" min="5" max="200" value="${st.speed}"></label>
        <label class="field"><span>Schriftgröße: <b id="szV"></b> px</span><input type="range" id="sz" min="20" max="120" value="${st.size}"></label>
        <label class="row"><input type="checkbox" id="mir" ${st.mirror ? 'checked' : ''}> Spiegeln (für Prompter-Glas)</label>
        <label class="row"><input type="checkbox" id="cd" checked> 3-Sekunden-Countdown</label>
        <div class="muted" id="dur"></div>
      </div>
      <div class="stack">
        <div class="prompter" id="pr">
          <div class="guide"></div>
          <div class="ptext" id="pt"></div>
          <div class="pctrl">
            <button class="btn small" id="play" type="button">▶ Start</button>
            <button class="btn small ghost" id="reset" type="button" style="color:#fff">⏮</button>
            <button class="btn small ghost" id="fs" type="button" style="color:#fff">⛶</button>
          </div>
        </div>
      </div>
    </div>`;
    const $ = s => el.querySelector(s);
    const pr = $('#pr'), pt = $('#pt');
    let y = 0, playing = false, last = 0, raf = null, cdTimer = null;
    function apply() {
      pt.textContent = st.text;
      pt.style.fontSize = st.size + 'px';
      pr.classList.toggle('mirror', st.mirror);
      $('#spV').textContent = st.speed; $('#szV').textContent = st.size;
      const words = (st.text.match(/\S+/g) || []).length;
      $('#dur').textContent = `${words} Wörter · ca. ${W.fmtTime(words / 140 * 60)} Sprechzeit`;
      W.save('tp', st); place();
    }
    function place() { pt.style.transform = `translateY(${-y}px)` + (st.mirror ? ' scaleX(-1)' : ''); }
    function frame(t) {
      if (!playing) return;
      const dt = last ? (t - last) / 1000 : 0; last = t;
      y += st.speed * dt * 1.2;
      const max = pt.scrollHeight - pr.clientHeight * .4;
      if (y >= max) { y = max; stop(); }
      place();
      raf = requestAnimationFrame(frame);
    }
    function start() {
      if (playing) return;
      const go = () => { playing = true; last = 0; $('#play').textContent = '⏸ Pause'; raf = requestAnimationFrame(frame); };
      if ($('#cd').checked && y === 0) {
        let n = 3; const g = document.createElement('div');
        g.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;font-size:8rem;font-weight:800;color:#fff;background:rgba(0,0,0,.6);z-index:2';
        g.textContent = n; pr.appendChild(g);
        cdTimer = setInterval(() => { n--; if (n <= 0) { clearInterval(cdTimer); g.remove(); go(); } else g.textContent = n; }, 1000);
      } else go();
    }
    function stop() { playing = false; cancelAnimationFrame(raf); $('#play').textContent = '▶ Start'; }
    $('#play').addEventListener('click', () => playing ? stop() : start());
    $('#reset').addEventListener('click', () => { stop(); y = 0; place(); });
    $('#fs').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else pr.requestFullscreen && pr.requestFullscreen(); });
    $('#txt').addEventListener('input', e => { st.text = e.target.value; apply(); });
    $('#sp').addEventListener('input', e => { st.speed = +e.target.value; apply(); });
    $('#sz').addEventListener('input', e => { st.size = +e.target.value; apply(); });
    $('#mir').addEventListener('change', e => { st.mirror = e.target.checked; apply(); });
    pr.addEventListener('wheel', e => { e.preventDefault(); y = Math.max(0, y + e.deltaY); place(); }, { passive: false });
    const onKey = e => {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      if (e.code === 'Space') { e.preventDefault(); playing ? stop() : start(); }
      if (e.key === 'ArrowUp') { st.speed = Math.min(200, st.speed + 5); $('#sp').value = st.speed; apply(); }
      if (e.key === 'ArrowDown') { st.speed = Math.max(5, st.speed - 5); $('#sp').value = st.speed; apply(); }
    };
    document.addEventListener('keydown', onKey);
    apply();
    return () => { stop(); clearInterval(cdTimer); document.removeEventListener('keydown', onKey); };
  }
});
