/* =====================================================================
   PINK ROMANTIC SURPRISE — script.js
   ---------------------------------------------------------------------
   โครงสร้างโมดูล
   0.  Config + Helpers
   1.  Toast
   2.  FX            — Heart Burst / Sparkle Burst
   3.  Confetti      — Canvas confetti (สี่เหลี่ยม วงกลม หัวใจ)
   4.  Ambient       — หัวใจลอย กลีบดอกไม้ ดาว ข้อความลอย
   5.  Music         — Audio ตัวเดียว เล่นต่อเนื่องทุกหน้า
   6.  Overlay       — หน้าจอระหว่างเปลี่ยนหน้า
   7.  Progress      — จุดแสดงความคืบหน้า
   8.  Router        — ระบบเปลี่ยนหน้า (ล็อกปุ่มระหว่าง Transition)
   9.  Letter        — PAGE 2 เปิดซองจดหมาย
   10. Memory        — PAGE 3 รูปภาพ + Lightbox
   11. Cards         — PAGE 4 การ์ดพลิก 3D
   12. Cake          — PAGE 5 เป่าเทียน 10 ครั้ง
   13. Final         — PAGE 6 + Replay
   14. Init
   ===================================================================== */

(function () {
  "use strict";

  /* =================================================================
     0. CONFIG + HELPERS
     ================================================================= */
  const CFG = window.SURPRISE_CONFIG || {};
  if (!window.SURPRISE_CONFIG) {
    console.warn("[Pink Surprise] ไม่พบ config.js — ใช้ข้อความเริ่มต้นใน index.html แทน");
  }

  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const rand  = (min, max) => Math.random() * (max - min) + min;
  const randInt = (min, max) => Math.floor(rand(min, max + 1));
  const pick  = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const get   = (path, fallback) => {
    const v = path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), CFG);
    return v === undefined || v === null ? fallback : v;
  };

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let REDUCED = motionQuery.matches;

  const PALETTE = ["#ff7eb0", "#ff9cc2", "#ffc2d8", "#f0548f", "#e05a9c", "#c3a6f5", "#ffd1e3", "#ffffff"];
  const HEART_COLORS = ["#ff7eb0", "#ff9cc2", "#f0548f", "#ffb3cf", "#e07ad6", "#ffffff"];

  const HEART_SVG   = '<svg viewBox="0 0 32 30" aria-hidden="true"><use href="#i-heart"/></svg>';
  const SPARKLE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-sparkle"/></svg>';
  const FLOWER_HTML = '<span class="flower" aria-hidden="true"><i style="--n:0"></i><i style="--n:1"></i><i style="--n:2"></i><i style="--n:3"></i><i style="--n:4"></i><b></b></span>';

  /** จุดกึ่งกลางของ Element บนหน้าจอ */
  function centerOf(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, rect: r };
  }

  /** ลบ Element เมื่อ Animation จบ (+ กันพลาดด้วย timeout) */
  function autoRemove(el, fallbackMs = 4000) {
    const done = () => el.remove();
    el.addEventListener("animationend", (e) => { if (e.target === el) done(); }, { once: false });
    setTimeout(done, fallbackMs);
  }

  /** กลุ่ม Timer ที่ล้างทิ้งได้ทั้งหมด (ใช้ตอน Replay / Reset) */
  function createTimerGroup() {
    const ids = new Set();
    return {
      set(fn, ms) {
        const id = setTimeout(() => { ids.delete(id); fn(); }, ms);
        ids.add(id);
        return id;
      },
      clear() { ids.forEach(clearTimeout); ids.clear(); }
    };
  }

  /** เล่น CSS Animation ซ้ำได้ (ลบ class → reflow → ใส่ class) */
  function restartClass(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  /** ใส่ข้อความจาก config ลงใน Element ที่มี data-text="path" */
  function applyTexts() {
    $$("[data-text]").forEach((el) => {
      const value = get(el.dataset.text);
      if (typeof value === "string") el.textContent = value;
    });
  }

  function announce(msg) {
    const sr = $("#srStatus");
    if (sr) sr.textContent = msg;
  }


  /* =================================================================
     1. TOAST — ข้อความแจ้งเตือนเล็ก ๆ
     ================================================================= */
  const Toast = (() => {
    const el = $("#toast");
    let timer = null;
    return {
      show(msg, ms = 3600) {
        el.textContent = msg;
        el.classList.add("is-visible");
        clearTimeout(timer);
        timer = setTimeout(() => el.classList.remove("is-visible"), ms);
      }
    };
  })();


  /* =================================================================
     2. FX — Heart Burst / Sparkle Burst (DOM + CSS Animation)
     ================================================================= */
  const FX = (() => {
    const layer = $("#fxLayer");

    /** หัวใจระเบิดออกจากจุด (x, y) */
    function heartBurst(x, y, opts = {}) {
      let { count = 18, spread = 170, up = 0, size = [14, 32], duration = [900, 1500], colors = HEART_COLORS } = opts;
      if (REDUCED) count = Math.min(count, 6);
      const frag = document.createDocumentFragment();
      for (let i = 0; i < count; i++) {
        const el = document.createElement("span");
        el.className = "burst-heart";
        el.innerHTML = HEART_SVG;
        const angle = (Math.PI * 2 * i) / count + rand(-0.3, 0.3);
        const dist = rand(spread * 0.45, spread);
        const tx = Math.cos(angle) * dist;
        const ty = Math.sin(angle) * dist - up - rand(0, 40);
        el.style.cssText =
          `--x:${x}px;--y:${y}px;--tx:${tx.toFixed(1)}px;--ty:${ty.toFixed(1)}px;` +
          `--s:${rand(size[0], size[1]).toFixed(1)}px;--r:${rand(-70, 70).toFixed(0)}deg;` +
          `--c:${pick(colors)};--dur:${rand(duration[0], duration[1]).toFixed(0)}ms`;
        autoRemove(el, duration[1] + 600);
        frag.appendChild(el);
      }
      layer.appendChild(frag);
    }

    /** ประกายดาวกระจายรอบจุด */
    function sparkleBurst(x, y, opts = {}) {
      let { count = 12, spread = 110, size = [10, 22], colors = ["#ffffff", "#fff4c2", "#ffd1e3"] } = opts;
      if (REDUCED) count = Math.min(count, 4);
      const frag = document.createDocumentFragment();
      for (let i = 0; i < count; i++) {
        const el = document.createElement("span");
        el.className = "burst-sparkle";
        el.innerHTML = SPARKLE_SVG;
        const angle = rand(0, Math.PI * 2);
        const dist = rand(spread * 0.2, spread);
        el.style.cssText =
          `--x:${(x + Math.cos(angle) * dist).toFixed(1)}px;--y:${(y + Math.sin(angle) * dist).toFixed(1)}px;` +
          `--s:${rand(size[0], size[1]).toFixed(1)}px;--c:${pick(colors)};` +
          `--delay:${rand(0, 350).toFixed(0)}ms;--dur:${rand(700, 1100).toFixed(0)}ms`;
        autoRemove(el, 2200);
        frag.appendChild(el);
      }
      layer.appendChild(frag);
    }

    /** ประกายดาวรอบขอบสี่เหลี่ยม (เช่น รอบซอง รอบเค้ก) */
    function sparkleAroundRect(rect, count = 16, pad = 18) {
      if (REDUCED) count = Math.min(count, 5);
      const frag = document.createDocumentFragment();
      for (let i = 0; i < count; i++) {
        const side = i % 4;
        let x, y;
        if (side === 0)      { x = rand(rect.left, rect.right); y = rect.top - rand(0, pad); }
        else if (side === 1) { x = rect.right + rand(0, pad);   y = rand(rect.top, rect.bottom); }
        else if (side === 2) { x = rand(rect.left, rect.right); y = rect.bottom + rand(0, pad); }
        else                 { x = rect.left - rand(0, pad);    y = rand(rect.top, rect.bottom); }
        const el = document.createElement("span");
        el.className = "burst-sparkle";
        el.innerHTML = SPARKLE_SVG;
        el.style.cssText =
          `--x:${x.toFixed(1)}px;--y:${y.toFixed(1)}px;--s:${rand(12, 24).toFixed(1)}px;` +
          `--c:${pick(["#ffffff", "#fff4c2", "#ffd1e3"])};--delay:${(i * 45 + rand(0, 150)).toFixed(0)}ms;--dur:${rand(800, 1200).toFixed(0)}ms`;
        autoRemove(el, 2600);
        frag.appendChild(el);
      }
      layer.appendChild(frag);
    }

    function clear() { layer.innerHTML = ""; }

    return { heartBurst, sparkleBurst, sparkleAroundRect, clear };
  })();


  /* =================================================================
     3. CONFETTI — วาดบน Canvas เพื่อประสิทธิภาพ
     ================================================================= */
  const Confetti = (() => {
    const canvas = $("#confettiCanvas");
    const ctx = canvas.getContext("2d");
    const COLORS = ["#ff7eb0", "#f0548f", "#ffc2d8", "#c3a6f5", "#ffe08a", "#ffffff", "#9fe0d0", "#e07ad6"];
    let W = 0, H = 0, DPR = 1;
    let parts = [];
    let raf = null;

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }

    function makePart(x, y, vx, vy) {
      return {
        x, y, vx, vy,
        size: rand(6, 12),
        color: pick(COLORS),
        shape: pick(["rect", "rect", "circle", "heart"]),
        rot: rand(0, Math.PI * 2),
        vr: rand(-0.2, 0.2),
        tilt: rand(0, Math.PI * 2),
        vt: rand(0.05, 0.15),
        life: 1,
        decay: rand(0.0035, 0.007)
      };
    }

    /** ระเบิด Confetti จากจุดเดียว */
    function burst({ x = W / 2, y = H / 2, count = 150, power = [7, 15], angle = -Math.PI / 2, spread = Math.PI * 1.6 } = {}) {
      if (REDUCED) count = Math.min(count, 30);
      for (let i = 0; i < count; i++) {
        const a = angle + rand(-spread / 2, spread / 2);
        const p = rand(power[0], power[1]);
        parts.push(makePart(x, y, Math.cos(a) * p, Math.sin(a) * p));
      }
      start();
    }

    /** Confetti ตกลงมาจากด้านบนทั่วหน้าจอ */
    function rain(count = 90) {
      if (REDUCED) count = Math.min(count, 20);
      for (let i = 0; i < count; i++) {
        const part = makePart(rand(0, W), rand(-H * 0.6, -10), rand(-1.5, 1.5), rand(1, 4));
        part.decay = rand(0.002, 0.004);
        parts.push(part);
      }
      start();
    }

    function drawHeart(s) {
      ctx.beginPath();
      ctx.moveTo(0, s * 0.3);
      ctx.bezierCurveTo(-s * 0.05, s * 0.15, -s * 0.55, -s * 0.05, -s * 0.5, -s * 0.3);
      ctx.bezierCurveTo(-s * 0.45, -s * 0.6, -s * 0.05, -s * 0.6, 0, -s * 0.3);
      ctx.bezierCurveTo(s * 0.05, -s * 0.6, s * 0.45, -s * 0.6, s * 0.5, -s * 0.3);
      ctx.bezierCurveTo(s * 0.55, -s * 0.05, s * 0.05, s * 0.15, 0, s * 0.3);
      ctx.fill();
    }

    function tick() {
      ctx.clearRect(0, 0, W, H);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.vy += 0.16;              // แรงโน้มถ่วง
        p.vx *= 0.985;             // แรงต้านอากาศ
        p.vy *= 0.985;
        p.x += p.vx + Math.sin(p.tilt) * 0.6;
        p.y += p.vy;
        p.rot += p.vr;
        p.tilt += p.vt;
        p.life -= p.decay;

        if (p.life <= 0 || p.y > H + 40) { parts.splice(i, 1); continue; }

        ctx.save();
        ctx.globalAlpha = clamp(p.life * 1.4, 0, 1);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === "rect") {
          ctx.scale(1, Math.cos(p.tilt));
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        } else if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          drawHeart(p.size * 1.2);
        }
        ctx.restore();
      }
      raf = parts.length ? requestAnimationFrame(tick) : null;
      if (!raf) ctx.clearRect(0, 0, W, H);
    }

    function start() { if (!raf) raf = requestAnimationFrame(tick); }
    function clear() { parts = []; }

    resize();
    window.addEventListener("resize", resize);
    return { burst, rain, clear };
  })();


  /* =================================================================
     4. AMBIENT — หัวใจลอย / กลีบดอกไม้ร่วง / ดาว / ข้อความลอย
        แต่ละหน้ามีความหนาแน่นของเอฟเฟกต์ต่างกัน
     ================================================================= */
  const Ambient = (() => {
    const root = $("#ambient");
    const MAX = { hearts: 16, petals: 14, words: 5 };
    const count = { hearts: 0, petals: 0, words: 0 };
    const timers = {};
    let seeded = false;

    // ms ต่อการสร้าง 1 ชิ้น (0 = ปิด)
    const MODES = {
      welcome: { hearts: 700,  petals: 1500, words: 0 },
      letter:  { hearts: 1700, petals: 1100, words: 0 },
      memory:  { hearts: 1300, petals: 1600, words: 0 },
      reasons: { hearts: 950,  petals: 2400, words: 0 },
      cake:    { hearts: 1600, petals: 0,    words: 0 },
      final:   { hearts: 550,  petals: 1000, words: 2400 }
    };
    const WORDS = ["love", "always", "forever", "special", "you & me", "💗", "✨"];

    function spawnHeart(seedProgress) {
      if (count.hearts >= MAX.hearts) return;
      const el = document.createElement("span");
      el.className = "fx-heart";
      el.innerHTML = HEART_SVG;
      const dur = rand(8, 14);
      el.style.cssText =
        `--x:${rand(0, 97).toFixed(1)}vw;--s:${rand(12, 30).toFixed(0)}px;--dur:${dur.toFixed(1)}s;` +
        `--o:${rand(0.35, 0.85).toFixed(2)};--c:${pick(HEART_COLORS)};--sway:${rand(2, 4).toFixed(1)}s;` +
        (seedProgress ? `--delay:-${(dur * seedProgress).toFixed(1)}s;` : "");
      count.hearts++;
      el.addEventListener("animationend", (e) => {
        if (e.target !== el) return;
        el.remove();
        count.hearts--;
      });
      root.appendChild(el);
    }

    function spawnPetal(seedProgress) {
      if (count.petals >= MAX.petals) return;
      const el = document.createElement("span");
      el.className = "fx-petal";
      el.innerHTML = "<i></i>";
      const dur = rand(9, 15);
      const tones = [["#ffe6ef", "#ff9ec3"], ["#fff0f6", "#ffb5d0"], ["#f6ecff", "#d7bdfb"], ["#ffffff", "#ffc4da"]];
      const [c1, c2] = pick(tones);
      el.style.cssText =
        `--x:${rand(-5, 95).toFixed(1)}vw;--s:${rand(12, 22).toFixed(0)}px;--dur:${dur.toFixed(1)}s;` +
        `--drift:${rand(-20, 30).toFixed(0)}vw;--spin:${rand(3, 7).toFixed(1)}s;--c1:${c1};--c2:${c2};` +
        (seedProgress ? `--delay:-${(dur * seedProgress).toFixed(1)}s;` : "");
      count.petals++;
      el.addEventListener("animationend", (e) => {
        if (e.target !== el) return;
        el.remove();
        count.petals--;
      });
      root.appendChild(el);
    }

    function spawnWord() {
      if (count.words >= MAX.words) return;
      const el = document.createElement("span");
      el.className = "fx-word";
      el.textContent = pick(WORDS);
      el.style.cssText =
        `--x:${rand(4, 80).toFixed(1)}vw;--fz:${rand(1.4, 2.4).toFixed(2)}rem;--dur:${rand(10, 15).toFixed(1)}s;--o:${rand(0.5, 0.9).toFixed(2)}`;
      count.words++;
      el.addEventListener("animationend", () => { el.remove(); count.words--; });
      root.appendChild(el);
    }

    /** ดาวระยิบระยับแบบคงที่ทั่วหน้าจอ */
    function buildStars(n) {
      const frag = document.createDocumentFragment();
      for (let i = 0; i < n; i++) {
        const el = document.createElement("span");
        el.className = "fx-star";
        el.innerHTML = SPARKLE_SVG;
        el.style.cssText =
          `--x:${rand(0, 98).toFixed(1)}%;--y:${rand(0, 96).toFixed(1)}%;--s:${rand(7, 16).toFixed(0)}px;` +
          `--dur:${rand(2.2, 4.5).toFixed(1)}s;--delay:-${rand(0, 4).toFixed(1)}s`;
        frag.appendChild(el);
      }
      root.appendChild(frag);
    }

    function schedule(type, interval, spawnFn) {
      clearInterval(timers[type]);
      if (!interval) return;
      timers[type] = setInterval(() => { if (!document.hidden) spawnFn(); }, interval);
    }

    function setMode(name) {
      const mode = MODES[name] || MODES.welcome;
      if (REDUCED) { Object.keys(timers).forEach((k) => clearInterval(timers[k])); return; }
      schedule("hearts", mode.hearts, () => spawnHeart());
      schedule("petals", mode.petals, () => spawnPetal());
      schedule("words",  mode.words,  spawnWord);

      // ครั้งแรก: วางหัวใจ/กลีบดอกไว้กลางทางเลย หน้าจอจะได้ไม่โล่ง
      if (!seeded) {
        seeded = true;
        for (let i = 0; i < 7; i++) spawnHeart(rand(0.1, 0.8));
        for (let i = 0; i < 5; i++) spawnPetal(rand(0.1, 0.8));
      }
    }

    function init() {
      buildStars(window.innerWidth < 600 ? 22 : 36);
    }

    return { init, setMode };
  })();


  /* =================================================================
     5. MUSIC — ใช้ <audio> ตัวเดียวตลอด (ไม่สร้างใหม่ตอนเปลี่ยนหน้า)
     ================================================================= */
  const Music = (() => {
    const audio = $("#bgMusic");
    const btn = $("#musicToggle");
    const src = get("music.src", "assets/music/song.mp3");
    const targetVolume = clamp(Number(get("music.volume", 0.6)) || 0.6, 0, 1);
    const startAt = Math.max(0, Number(get("music.startAt", 0)) || 0);

    let wanted = true;     // ผู้ใช้ต้องการให้เล่นเพลงไหม
    let failed = false;    // หาไฟล์ไม่เจอ / เล่นไม่ได้
    let fadeRaf = null;
    let startedOnce = false;

    audio.src = src;
    audio.loop = true;
    audio.volume = 0;

    audio.addEventListener("error", () => { failed = true; render(); });
    audio.addEventListener("play", render);
    audio.addEventListener("pause", render);

    function fadeTo(target, ms, done) {
      cancelAnimationFrame(fadeRaf);
      const from = audio.volume;
      const t0 = performance.now();
      const step = (now) => {
        const k = clamp((now - t0) / ms, 0, 1);
        audio.volume = clamp(from + (target - from) * k, 0, 1);
        if (k < 1) fadeRaf = requestAnimationFrame(step);
        else if (done) done();
      };
      fadeRaf = requestAnimationFrame(step);
    }

    function notifyMissing() {
      Toast.show(`ยังไม่พบไฟล์เพลง 🎵 ใส่ไฟล์ไว้ที่ ${src}`);
    }

    async function play() {
      if (failed) { notifyMissing(); render(); return false; }
      try {
        if (!startedOnce && startAt) { try { audio.currentTime = startAt; } catch (_) {} }
        startedOnce = true;
        await audio.play();
        fadeTo(targetVolume, 1400);
        return true;
      } catch (err) {
        if (err && err.name === "NotSupportedError") { failed = true; notifyMissing(); }
        render();
        return false;
      }
    }

    function pause() {
      fadeTo(0, 450, () => audio.pause());
    }

    function toggle() {
      if (!audio.paused && wanted) { wanted = false; pause(); }
      else { wanted = true; play(); }
      render();
    }

    /** เรียกจากปุ่ม Start (User Gesture — ผ่านข้อจำกัด Autoplay) */
    function startJourney() { if (wanted) play(); }

    /** Replay: ค่อย ๆ หยุดเพลงแล้วกลับไปต้นเพลง */
    function resetForReplay() {
      startedOnce = false;
      fadeTo(0, 900, () => {
        audio.pause();
        try { audio.currentTime = startAt; } catch (_) {}
      });
    }

    function render() {
      const playing = !audio.paused && wanted;
      btn.classList.toggle("is-playing", playing);
      btn.classList.toggle("is-missing", failed);
      btn.setAttribute("aria-pressed", String(playing));
      btn.setAttribute("aria-label", playing ? "ปิดเพลง" : "เปิดเพลง");
    }

    btn.addEventListener("click", toggle);
    render();

    return { startJourney, resetForReplay };
  })();


  /* =================================================================
     6. OVERLAY — หน้าจอระหว่างเปลี่ยนหน้า (หัวใจลอย + ข้อความ)
     ================================================================= */
  const Overlay = (() => {
    const el = $("#transition");
    const msg = $("#transitionMsg");
    const hearts = $("#transitionHearts");
    let spawnTimer = null;
    let clearTimer = null;

    function spawn() {
      const h = document.createElement("span");
      h.className = "t-heart";
      h.innerHTML = HEART_SVG;
      h.style.cssText =
        `--x:${rand(2, 95).toFixed(1)}%;--s:${rand(14, 38).toFixed(0)}px;--dur:${rand(1.8, 3).toFixed(2)}s;` +
        `--c:${pick(HEART_COLORS.slice(0, 5))};--r:${rand(-40, 40).toFixed(0)}deg`;
      autoRemove(h, 3500);
      hearts.appendChild(h);
    }

    function show(toId) {
      clearTimeout(clearTimer);
      msg.textContent = get(`transition.messages.${toId}`, "กำลังพาไปหน้าถัดไป…");
      el.classList.add("is-active");
      restartClass(el, "is-active");
      if (!REDUCED) {
        for (let i = 0; i < 6; i++) spawn();
        clearInterval(spawnTimer);
        spawnTimer = setInterval(spawn, 140);
      }
    }

    function hide() {
      clearInterval(spawnTimer);
      el.classList.remove("is-active");
      clearTimer = setTimeout(() => { hearts.innerHTML = ""; }, 800);
    }

    return { show, hide };
  })();


  /* =================================================================
     7. PROGRESS DOTS
     ================================================================= */
  const Progress = (() => {
    const dots = $$(".progress__dot");
    const root = $("#progress");
    function set(index) {
      dots.forEach((d, i) => {
        d.classList.toggle("is-active", i === index);
        d.classList.toggle("is-done", i < index);
      });
      root.setAttribute("aria-label", `หน้า ${index + 1} จาก ${dots.length}`);
    }
    return { set };
  })();


  /* =================================================================
     8. ROUTER — เปลี่ยนหน้าแบบ SPA
        Fade Out → Overlay (รอ 3 วินาที) → Fade In
        ระหว่าง Transition จะล็อกไม่ให้กดซ้ำ
     ================================================================= */
  const PAGE_IDS = ["welcome", "letter", "memory", "reasons", "cake", "final"];
  const pages = PAGE_IDS.map((id) => document.getElementById(`page-${id}`));
  const Hooks = { enter: {}, leave: {} };

  const Router = {
    index: 0,
    busy: false,

    go(target, opts = {}) {
      const to = typeof target === "number" ? target : PAGE_IDS.indexOf(target);
      if (this.busy || to < 0 || to === this.index) return false;

      this.busy = true;
      document.body.classList.add("is-transitioning");

      const fromIndex = this.index;
      const fromEl = pages[fromIndex];
      const toEl = pages[to];
      const duration = Math.max(600, Number(get("transition.duration", 3000)) || 3000);

      // 1) หน้าปัจจุบันค่อย ๆ จางหาย + Overlay ขึ้นมา
      fromEl.classList.add("is-leaving");
      Overlay.show(PAGE_IDS[to]);

      // 2) ครบเวลา → สลับหน้า (ใต้ Overlay จึงไม่กระพริบ/ไม่เห็นหน้าว่าง)
      setTimeout(() => {
        fromEl.hidden = true;
        fromEl.classList.remove("is-active", "is-leaving");
        if (Hooks.leave[PAGE_IDS[fromIndex]]) Hooks.leave[PAGE_IDS[fromIndex]]();
        if (typeof opts.beforeEnter === "function") opts.beforeEnter();

        toEl.hidden = false;
        toEl.scrollTop = 0;
        toEl.classList.add("is-active", "is-entering");

        this.index = to;
        document.body.dataset.page = PAGE_IDS[to];
        Progress.set(to);
        Ambient.setMode(PAGE_IDS[to]);

        // 3) Overlay จางออก + หน้าใหม่ Fade In
        Overlay.hide();
        if (Hooks.enter[PAGE_IDS[to]]) Hooks.enter[PAGE_IDS[to]]();

        const heading = toEl.querySelector("h1, h2");
        if (heading) heading.focus({ preventScroll: true });
        announce(`หน้า ${to + 1}: ${heading ? heading.textContent : ""}`);

        setTimeout(() => {
          toEl.classList.remove("is-entering");
          this.busy = false;
          document.body.classList.remove("is-transitioning");
        }, 900);
      }, duration);

      return true;
    }
  };

  /** ปุ่ม Next ทั้งหมดใช้ data-go="ชื่อหน้า" */
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-go]");
    if (!btn || Router.busy) return;
    const c = centerOf(btn);
    FX.heartBurst(c.x, c.y, { count: 14, spread: 130, up: 30 });
    FX.sparkleBurst(c.x, c.y, { count: 8, spread: 90 });
    Router.go(btn.dataset.go);
  });


  /* =================================================================
     9. LETTER — PAGE 2
        ฝาซองเปิด → กระดาษลอยขึ้น → หัวใจลอยออก → ข้อความปรากฏทีละบรรทัด
     ================================================================= */
  const Letter = (() => {
    const stage = $("#envelopeStage");
    const envelope = $("#envelope");
    const openBtn = $("#openLetterBtn");
    const nextBtn = $("#letterNextBtn");
    const greetingEl = $("#letterGreeting");
    const bodyEl = $("#letterBody");
    const signEl = $("#letterSign");
    const timers = createTimerGroup();
    let state = "closed";

    const lines = get("letter.lines", []);

    function render() {
      greetingEl.textContent = get("letter.greeting", "ถึงคนพิเศษของเค้า");
      bodyEl.innerHTML = "";
      lines.forEach((line, i) => {
        const p = document.createElement("p");
        p.className = "letter-line";
        p.style.setProperty("--i", i + 1);
        p.textContent = line;
        bodyEl.appendChild(p);
      });
      signEl.textContent = get("letter.signature", "");
      signEl.style.setProperty("--i", lines.length + 1);
    }

    function open() {
      if (state !== "closed" || Router.busy) return;
      state = "opening";

      envelope.classList.add("is-open");
      envelope.setAttribute("aria-expanded", "true");
      envelope.setAttribute("aria-label", "ซองจดหมายเปิดแล้ว");
      openBtn.hidden = true;

      // แสงประกายรอบซอง
      FX.sparkleAroundRect(envelope.getBoundingClientRect(), 18);

      // หัวใจลอยออกมาจากซอง
      timers.set(() => {
        const c = centerOf(envelope);
        FX.heartBurst(c.x, c.y - 20, { count: 16, spread: 150, up: 110, size: [12, 26] });
      }, 650);

      // กระดาษฉบับเต็มกางออก + ข้อความเริ่มปรากฏ
      timers.set(() => {
        stage.classList.add("is-reading");
        state = "reading";
        const c = centerOf(stage);
        FX.sparkleBurst(c.x, c.y - 40, { count: 14, spread: 180 });
      }, 1750);

      // ปุ่ม Next ปรากฏหลังข้อความครบ
      const lineCount = lines.length + 2;
      const total = REDUCED ? 2000 : 1750 + 750 + lineCount * 550 + 600;
      timers.set(() => {
        nextBtn.hidden = false;
        state = "done";
      }, total);
    }

    function reset() {
      timers.clear();
      state = "closed";
      envelope.classList.remove("is-open");
      envelope.setAttribute("aria-expanded", "false");
      envelope.setAttribute("aria-label", "เปิดซองจดหมาย");
      stage.classList.remove("is-reading");
      openBtn.hidden = false;
      nextBtn.hidden = true;
    }

    envelope.addEventListener("click", open);
    envelope.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    });
    openBtn.addEventListener("click", open);

    render();
    return { reset };
  })();


  /* =================================================================
     10. MEMORY — PAGE 3 (รูปเดียว + Lightbox)
     ================================================================= */
  const Memory = (() => {
    const polaroid = $("#polaroid");
    const img = $("#memoryImg");
    const lightbox = $("#lightbox");
    const lbImg = $("#lightboxImg");
    const closeBtn = $("#lightboxClose");
    let lastFocus = null;
    let hideTimer = null;

    const src = get("memory.image", "assets/images/memory.jpg");
    const alt = get("memory.alt", "ความทรงจำของเราสองคน");
    img.src = src;
    img.alt = alt;
    lbImg.src = src;
    lbImg.alt = alt;

    img.addEventListener("error", () => polaroid.classList.add("is-missing"));
    img.addEventListener("load", () => polaroid.classList.remove("is-missing"));

    function open() {
      if (Router.busy) return;
      const c = centerOf(polaroid);
      FX.heartBurst(c.x, c.y, { count: 22, spread: 200, up: 90 });
      FX.sparkleBurst(c.x, c.y, { count: 10, spread: 160 });

      if (polaroid.classList.contains("is-missing")) {
        Toast.show(`ยังไม่พบรูปภาพ 🖼 ใส่ไฟล์ไว้ที่ ${src}`);
        return;
      }
      clearTimeout(hideTimer);
      lastFocus = document.activeElement;
      lightbox.hidden = false;
      requestAnimationFrame(() => lightbox.classList.add("is-open"));
      closeBtn.focus();
    }

    function close(immediate = false) {
      if (lightbox.hidden) return;
      lightbox.classList.remove("is-open");
      clearTimeout(hideTimer);
      if (immediate) lightbox.hidden = true;
      else hideTimer = setTimeout(() => { lightbox.hidden = true; }, 360);
      if (lastFocus && !immediate) lastFocus.focus();
    }

    polaroid.addEventListener("click", open);
    polaroid.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    });
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox || e.target === closeBtn) close();
    });
    document.addEventListener("keydown", (e) => {
      if (lightbox.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "Tab") { e.preventDefault(); closeBtn.focus(); } // เก็บ focus ไว้ใน dialog
    });

    return { reset: () => close(true) };
  })();


  /* =================================================================
     11. CARDS — PAGE 4 (การ์ดพลิก 3D 6 ใบ)
     ================================================================= */
  const Cards = (() => {
    const grid = $("#cardsGrid");
    const counter = $("#cardsCounter");
    const data = get("reasons.cards", []);
    const opened = new Set();
    let celebrated = false;

    function iconHTML(type) {
      if (type === "flower") return FLOWER_HTML;
      return '<svg viewBox="-1 -1 34 32" aria-hidden="true"><use href="#i-heart" fill="url(#g-heart)"/><use href="#i-heart" fill="url(#g-heart-shine)"/></svg>';
    }

    function render() {
      grid.innerHTML = "";
      data.forEach((card, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "flip-card";
        btn.style.setProperty("--i", i);
        btn.setAttribute("aria-pressed", "false");
        btn.setAttribute("aria-label", `การ์ดใบที่ ${i + 1}: ${card.title}`);
        btn.innerHTML = `
          <span class="flip-card__lift">
            <span class="flip-card__inner">
              <span class="flip-card__face flip-card__front" style="--i:${i}">
                <span class="flip-card__num">0${i + 1}</span>
                <span class="flip-card__icon">${iconHTML(card.icon)}</span>
                <span class="flip-card__label"></span>
                <span class="flip-card__hint">แตะเพื่อเปิด</span>
              </span>
              <span class="flip-card__face flip-card__back">
                ${HEART_SVG}
                <span class="flip-card__title"></span>
                <span class="flip-card__text"></span>
              </span>
            </span>
          </span>`;
        // ใช้ textContent เพื่อความปลอดภัยของข้อความ
        btn.querySelector(".flip-card__label").textContent = card.title;
        btn.querySelector(".flip-card__title").textContent = card.title;
        btn.querySelector(".flip-card__text").textContent = card.text;
        grid.appendChild(btn);
      });
      updateCounter();
    }

    function updateCounter() {
      counter.textContent = opened.size >= data.length
        ? `เปิดครบทุกใบแล้ว 💗`
        : `เปิดแล้ว ${opened.size} / ${data.length}`;
      counter.classList.toggle("is-complete", opened.size >= data.length);
    }

    grid.addEventListener("click", (e) => {
      const card = e.target.closest(".flip-card");
      if (!card || Router.busy) return;
      const flipped = card.classList.toggle("is-flipped");
      card.setAttribute("aria-pressed", String(flipped));

      if (flipped) {
        const c = centerOf(card);
        FX.sparkleBurst(c.x, c.y, { count: 10, spread: 100 });
        FX.heartBurst(c.x, c.y, { count: 8, spread: 90, up: 40, size: [10, 20] });
        opened.add(card.style.getPropertyValue("--i"));
        updateCounter();

        if (opened.size >= data.length && !celebrated) {
          celebrated = true;
          const g = centerOf(grid);
          setTimeout(() => {
            Confetti.burst({ x: g.x, y: g.y, count: 90, power: [5, 11] });
            FX.heartBurst(g.x, g.y, { count: 20, spread: 260, up: 60 });
          }, 500);
        }
      }
    });

    function reset() {
      opened.clear();
      celebrated = false;
      $$(".flip-card", grid).forEach((c) => {
        c.classList.remove("is-flipped");
        c.setAttribute("aria-pressed", "false");
      });
      updateCounter();
    }

    render();
    return { reset };
  })();


  /* =================================================================
     12. CAKE — PAGE 5 (กดเป่าเทียน 10 ครั้ง ไม่ใช้ไมโครโฟน)
     ================================================================= */
  const Cake = (() => {
    const stage = $("#cakeStage");
    const cake = $("#cake");
    const btn = $("#blowBtn");
    const fill = $("#windFill");
    const pctEl = $("#windPct");
    const track = $("#windTrack");
    const hint = $("#blowHint");
    const panel = $("#blowPanel");
    const wish = $("#wish");
    const wishLines = $("#wishLines");
    const nextBtn = $("#cakeNextBtn");
    const windLayer = $("#windLayer");
    const candles = $$(".candle", stage);
    const gusts = $$(".flame-gust", stage);
    const timers = createTimerGroup();

    const REQUIRED = Math.max(1, parseInt(get("cake.blowsRequired", 10), 10) || 10);
    const lines = get("cake.wishLines", []);
    let blows = 0;
    let done = false;          // ป้องกันการเรียก Animation ซ้ำ

    function renderWish() {
      wishLines.innerHTML = "";
      lines.forEach((line, i) => {
        const p = document.createElement("p");
        p.className = "wish__line";
        p.style.setProperty("--i", i);
        p.textContent = line;
        wishLines.appendChild(p);
      });
    }

    function updateMeter() {
      const pct = Math.round((blows / REQUIRED) * 100);
      fill.style.width = pct + "%";
      pctEl.textContent = pct + "%";
      track.setAttribute("aria-valuenow", String(pct));
      const left = REQUIRED - blows;
      hint.textContent = left > 0
        ? (blows === 0 ? `กด ${REQUIRED} ครั้งเพื่อเป่าเทียน` : `แรงอีกนิด! กดอีก ${left} ครั้ง`)
        : "เทียนดับแล้ว 🎉";
      // เปลวไฟค่อย ๆ เล็กลงตามจำนวนครั้ง (1 → 0.35)
      const scale = done ? 0 : 1 - (blows / REQUIRED) * 0.65;
      stage.style.setProperty("--fs", scale.toFixed(3));
    }

    /** ลมพุ่งจากปุ่ม (ด้านล่าง) เข้าหาเปลวเทียน */
    function spawnWind() {
      if (REDUCED) return;
      const sr = stage.getBoundingClientRect();
      const targets = candles.map((c) => {
        const r = c.getBoundingClientRect();
        return { x: r.left + r.width / 2 - sr.left, y: r.top - 20 - sr.top };
      });
      const frag = document.createDocumentFragment();
      for (let i = 0; i < 7; i++) {
        const t = pick(targets);
        const sx = rand(sr.width * 0.15, sr.width * 0.85);
        const sy = sr.height + rand(10, 60);
        const tx = t.x + rand(-26, 26);
        const ty = t.y + rand(-10, 16);
        const dx = tx - sx;
        const dy = ty - sy;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx) * 180 / Math.PI;
        const line = document.createElement("span");
        line.className = "gust-line";
        line.style.cssText =
          `--x:${sx.toFixed(1)}px;--y:${sy.toFixed(1)}px;--w:${rand(40, 80).toFixed(0)}px;--a:${angle.toFixed(1)}deg;` +
          `--d:${(dist * 0.95).toFixed(0)}px;--dur:${rand(0.5, 0.75).toFixed(2)}s;--delay:${(i * 30).toFixed(0)}ms`;
        autoRemove(line, 1600);
        frag.appendChild(line);
      }
      // วงลมเล็ก ๆ
      for (let i = 0; i < 3; i++) {
        const t = pick(targets);
        const puff = document.createElement("span");
        puff.className = "gust-puff";
        const sx = sr.width / 2 + rand(-40, 40);
        const sy = sr.height - 10;
        puff.style.cssText =
          `--x:${sx.toFixed(1)}px;--y:${sy.toFixed(1)}px;--s:${rand(14, 26).toFixed(0)}px;` +
          `--tx:${(t.x - sx).toFixed(0)}px;--ty:${(t.y - sy).toFixed(0)}px;--delay:${(i * 80).toFixed(0)}ms`;
        autoRemove(puff, 1600);
        frag.appendChild(puff);
      }
      windLayer.appendChild(frag);
    }

    /** เปลวไฟสั่นและเอนตามแรงลม */
    function gustFlames() {
      const lean = blows % 2 ? 1 : -1;
      gusts.forEach((g, i) => {
        g.style.setProperty("--lean", String(i === 1 ? -lean : lean));
        restartClass(g, "is-gusting");
      });
    }

    function blow() {
      if (done || Router.busy) return;
      blows = Math.min(REQUIRED, blows + 1);
      restartClass(btn, "is-pressed");
      spawnWind();
      gustFlames();

      if (blows >= REQUIRED) {
        done = true;
        btn.disabled = true;
        updateMeter();
        extinguish();
      } else {
        updateMeter();
      }
    }

    function spawnSmoke(candle) {
      const n = REDUCED ? 2 : 7;
      for (let i = 0; i < n; i++) {
        const s = document.createElement("span");
        s.className = "smoke";
        s.style.cssText =
          `--sx:${rand(-36, 36).toFixed(0)}px;--dur:${rand(2.4, 3.6).toFixed(2)}s;--delay:${(i * 220 + rand(0, 120)).toFixed(0)}ms`;
        autoRemove(s, 5200);
        candle.appendChild(s);
      }
    }

    /** ลำดับหลังเทียนดับ: ไฟหาย → ควัน → ประกาย → หัวใจ+Confetti → Happy Birthday */
    function extinguish() {
      announce("เทียนดับแล้ว สุขสันต์วันเกิด!");
      timers.set(() => stage.classList.add("is-out"), 300);
      timers.set(() => candles.forEach(spawnSmoke), 650);
      timers.set(() => FX.sparkleAroundRect(cake.getBoundingClientRect(), 24, 30), 1100);
      timers.set(() => {
        const c = centerOf(cake);
        FX.heartBurst(c.x, c.y - 30, { count: 30, spread: 280, up: 60 });
        Confetti.burst({ x: c.x, y: c.y - 40, count: 170, power: [8, 17] });
        Confetti.rain(70);
      }, 1500);
      timers.set(() => {
        panel.hidden = true;
        wish.hidden = false;
        // เลื่อนให้เห็นข้อความอวยพร (สำหรับจอเล็ก)
        const page = $("#page-cake");
        const top = wish.offsetTop - page.clientHeight * 0.35;
        if (top > page.scrollTop) page.scrollTo({ top, behavior: REDUCED ? "auto" : "smooth" });
      }, 2100);
      const nextDelay = REDUCED ? 2400 : 2100 + 700 + lines.length * 600 + 1100;
      timers.set(() => { nextBtn.hidden = false; }, nextDelay);
    }

    function reset() {
      timers.clear();
      blows = 0;
      done = false;
      btn.disabled = false;
      stage.classList.remove("is-out");
      panel.hidden = false;
      wish.hidden = true;
      nextBtn.hidden = true;
      windLayer.innerHTML = "";
      $$(".smoke", stage).forEach((s) => s.remove());
      gusts.forEach((g) => g.classList.remove("is-gusting"));
      updateMeter();
    }

    btn.addEventListener("click", blow);
    renderWish();
    updateMeter();
    return { reset };
  })();


  /* =================================================================
     13. FINAL — PAGE 6 + REPLAY
     ================================================================= */
  const Final = (() => {
    const linesEl = $("#finalLines");
    const replayBtn = $("#replayBtn");
    const timers = createTimerGroup();
    const lines = get("final.lines", []);

    function render() {
      linesEl.innerHTML = "";
      lines.forEach((line, i) => {
        const p = document.createElement("p");
        p.className = "final-line" + (i === lines.length - 1 ? " final-line--script" : "");
        p.style.setProperty("--i", i);
        p.textContent = line;
        linesEl.appendChild(p);
      });
    }

    function enter() {
      // Confetti ตอนเข้าสู่หน้า
      timers.set(() => {
        Confetti.burst({ x: window.innerWidth / 2, y: window.innerHeight * 0.35, count: 160, power: [8, 16] });
        Confetti.rain(60);
      }, 500);
      timers.set(() => {
        const heart = $(".final-heart");
        if (!heart) return;
        const c = centerOf(heart);
        FX.heartBurst(c.x, c.y, { count: 24, spread: 240, up: 40 });
        FX.sparkleBurst(c.x, c.y, { count: 14, spread: 160 });
      }, 1100);
      // แสดงปุ่ม Replay หลังข้อความครบทุกบรรทัด
      const delay = REDUCED ? 1200 : 1100 + lines.length * 950 + 1000;
      timers.set(() => { replayBtn.hidden = false; }, delay);
    }

    function reset() {
      timers.clear();
      replayBtn.hidden = true;
    }

    replayBtn.addEventListener("click", () => {
      if (Router.busy) return;
      const c = centerOf(replayBtn);
      FX.heartBurst(c.x, c.y, { count: 18, spread: 150, up: 30 });
      Music.resetForReplay();
      Router.go("welcome", { beforeEnter: resetAll });
    });

    render();
    return { enter, reset };
  })();

  /** รีเซ็ตทุกหน้ากลับสู่สถานะเริ่มต้น (ใช้ตอน Replay) */
  function resetAll() {
    Letter.reset();
    Memory.reset();
    Cards.reset();
    Cake.reset();
    Final.reset();
    Confetti.clear();
    FX.clear();
  }

  // Hooks ตอนเข้า/ออกหน้า
  Hooks.enter.final  = Final.enter;
  Hooks.leave.memory = Memory.reset;


  /* =================================================================
     14. INIT
     ================================================================= */
  applyTexts();
  Ambient.init();
  Ambient.setMode("welcome");
  Progress.set(0);

  // PAGE 1: ปุ่มเริ่มต้น → เริ่มเพลง + หัวใจระเบิด + ไปหน้า 2
  $("#startBtn").addEventListener("click", (e) => {
    if (Router.busy) return;
    Music.startJourney();
    const c = centerOf(e.currentTarget);
    FX.heartBurst(c.x, c.y, { count: 34, spread: 260, up: 40, size: [16, 36] });
    FX.sparkleBurst(c.x, c.y, { count: 14, spread: 160 });
    Router.go("letter");
  });

  // อัปเดตเมื่อผู้ใช้เปลี่ยนการตั้งค่า Reduced Motion
  const onMotionChange = (e) => {
    REDUCED = e.matches;
    Ambient.setMode(PAGE_IDS[Router.index]);
  };
  if (motionQuery.addEventListener) motionQuery.addEventListener("change", onMotionChange);
  else if (motionQuery.addListener) motionQuery.addListener(onMotionChange);
})();
