/* Timer, Stoppuhr & Pomodoro */
W.register({
  id: 'timer', cat: 'alltag', ico: '⏱️', name: 'Timer & Stoppuhr',
  desc: 'Countdown mit Signal, Stoppuhr mit Runden und Pomodoro-Fokus-Timer – auch im Vollbild.',
  keywords: 'timer stoppuhr countdown pomodoro wecker zeit fokus unterricht pause',
  render(el) {
    el.innerHTML = `
    <div class="seg" id="tabs" style="margin-bottom:1rem"><button data-t="cd" class="active">⏳ Countdown</button><button data-t="sw">⏱️ Stoppuhr</button><button data-t="po">🍅 Pomodoro</button></div>
    <div class="card" id="box" style="background:var(--panel)">
      <div class="big-display" id="disp">05:00</div>
      <div class="bar" style="margin:1rem 0"><i id="prog" style="width:0"></i></div>
      <div id="ctrl"></div>
    </div>`;
    const $ = s => el.querySelector(s);
    let tab = 'cd', iv = null, cleanup = [];
    const pad = n => String(n).padStart(2, '0');
    const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); const h = Math.floor(s / 3600); return (h ? h + ':' : '') + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60); };
    const fmtMs = ms => { const s = Math.floor(ms / 1000); return pad(Math.floor(s / 60)) + ':' + pad(s % 60) + ',' + Math.floor(ms % 1000 / 100); };
    const fsBtn = '<button class="btn ghost" data-fs type="button">⛶ Vollbild</button>';
    function setTitle(t) { document.title = t ? t + ' · werkZeug' : 'Timer · werkZeug'; }

    function countdown() {
      let total = W.load('timer:cd', 300) * 1000, left = total, end = 0, running = false;
      $('#ctrl').innerHTML = `<div class="row" style="justify-content:center;margin-bottom:.8rem">${[1, 3, 5, 10, 15, 20, 30, 45].map(m => `<button class="btn soft small" data-m="${m}" type="button">${m} min</button>`).join('')}</div>
        <div class="row" style="justify-content:center;margin-bottom:.8rem"><input type="number" id="mm" min="0" placeholder="Min" style="width:80px"><span>:</span><input type="number" id="ss" min="0" max="59" placeholder="Sek" style="width:80px"><button class="btn ghost" id="set" type="button">Setzen</button></div>
        <div class="row" style="justify-content:center"><button class="btn big" id="go" type="button">▶ Start</button><button class="btn big ghost" id="rs" type="button">↺</button>${fsBtn}</div>`;
      const show = () => { $('#disp').textContent = fmt(left); $('#prog').style.width = total ? (1 - left / total) * 100 + '%' : 0; setTitle(running ? fmt(left) : ''); };
      const stop = () => { running = false; clearInterval(iv); $('#go').textContent = '▶ Start'; };
      const set = ms => { stop(); total = left = ms; W.save('timer:cd', ms / 1000); $('#disp').classList.remove('done'); show(); };
      $('#ctrl').addEventListener('click', e => { const m = e.target.dataset.m; if (m) set(m * 60000); });
      $('#set').addEventListener('click', () => set(((+$('#mm').value || 0) * 60 + (+$('#ss').value || 0)) * 1000));
      $('#go').addEventListener('click', () => {
        if (running) { stop(); return; }
        if (left <= 0) left = total;
        W.audio(); $('#disp').classList.remove('done');
        running = true; end = Date.now() + left; $('#go').textContent = '⏸ Pause';
        iv = setInterval(() => {
          left = end - Date.now();
          if (left <= 0) { left = 0; stop(); $('#disp').classList.add('done'); W.beep(4); if (navigator.vibrate) navigator.vibrate([300, 100, 300]); }
          show();
        }, 200);
      });
      $('#rs').addEventListener('click', () => set(total));
      show();
    }
    function stopwatch() {
      let acc = 0, start = 0, running = false, laps = [];
      $('#ctrl').innerHTML = `<div class="row" style="justify-content:center"><button class="btn big" id="go" type="button">▶ Start</button><button class="btn big ghost" id="lap" type="button">🏁 Runde</button><button class="btn big ghost" id="rs" type="button">↺</button>${fsBtn}</div><ol id="laps" style="max-width:420px;margin:1rem auto;font-family:var(--mono)"></ol>`;
      const now = () => acc + (running ? Date.now() - start : 0);
      const show = () => { $('#disp').textContent = fmtMs(now()); };
      $('#prog').style.width = 0;
      $('#go').addEventListener('click', () => {
        if (running) { acc += Date.now() - start; running = false; clearInterval(iv); $('#go').textContent = '▶ Weiter'; }
        else { start = Date.now(); running = true; iv = setInterval(show, 50); $('#go').textContent = '⏸ Pause'; }
      });
      $('#lap').addEventListener('click', () => {
        const t = now(), prev = laps.length ? laps[laps.length - 1] : 0; laps.push(t);
        $('#laps').insertAdjacentHTML('afterbegin', `<li>${fmtMs(t)} <small class="muted">(+${fmtMs(t - prev)})</small></li>`);
      });
      $('#rs').addEventListener('click', () => { clearInterval(iv); running = false; acc = 0; laps = []; $('#laps').innerHTML = ''; $('#go').textContent = '▶ Start'; show(); });
      show();
    }
    function pomodoro() {
      const cfg = W.load('timer:po', { work: 25, short: 5, long: 15 });
      let phase = 'work', round = 1, left = cfg.work * 60000, end = 0, running = false;
      const NAMES = { work: '🍅 Fokus', short: '☕ Kurze Pause', long: '🌴 Lange Pause' };
      $('#ctrl').innerHTML = `<div style="text-align:center;margin-bottom:.8rem"><span class="chip accent" id="ph"></span> <span class="chip" id="rd"></span></div>
        <div class="row" style="justify-content:center"><button class="btn big" id="go" type="button">▶ Start</button><button class="btn big ghost" id="skip" type="button">⏭ Weiter</button>${fsBtn}</div>
        <div class="row" style="justify-content:center;margin-top:1rem">
          <label class="row">Fokus <input type="number" id="w" value="${cfg.work}" min="1" style="width:70px"> min</label>
          <label class="row">Pause <input type="number" id="s" value="${cfg.short}" min="1" style="width:70px"> min</label>
          <label class="row">Lange Pause <input type="number" id="l" value="${cfg.long}" min="1" style="width:70px"> min</label></div>`;
      const dur = () => cfg[phase] * 60000;
      const show = () => { $('#disp').textContent = fmt(left); $('#prog').style.width = (1 - left / dur()) * 100 + '%'; $('#ph').textContent = NAMES[phase]; $('#rd').textContent = `Runde ${round} von 4`; setTitle(running ? fmt(left) + ' ' + NAMES[phase] : ''); };
      const stop = () => { running = false; clearInterval(iv); $('#go').textContent = '▶ Start'; };
      const next = () => {
        if (phase === 'work') phase = round % 4 === 0 ? 'long' : 'short';
        else { if (phase === 'long') round = 0; round++; phase = 'work'; }
        left = dur(); show();
      };
      $('#go').addEventListener('click', () => {
        if (running) { stop(); return; }
        W.audio(); running = true; end = Date.now() + left; $('#go').textContent = '⏸ Pause';
        iv = setInterval(() => {
          left = end - Date.now();
          if (left <= 0) { W.beep(3, phase === 'work' ? 660 : 990); next(); end = Date.now() + left; }
          show();
        }, 250);
      });
      $('#skip').addEventListener('click', () => { const r = running; stop(); next(); if (r) $('#go').click(); });
      ['w', 's', 'l'].forEach((id, i) => $('#' + id).addEventListener('change', e => {
        cfg[['work', 'short', 'long'][i]] = Math.max(1, +e.target.value || 1); W.save('timer:po', cfg);
        if (!running) { left = dur(); show(); }
      }));
      show();
    }
    function showTab() {
      clearInterval(iv); setTitle('');
      $('#disp').classList.remove('done');
      $('#tabs').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.t === tab));
      const fresh = document.createElement('div'); fresh.id = 'ctrl'; $('#ctrl').replaceWith(fresh);
      ({ cd: countdown, sw: stopwatch, po: pomodoro })[tab]();
    }
    $('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; showTab(); } });
    $('#box').addEventListener('click', e => {
      if (e.target.closest('[data-fs]')) { if (document.fullscreenElement) document.exitFullscreen(); else $('#box').requestFullscreen && $('#box').requestFullscreen(); }
    });
    showTab();
    return () => { clearInterval(iv); setTitle(''); cleanup.forEach(f => f()); };
  }
});
