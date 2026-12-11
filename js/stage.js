/* werkZeug – Ebenen-Engine für Design-Studio, Video-Studio & Co.
   Zeichnet Hintergrund (Farbe, Verlauf, Bild, Video) + Ebenen (Text, Bild, Emoji)
   auf ein Canvas. Ebenen lassen sich mit Maus/Finger verschieben, skalieren, drehen. */
(function () {
  'use strict';

  W.FONTS = [
    ['Modern', 'Montserrat, system-ui, sans-serif', 800],
    ['Fett & hoch', 'Anton, Impact, sans-serif', 400],
    ['Bebas', '"Bebas Neue", Impact, sans-serif', 400],
    ['Schlank', 'Oswald, sans-serif', 600],
    ['Elegant', '"Playfair Display", Georgia, serif', 700],
    ['Handschrift', 'Caveat, cursive', 700],
    ['Marker', '"Permanent Marker", cursive', 400],
    ['Retro', 'Lobster, cursive', 400],
    ['Verspielt', 'Pacifico, cursive', 400],
    ['System', 'system-ui, -apple-system, "Segoe UI", sans-serif', 700],
    ['Schreibmaschine', '"Courier New", monospace', 700]
  ];
  let fontsP = null;
  W.loadFonts = function () {
    if (!fontsP) fontsP = Promise.all(W.FONTS.map(f => document.fonts.load(`${f[2]} 40px ${f[1]}`).catch(() => {})));
    return fontsP;
  };

  W.FORMATS = [
    { id: 'reel', name: 'Reel / TikTok / Short / Story', ratio: '9:16', w: 1080, h: 1920, safe: 'vertical' },
    { id: 'ig-portrait', name: 'Instagram Hochformat', ratio: '4:5', w: 1080, h: 1350 },
    { id: 'ig-post', name: 'Instagram / Facebook Quadrat', ratio: '1:1', w: 1080, h: 1080 },
    { id: 'yt', name: 'YouTube Video / Querformat', ratio: '16:9', w: 1920, h: 1080 },
    { id: 'yt-thumb', name: 'YouTube Thumbnail', ratio: '16:9', w: 1280, h: 720 },
    { id: 'fb-post', name: 'Facebook / LinkedIn Link-Bild', ratio: '1.91:1', w: 1200, h: 630 },
    { id: 'fb-cover', name: 'Facebook Titelbild', ratio: '2.63:1', w: 1640, h: 624 },
    { id: 'yt-banner', name: 'YouTube Kanalbanner', ratio: '16:9', w: 2560, h: 1440, safe: 'banner' },
    { id: 'pin', name: 'Pinterest Pin', ratio: '2:3', w: 1000, h: 1500 },
    { id: 'x', name: 'X / Twitter Bild', ratio: '16:9', w: 1600, h: 900 }
  ];

  W.EMOJIS = ('🔥 ✨ ⭐ 💯 ❤️ 😍 😂 🤣 😎 🤩 🥳 😱 🤯 🙌 👏 👍 👇 👉 👆 ✅ ❌ ⚠️ ❗ ❓ 💡 📌 📍 🎉 🎁 🎶 🎵 🎤 🎬 📸 🎥 📱 💻 📚 ✏️ 🎓 🏆 🥇 💪 🚀 ⏰ 📅 💬 💭 🗣️ 👀 🌈 ☀️ 🌙 🌸 🌿 🍀 🍕 ☕ 🍰 🎂 🛒 💰 💸 🏷️ 🔔 📣 ➡️ ⬅️ ⬆️ ⬇️ 🔝 🆕 🆓 💥 💫 🌟 💎 👑 🦋 🐶 🐱').split(' ');
  W.BADGES = [
    ['NEU', '#ef4444', '#ffffff'], ['SALE %', '#facc15', '#111111'], ['LINK IN BIO', '#ffffff', '#111111'],
    ['FOLGEN ➜', '#4f46e5', '#ffffff'], ['SWIPE ➜', '#111111', '#ffffff'], ['TEIL 1', '#10b981', '#ffffff'],
    ['TIPP', '#f97316', '#ffffff'], ['GEWINNSPIEL', '#ec4899', '#ffffff'], ['SPEICHERN 🔖', '#ffffff', '#111111'], ['LIVE', '#dc2626', '#ffffff']
  ];
  W.ANIMS = [['none', 'Keine'], ['fade', 'Einblenden'], ['pop', 'Aufploppen'], ['slide', 'Von unten'], ['type', 'Schreibmaschine'], ['pulse', 'Pulsieren'], ['float', 'Schweben']];

  // ---- Meine Sticker (aus dem Sticker-Maker) ----
  W.myStickers = () => W.load('stickers', []);
  W.addSticker = dataUrl => { const s = W.myStickers(); s.unshift(dataUrl); W.save('stickers', s.slice(0, 24)); };

  /** Datei → HTMLImageElement */
  W.loadImage = function (src) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = () => rej(new Error('Bild konnte nicht geladen werden'));
      img.src = typeof src === 'string' ? src : URL.createObjectURL(src);
    });
  };
  /** Datei → HTMLVideoElement (geladen, bereit) */
  W.loadVideo = function (file) {
    return new Promise((res, rej) => {
      const v = document.createElement('video');
      v.playsInline = true; v.preload = 'auto'; v.muted = true; v.setAttribute('playsinline', '');
      v.onloadeddata = () => res(v);
      v.onerror = () => rej(new Error('Video konnte nicht geladen werden'));
      v.src = URL.createObjectURL(file);
      v.load();
    });
  };
  /** Bestes verfügbares Aufnahmeformat (MP4 bevorzugt) */
  W.pickRecorderType = function (withAudio) {
    const list = withAudio
      ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4;codecs=avc1.42E01E,opus', 'video/mp4;codecs=avc1,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
      : ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    if (!window.MediaRecorder) return null;
    for (const t of list) if (MediaRecorder.isTypeSupported(t)) return t;
    return '';
  };

  const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  const back = t => { t = Math.min(1, Math.max(0, t)); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

  /** Unschärfe ohne ctx.filter (läuft auch auf iPhone): klein zeichnen, groß hochskalieren */
  const blurCanvas = document.createElement('canvas');
  function drawBlurCover(ctx, media, mw, mh, W2, H2) {
    const k = 24, bw = Math.max(2, Math.round(W2 / k)), bh = Math.max(2, Math.round(H2 / k));
    blurCanvas.width = bw; blurCanvas.height = bh;
    const b = blurCanvas.getContext('2d');
    const s = Math.max(bw / mw, bh / mh);
    b.drawImage(media, (bw - mw * s) / 2, (bh - mh * s) / 2, mw * s, mh * s);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(blurCanvas, -W2 * .05, -H2 * .05, W2 * 1.1, H2 * 1.1);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(0, 0, W2, H2);
  }

  class Stage {
    constructor(canvas, w, h) {
      this.c = canvas; this.ctx = canvas.getContext('2d');
      this.layers = []; this.sel = null; this.editing = true; this.showSafe = false; this.safe = null;
      this.bg = { type: 'gradient', color: '#4f46e5', color2: '#ec4899', angle: 135, media: null, fit: 'cover', zoom: 1, ox: .5, oy: .5, darken: 0 };
      this.time = 0; this.onChange = () => {}; this.onSelect = () => {};
      this.setSize(w || 1080, h || 1080);
      this._bindPointer();
    }
    setSize(w, h) { this.W = w; this.H = h; this.c.width = w; this.c.height = h; this.draw(); }
    add(props) {
      const base = { id: W.uid(), x: this.W / 2, y: this.H / 2, scale: 1, rot: 0, opacity: 1, start: 0, end: 0, anim: 'none' };
      const l = Object.assign(base, props);
      if (l.type === 'text') l.size = l.size || Math.round(this.W * .08);
      this.layers.push(l); this.select(l); this.changed();
      return l;
    }
    remove(l) { this.layers = this.layers.filter(x => x !== l); if (this.sel === l) this.select(null); this.changed(); }
    move(l, dir) {
      const i = this.layers.indexOf(l), j = i + dir;
      if (j < 0 || j >= this.layers.length) return;
      [this.layers[i], this.layers[j]] = [this.layers[j], this.layers[i]]; this.changed();
    }
    select(l) { this.sel = l; this.onSelect(l); this.draw(); }
    changed() { this.draw(); this.onChange(); }

    // ---------- Text-Layout ----------
    _font(l) { const f = W.FONTS[l.font || 0] || W.FONTS[0]; return `${l.weight || f[2]} ${l.size}px ${f[1]}`; }
    _lines(l, text) {
      const ctx = this.ctx; ctx.font = this._font(l);
      const maxW = (l.maxW || .86) * this.W / (l.scale || 1);
      const out = [];
      for (const para of String(text).split('\n')) {
        let line = '';
        for (const w of para.split(/\s+/)) {
          const t = line ? line + ' ' + w : w;
          if (line && ctx.measureText(t).width > maxW) { out.push(line); line = w; } else line = t;
        }
        out.push(line);
      }
      return out;
    }
    bounds(l) {
      if (l.type === 'text' || l.type === 'emoji') {
        const ctx = this.ctx; ctx.font = l.type === 'emoji' ? `${l.size}px sans-serif` : this._font(l);
        const lines = l.type === 'emoji' ? [l.text] : this._lines(l, l.text);
        const lh = l.size * (l.lh || 1.15);
        let w = 0; for (const s of lines) w = Math.max(w, ctx.measureText(s).width);
        const pad = l.style === 'box' || l.style === 'pill' ? l.size * .45 : l.size * .12;
        return { w: w + pad * 2, h: lines.length * lh + pad * 1.2, lines, lh, pad };
      }
      if (l.type === 'image') return { w: l.w, h: l.w * (l.img.naturalHeight || l.img.videoHeight || l.img.height) / (l.img.naturalWidth || l.img.videoWidth || l.img.width) };
      return { w: 100, h: 100 };
    }

    // ---------- Zeichnen ----------
    drawBg(ctx) {
      const { W: W2, H: H2 } = this, bg = this.bg;
      if (bg.type === 'gradient') {
        const a = (bg.angle || 0) * Math.PI / 180, r = Math.hypot(W2, H2) / 2;
        const g = ctx.createLinearGradient(W2 / 2 - Math.cos(a) * r, H2 / 2 - Math.sin(a) * r, W2 / 2 + Math.cos(a) * r, H2 / 2 + Math.sin(a) * r);
        g.addColorStop(0, bg.color); g.addColorStop(1, bg.color2);
        ctx.fillStyle = g;
      } else ctx.fillStyle = bg.color;
      ctx.fillRect(0, 0, W2, H2);
      const m = bg.media;
      if (bg.type === 'media' && m) {
        const mw = m.videoWidth || m.naturalWidth || m.width, mh = m.videoHeight || m.naturalHeight || m.height;
        if (!mw || !mh) return;
        if (bg.fit === 'blur') drawBlurCover(ctx, m, mw, mh, W2, H2);
        let s = bg.fit === 'cover' ? Math.max(W2 / mw, H2 / mh) : Math.min(W2 / mw, H2 / mh);
        s *= bg.zoom || 1;
        const dw = mw * s, dh = mh * s;
        const dx = dw > W2 ? -(dw - W2) * bg.ox : (W2 - dw) / 2;
        const dy = dh > H2 ? -(dh - H2) * bg.oy : (H2 - dh) / 2;
        ctx.drawImage(m, dx, dy, dw, dh);
        if (bg.darken) { ctx.fillStyle = `rgba(0,0,0,${bg.darken})`; ctx.fillRect(0, 0, W2, H2); }
      }
    }
    visible(l, t) { return !l.end || (t >= (l.start || 0) && t < l.end); }
    drawLayer(ctx, l, t) {
      if (t != null && !this.visible(l, t)) return;
      const lt = t == null ? 99 : t - (l.start || 0);
      let alpha = l.opacity, sc = l.scale, dy = 0, text = l.text;
      if (t != null) switch (l.anim) {
        case 'fade': alpha *= ease(lt / .5); if (l.end) alpha *= ease((l.end - t) / .4); break;
        case 'pop': sc *= back(lt / .45); break;
        case 'slide': dy = (1 - ease(lt / .5)) * this.H * .08; alpha *= ease(lt / .4); break;
        case 'type': if (text) text = text.slice(0, Math.floor(lt * 18)); break;
        case 'pulse': sc *= 1 + .05 * Math.sin(lt * 5); break;
        case 'float': dy = Math.sin(lt * 2) * this.H * .01; break;
      }
      if (alpha <= 0 || sc <= 0) return;
      ctx.save();
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.translate(l.x, l.y + dy); ctx.rotate((l.rot || 0) * Math.PI / 180); ctx.scale(sc, sc);
      if (l.type === 'image') {
        const b = this.bounds(l);
        if (l.shadow) { ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10; }
        ctx.beginPath();
        if (l.shape === 'circle') ctx.ellipse(0, 0, b.w / 2, b.h / 2, 0, 0, Math.PI * 2);
        else roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, (l.radius || 0) * Math.min(b.w, b.h) / 2);
        if (l.border) { ctx.fillStyle = l.borderColor || '#fff'; ctx.save(); ctx.lineWidth = l.border * 2; ctx.strokeStyle = l.borderColor || '#fff'; ctx.stroke(); ctx.restore(); }
        else if (l.shadow) { ctx.fillStyle = '#000'; ctx.fill(); }
        ctx.shadowColor = 'transparent';
        ctx.clip();
        ctx.drawImage(l.img, -b.w / 2, -b.h / 2, b.w, b.h);
      } else if (l.type === 'emoji') {
        ctx.font = `${l.size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(l.text, 0, l.size * .05);
      } else if (l.type === 'text') {
        const full = this.bounds(l);
        const lines = text === l.text ? full.lines : this._lines(l, text);
        const lh = full.lh, h = lines.length * lh;
        ctx.font = this._font(l); ctx.textBaseline = 'middle';
        const align = l.align || 'center';
        ctx.textAlign = align;
        const ax = align === 'left' ? -full.w / 2 + full.pad : align === 'right' ? full.w / 2 - full.pad : 0;
        if (l.style === 'box' || l.style === 'pill') {
          ctx.fillStyle = l.boxColor || '#000';
          lines.forEach((s, i) => {
            const w = ctx.measureText(s).width + full.pad * 2, y = -h / 2 + i * lh - l.size * .08;
            const x = align === 'left' ? ax - full.pad : align === 'right' ? ax - w + full.pad : -w / 2;
            ctx.beginPath(); roundRect(ctx, x, y, w, lh + l.size * .16, l.style === 'pill' ? lh / 2 : l.size * .15); ctx.fill();
          });
        }
        lines.forEach((s, i) => {
          const y = -h / 2 + i * lh + lh / 2;
          if (l.style === 'shadow') { ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = l.size * .25; ctx.shadowOffsetY = l.size * .06; }
          if (l.style === 'neon') { ctx.shadowColor = l.color; ctx.shadowBlur = l.size * .5; }
          if (l.style === 'outline') {
            ctx.lineJoin = 'round'; ctx.lineWidth = l.size * .16; ctx.strokeStyle = l.boxColor || '#000';
            ctx.strokeText(s, ax, y);
          }
          ctx.fillStyle = l.color || '#fff';
          ctx.fillText(s, ax, y);
          if (l.style === 'neon') ctx.fillText(s, ax, y);
          ctx.shadowColor = 'transparent';
        });
      }
      ctx.restore();
    }
    drawSafe(ctx) {
      const { W: W2, H: H2 } = this;
      ctx.save();
      ctx.fillStyle = 'rgba(239,68,68,.22)'; ctx.strokeStyle = 'rgba(239,68,68,.9)'; ctx.lineWidth = 3;
      ctx.font = `600 ${Math.round(W2 * .025)}px system-ui, sans-serif`; ctx.textAlign = 'center';
      if (this.safe === 'vertical') {
        const top = H2 * .12, bot = H2 * .2, right = W2 * .14;
        ctx.fillRect(0, 0, W2, top); ctx.fillRect(0, H2 - bot, W2, bot); ctx.fillRect(W2 - right, top, right, H2 - top - bot);
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        ctx.fillText('Bereich für App-Bedienelemente', W2 / 2, top / 2);
        ctx.fillText('Beschreibung, Name & Buttons', W2 / 2, H2 - bot / 2);
      } else if (this.safe === 'banner') {
        const sw = W2 * 1546 / 2560, sh = H2 * 423 / 1440;
        ctx.strokeRect((W2 - sw) / 2, (H2 - sh) / 2, sw, sh);
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        ctx.fillText('Auf allen Geräten sichtbar', W2 / 2, (H2 - sh) / 2 - 12);
      } else {
        ctx.setLineDash([12, 10]);
        ctx.strokeRect(W2 * .05, H2 * .05, W2 * .9, H2 * .9);
      }
      ctx.restore();
    }
    draw(t) {
      const ctx = this.ctx;
      ctx.save(); ctx.clearRect(0, 0, this.W, this.H);
      this.drawBg(ctx);
      for (const l of this.layers) this.drawLayer(ctx, l, t == null ? null : t);
      if (this.editing) {
        if (this.showSafe) this.drawSafe(ctx);
        const l = this.sel;
        if (l && (t == null || this.visible(l, t))) {
          const b = this.bounds(l);
          ctx.translate(l.x, l.y); ctx.rotate((l.rot || 0) * Math.PI / 180); ctx.scale(l.scale, l.scale);
          ctx.setLineDash([10 / l.scale, 8 / l.scale]); ctx.lineWidth = 3 / l.scale; ctx.strokeStyle = '#4f46e5';
          ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
          ctx.setLineDash([]); ctx.fillStyle = '#fff';
          const r = 10 / l.scale;
          for (const [px, py] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.arc(px * b.w / 2, py * b.h / 2, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
        }
      }
      ctx.restore();
    }
    /** Fertiges Bild ohne Auswahlrahmen */
    renderClean(t) { const e = this.editing; this.editing = false; this.draw(t); this.editing = e; }

    // ---------- Maus & Touch ----------
    _pt(e) { const r = this.c.getBoundingClientRect(); return [(e.clientX - r.left) * this.W / r.width, (e.clientY - r.top) * this.H / r.height]; }
    hit(x, y) {
      for (let i = this.layers.length - 1; i >= 0; i--) {
        const l = this.layers[i];
        if (this.hitFilter && !this.hitFilter(l)) continue;
        const b = this.bounds(l), a = -(l.rot || 0) * Math.PI / 180;
        const dx = x - l.x, dy = y - l.y;
        const lx = (dx * Math.cos(a) - dy * Math.sin(a)) / l.scale, ly = (dx * Math.sin(a) + dy * Math.cos(a)) / l.scale;
        const pad = 20 / l.scale;
        if (Math.abs(lx) <= b.w / 2 + pad && Math.abs(ly) <= b.h / 2 + pad) return l;
      }
      return null;
    }
    _bindPointer() {
      const c = this.c, pts = new Map();
      let drag = null, pinch = null;
      c.style.touchAction = 'none';
      c.addEventListener('pointerdown', e => {
        c.setPointerCapture(e.pointerId);
        const p = this._pt(e); pts.set(e.pointerId, p);
        if (pts.size === 1) {
          const l = this.hit(p[0], p[1]);
          this.select(l);
          drag = l ? { l, dx: p[0] - l.x, dy: p[1] - l.y } : null;
        } else if (pts.size === 2 && this.sel) {
          const [a, b] = [...pts.values()];
          pinch = { l: this.sel, d: Math.hypot(b[0] - a[0], b[1] - a[1]), ang: Math.atan2(b[1] - a[1], b[0] - a[0]), scale: this.sel.scale, rot: this.sel.rot || 0 };
          drag = null;
        }
      });
      c.addEventListener('pointermove', e => {
        if (!pts.has(e.pointerId)) return;
        const p = this._pt(e); pts.set(e.pointerId, p);
        if (pinch && pts.size >= 2) {
          const [a, b] = [...pts.values()];
          const d = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
          pinch.l.scale = Math.max(.05, pinch.scale * d / pinch.d);
          pinch.l.rot = Math.round(pinch.rot + (ang - pinch.ang) * 180 / Math.PI);
          this.changed(); this.onSelect(pinch.l, true);
        } else if (drag) {
          let nx = p[0] - drag.dx, ny = p[1] - drag.dy;
          if (Math.abs(nx - this.W / 2) < this.W * .015) nx = this.W / 2; // an Mitte einrasten
          if (Math.abs(ny - this.H / 2) < this.H * .01) ny = this.H / 2;
          drag.l.x = nx; drag.l.y = ny; this.changed();
        }
      });
      const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) drag = null; };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
      c.addEventListener('wheel', e => {
        if (!this.sel) return;
        e.preventDefault();
        this.sel.scale = Math.max(.05, this.sel.scale * (e.deltaY < 0 ? 1.06 : 1 / 1.06));
        this.changed(); this.onSelect(this.sel, true);
      }, { passive: false });
    }
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  W.Stage = Stage;
  W.roundRect = roundRect;

  /* ---------- Gemeinsames Bedienfeld für Ebenen ----------
     opts.timing: true → Start/Ende/Animation je Ebene (für Video)
     opts.duration(): Gesamtlänge in Sekunden */
  W.layerPanel = function (stage, root, opts) {
    opts = opts || {};
    root.innerHTML = `
      <div class="row" style="gap:.4rem">
        <button class="btn small" data-add="text" data-quick="T" data-qtitle="Text hinzufügen" type="button">＋ Text</button>
        <button class="btn soft small" data-add="image" data-quick="🖼" data-qtitle="Bild hinzufügen" type="button">＋ Bild</button>
        <button class="btn soft small" data-add="sticker" data-quick="😀" data-qtitle="Sticker hinzufügen" type="button">＋ Sticker</button>
        <input type="file" accept="image/*" data-file hidden>
      </div>
      <div data-picker hidden class="card" style="padding:.7rem;margin-top:.6rem;box-shadow:none">
        <div class="row" style="gap:.25rem;margin-bottom:.4rem" data-badges></div>
        <div data-emojis style="display:grid;grid-template-columns:repeat(auto-fill,minmax(38px,1fr));gap:.15rem;font-size:1.5rem;max-height:180px;overflow-y:auto"></div>
        <div data-mine style="margin-top:.5rem"></div>
      </div>
      <div data-list style="margin-top:.7rem"></div>
      <div data-props style="margin-top:.7rem"></div>`;
    const q = s => root.querySelector(s);
    const fileIn = q('[data-file]');
    q('[data-badges]').innerHTML = W.BADGES.map((b, i) => `<button type="button" class="btn small" data-badge="${i}" style="background:${b[1]};color:${b[2]};border:1px solid var(--line)">${W.esc(b[0])}</button>`).join('');
    q('[data-emojis]').innerHTML = W.EMOJIS.map(e => `<button type="button" data-emoji="${e}" style="border:0;background:transparent;cursor:pointer;padding:.15rem">${e}</button>`).join('');
    function drawMine() {
      const mine = W.myStickers();
      q('[data-mine]').innerHTML = mine.length ? `<small class="muted">Meine Sticker</small><div style="display:flex;gap:.3rem;flex-wrap:wrap;margin-top:.3rem">${mine.map((s, i) => `<img src="${s}" data-mine="${i}" style="width:48px;height:48px;object-fit:contain;cursor:pointer;background:var(--panel-2);border-radius:8px">`).join('')}</div>` : '';
    }
    const dur = () => (opts.duration ? opts.duration() : 0);
    const timing = l => opts.timing ? { start: 0, end: dur() } : {};

    root.addEventListener('click', async e => {
      const add = e.target.closest('[data-add]');
      if (add) {
        const k = add.dataset.add;
        if (k === 'text') stage.add(Object.assign({ type: 'text', text: 'Dein Text', font: 0, color: '#ffffff', style: 'shadow', boxColor: '#000000', align: 'center' }, timing()));
        if (k === 'image') fileIn.click();
        if (k === 'sticker') { const p = q('[data-picker]'); p.hidden = !p.hidden; drawMine(); }
        return;
      }
      const em = e.target.closest('[data-emoji]');
      if (em) { stage.add(Object.assign({ type: 'emoji', text: em.dataset.emoji, size: Math.round(stage.W * .15) }, timing())); return; }
      const bd = e.target.closest('[data-badge]');
      if (bd) { const b = W.BADGES[+bd.dataset.badge]; stage.add(Object.assign({ type: 'text', text: b[0], font: 0, color: b[2], style: 'pill', boxColor: b[1], size: Math.round(stage.W * .05) }, timing())); return; }
      const mi = e.target.closest('img[data-mine]');
      if (mi) { const img = await W.loadImage(mi.src); stage.add(Object.assign({ type: 'image', img, w: stage.W * .35 }, timing())); return; }
      const it = e.target.closest('[data-layer]');
      if (it) {
        const l = stage.layers.find(x => x.id === it.dataset.layer);
        const act = e.target.closest('[data-act]');
        if (!act) { stage.select(l); return; }
        const a = act.dataset.act;
        if (a === 'up') stage.move(l, 1);
        if (a === 'down') stage.move(l, -1);
        if (a === 'del') stage.remove(l);
        if (a === 'dup') { const c = Object.assign({}, l, { id: W.uid(), x: l.x + 30, y: l.y + 30 }); stage.layers.push(c); stage.select(c); stage.changed(); }
      }
    });
    fileIn.addEventListener('change', async () => {
      if (!fileIn.files[0]) return;
      try {
        const img = await W.loadImage(fileIn.files[0]);
        stage.add(Object.assign({ type: 'image', img, w: stage.W * .45, radius: 0, border: 0, borderColor: '#ffffff' }, timing()));
      } catch (err) { W.toast(err.message); }
      fileIn.value = '';
    });

    function label(l) {
      if (l.type === 'text') return '🔤 ' + W.esc(l.text.split('\n')[0].slice(0, 24) || 'Text');
      if (l.type === 'emoji') return l.text + ' Sticker';
      return '🖼️ Bild';
    }
    function drawList() {
      const ls = stage.layers.slice().reverse();
      q('[data-list]').innerHTML = ls.length ? `<small class="muted">Ebenen (oben = vorne)</small>` + ls.map(l => `
        <div class="row note-item ${stage.sel === l ? 'active' : ''}" data-layer="${l.id}" style="gap:.3rem;padding:.35rem .5rem">
          <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${label(l)}</span>
          <button class="btn ghost small" data-act="up" type="button" title="Nach vorne">↑</button><button class="btn ghost small" data-act="down" type="button" title="Nach hinten">↓</button>
          <button class="btn ghost small" data-act="dup" type="button" title="Duplizieren">⧉</button><button class="btn danger small" data-act="del" type="button" title="Löschen">✕</button></div>`).join('') : '';
    }
    function field(label, html) { return `<label class="field"><span>${label}</span>${html}</label>`; }
    function drawProps() {
      const l = stage.sel, p = q('[data-props]');
      if (!l) { p.innerHTML = stage.layers.length ? '<small class="muted">Ebene antippen zum Bearbeiten · ziehen = verschieben · zwei Finger / Mausrad = Größe & Drehen</small>' : ''; return; }
      let h = '';
      if (l.type === 'text') {
        h += field('Text', `<textarea data-p="text" rows="2" style="min-height:60px">${W.esc(l.text)}</textarea>`);
        h += `<div class="grid two">${field('Schrift', `<select data-p="font">${W.FONTS.map((f, i) => `<option value="${i}" ${+l.font === i ? 'selected' : ''} style="font-family:${f[1].replace(/"/g, "'")}">${f[0]}</option>`).join('')}</select>`)}
          ${field('Stil', `<select data-p="style">${[['none', 'Normal'], ['shadow', 'Schatten'], ['outline', 'Umrandet'], ['box', 'Hintergrund-Box'], ['pill', 'Abgerundete Box'], ['neon', 'Neon']].map(([v, n]) => `<option value="${v}" ${l.style === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`)}</div>
          <div class="row">${field('Farbe', `<input type="color" data-p="color" value="${l.color}">`)}${field('Box/Rand', `<input type="color" data-p="boxColor" value="${l.boxColor || '#000000'}">`)}
          ${field('Ausrichtung', `<div class="seg" data-align>${[['left', '⟸'], ['center', '≡'], ['right', '⟹']].map(([v, n]) => `<button type="button" data-v="${v}" class="${(l.align || 'center') === v ? 'active' : ''}">${n}</button>`).join('')}</div>`)}</div>`;
      }
      if (l.type === 'image') {
        h += `<div class="grid two">${field('Form', `<select data-p="shape"><option value="rect" ${l.shape !== 'circle' ? 'selected' : ''}>Rechteck</option><option value="circle" ${l.shape === 'circle' ? 'selected' : ''}>Kreis / Oval</option></select>`)}
          ${field('Ecken rund', `<input type="range" data-p="radius" min="0" max="1" step="0.02" value="${l.radius || 0}">`)}</div>
          <div class="row">${field('Rahmen', `<input type="range" data-p="border" min="0" max="40" value="${l.border || 0}">`)}${field('Farbe', `<input type="color" data-p="borderColor" value="${l.borderColor || '#ffffff'}">`)}
          <label class="row"><input type="checkbox" data-p="shadow" ${l.shadow ? 'checked' : ''}> Schatten</label></div>`;
      }
      h += `<div class="grid two">${field(`Größe`, `<input type="range" data-p="scale" min="0.1" max="4" step="0.01" value="${l.scale}">`)}${field('Drehen', `<input type="range" data-p="rot" min="-180" max="180" value="${l.rot || 0}">`)}</div>`;
      h += field('Deckkraft', `<input type="range" data-p="opacity" min="0.05" max="1" step="0.05" value="${l.opacity}">`);
      if (opts.timing) {
        h += `<div class="grid three">${field('Ab Sek.', `<input type="number" data-p="start" min="0" step="0.1" value="${(+l.start || 0).toFixed(1)}">`)}${field('Bis Sek.', `<input type="number" data-p="end" min="0" step="0.1" value="${(+l.end || dur()).toFixed(1)}">`)}
          ${field('Animation', `<select data-p="anim">${W.ANIMS.map(([v, n]) => `<option value="${v}" ${l.anim === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`)}</div>`;
      }
      h += `<div class="row" style="margin-top:.4rem"><button class="btn ghost small" data-center type="button">Mittig ausrichten</button></div>`;
      p.innerHTML = h;
      p.querySelectorAll('[data-p]').forEach(i => i.addEventListener('input', () => {
        const k = i.dataset.p;
        let v = i.type === 'checkbox' ? i.checked : i.value;
        if (['scale', 'rot', 'opacity', 'radius', 'border', 'start', 'end', 'font'].includes(k)) v = +v;
        l[k] = v; stage.changed(); if (k === 'text') drawList();
      }));
      const al = p.querySelector('[data-align]');
      if (al) al.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; l.align = b.dataset.v; al.querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b)); stage.changed(); });
      p.querySelector('[data-center]').addEventListener('click', () => { l.x = stage.W / 2; l.y = stage.H / 2; stage.changed(); });
    }
    const prevSel = stage.onSelect, prevCh = stage.onChange;
    stage.onSelect = (l, live) => {
      if (live) { const s = root.querySelector('[data-p="scale"]'), r = root.querySelector('[data-p="rot"]'); if (s) s.value = l.scale; if (r) r.value = l.rot; }
      else { drawList(); drawProps(); }
      prevSel(l, live);
    };
    stage.onChange = () => { drawList(); prevCh(); };
    drawList(); drawProps();
    return { refresh() { drawList(); drawProps(); } };
  };

  /** Hintergrund-Bedienfeld (Farbe, Verlauf, Foto/Video) */
  W.bgPanel = function (stage, root, opts) {
    opts = opts || {};
    const PRESETS = [['#4f46e5', '#ec4899'], ['#0ea5e9', '#22c55e'], ['#f97316', '#facc15'], ['#111827', '#374151'], ['#fde68a', '#fca5a5'], ['#0f172a', '#7c3aed'], ['#ffffff', '#e5e7eb'], ['#000000', '#000000']];
    root.innerHTML = `
      <div class="seg" data-type>${opts.noMedia ? '' : '<button data-v="media">Foto/Video</button>'}<button data-v="gradient">Verlauf</button><button data-v="color">Farbe</button></div>
      <div data-body style="margin-top:.6rem"></div>`;
    const body = root.querySelector('[data-body]');
    function draw() {
      const bg = stage.bg;
      root.querySelectorAll('[data-type] button').forEach(b => b.classList.toggle('active', b.dataset.v === bg.type));
      let h = '';
      if (bg.type === 'media') {
        h += `<div data-drop></div>
          <div class="grid two" style="margin-top:.5rem">
            <label class="field"><span>Einpassen</span><select data-b="fit"><option value="cover" ${bg.fit === 'cover' ? 'selected' : ''}>Füllen (zuschneiden)</option><option value="blur" ${bg.fit === 'blur' ? 'selected' : ''}>Ganz + unscharfer Rand</option><option value="contain" ${bg.fit === 'contain' ? 'selected' : ''}>Ganz + Farbe</option></select></label>
            <label class="field"><span>Zoom</span><input type="range" data-b="zoom" min="1" max="3" step="0.01" value="${bg.zoom}"></label>
            <label class="field"><span>Ausschnitt ↔</span><input type="range" data-b="ox" min="0" max="1" step="0.01" value="${bg.ox}"></label>
            <label class="field"><span>Ausschnitt ↕</span><input type="range" data-b="oy" min="0" max="1" step="0.01" value="${bg.oy}"></label>
            <label class="field"><span>Abdunkeln</span><input type="range" data-b="darken" min="0" max="0.8" step="0.05" value="${bg.darken}"></label>
            <label class="field"><span>Randfarbe</span><input type="color" data-b="color" value="${bg.color}"></label>
          </div>`;
      } else if (bg.type === 'gradient') {
        h += `<div class="row" style="gap:.3rem;margin-bottom:.5rem">${PRESETS.map((p, i) => `<button type="button" data-preset="${i}" style="width:34px;height:34px;border-radius:9px;border:1px solid var(--line);cursor:pointer;background:linear-gradient(135deg,${p[0]},${p[1]})"></button>`).join('')}</div>
          <div class="row"><label class="field"><span>Farbe 1</span><input type="color" data-b="color" value="${bg.color}"></label><label class="field"><span>Farbe 2</span><input type="color" data-b="color2" value="${bg.color2}"></label>
          <label class="field" style="flex:1"><span>Richtung</span><input type="range" data-b="angle" min="0" max="360" value="${bg.angle}"></label></div>`;
      } else {
        h += `<label class="field"><span>Farbe</span><input type="color" data-b="color" value="${bg.color}"></label>`;
      }
      body.innerHTML = h;
      body.querySelectorAll('[data-b]').forEach(i => i.addEventListener('input', () => {
        const k = i.dataset.b; bg[k] = ['zoom', 'ox', 'oy', 'darken', 'angle'].includes(k) ? +i.value : i.value; stage.changed();
      }));
      body.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => { const p = PRESETS[+b.dataset.preset]; bg.color = p[0]; bg.color2 = p[1]; draw(); stage.changed(); }));
      const dz = body.querySelector('[data-drop]');
      if (dz) W.dropzone(dz, opts.video ? 'image/*,video/*' : 'image/*', async files => {
        const f = files[0];
        try {
          if (f.type.startsWith('video/')) { const v = await W.loadVideo(f); v.loop = true; v.play().catch(() => {}); bg.media = v; if (opts.onVideo) opts.onVideo(v); }
          else bg.media = await W.loadImage(f);
          stage.changed();
        } catch (e) { W.toast(e.message); }
      }, bg.media ? '✔ Geladen – tippen zum Ersetzen' : (opts.video ? 'Foto oder Video wählen' : 'Foto wählen'));
    }
    root.querySelector('[data-type]').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; stage.bg.type = b.dataset.v; draw(); stage.changed(); });
    draw();
    return { refresh: draw };
  };
})();
