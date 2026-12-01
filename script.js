/* ══════════════════════════════════════════════
   胡传青 · 二十岁生日页 —— 交互与特效
   ══════════════════════════════════════════════ */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ───────────── 1. 星空 ───────────── */
  function buildStars() {
    const box = $('#stars');
    if (!box) return;
    const n = window.innerWidth < 640 ? 46 : 90;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i');
      s.className = 'star';
      const size = rand(1, 2.6).toFixed(1);
      s.style.cssText =
        `left:${rand(0, 100).toFixed(2)}%;top:${rand(0, 100).toFixed(2)}%;` +
        `width:${size}px;height:${size}px;--tw:${rand(2.2, 5.5).toFixed(2)}s;--dl:${rand(0, 5).toFixed(2)}s;` +
        `opacity:${rand(.25, .9).toFixed(2)}`;
      frag.appendChild(s);
    }
    box.appendChild(frag);
  }

  /* ───────────── 2. 粒子 / 礼花 ───────────── */
  const FX = (() => {
    const cvs = $('#fx');
    const ctx = cvs ? cvs.getContext('2d') : null;
    let W = 0, H = 0, dpr = 1, parts = [], raf = 0;

    const COLORS = ['#e9c377', '#f9e9c0', '#ff8fb3', '#ffd9e4', '#a98bff', '#fff6e0', '#ffb36b'];

    function resize() {
      if (!ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cvs.width = Math.floor(innerWidth * dpr);
      H = cvs.height = Math.floor(innerHeight * dpr);
      cvs.style.width = innerWidth + 'px';
      cvs.style.height = innerHeight + 'px';
    }

    function add(p) { parts.push(p); }

    function burst(x, y, count = 90, opt = {}) {
      if (!ctx) return;
      x *= dpr; y *= dpr;
      const spread = opt.spread ?? Math.PI * 2;
      const dir = opt.dir ?? -Math.PI / 2;
      const speed = opt.speed ?? 9;
      const grav = opt.gravity ?? 0.18;
      for (let i = 0; i < count; i++) {
        const a = dir + rand(-spread / 2, spread / 2);
        const v = rand(speed * .35, speed);
        const ribbon = Math.random() < .55;
        add({
          x, y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          g: grav * rand(.75, 1.25),
          w: ribbon ? rand(4, 9) * dpr : rand(2, 4.6) * dpr,
          h: ribbon ? rand(7, 15) * dpr : null,
          rot: rand(0, Math.PI * 2),
          vr: rand(-.22, .22),
          life: 1,
          decay: rand(.006, .013),
          color: pick(COLORS),
          ribbon,
          glow: opt.glow ?? true,
        });
      }
      start();
    }

    function start() { if (!raf) raf = requestAnimationFrame(loop); }

    function loop() {
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);
      const drag = 0.988;

      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.vy += p.g;
        p.vx *= drag;
        p.vy *= drag;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        p.life -= p.decay;

        if (p.life <= 0 || p.y > H + 60) { parts.splice(i, 1); continue; }

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.glow) { ctx.shadowColor = p.color; ctx.shadowBlur = 10 * dpr; }
        if (p.ribbon) {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 1.6)) + 1);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (parts.length) {
        raf = requestAnimationFrame(loop);
      } else {
        ctx.clearRect(0, 0, W, H);
        raf = 0;
      }
    }

    addEventListener('resize', resize);
    resize();

    return {
      burst,
      celebrate() {
        burst(innerWidth / 2, innerHeight * 0.42, 110, { speed: 14, gravity: .16 });
        setTimeout(() => burst(innerWidth / 2 - 260, innerHeight * 0.45, 70, { speed: 12 }), 160);
        setTimeout(() => burst(innerWidth / 2 + 260, innerHeight * 0.44, 70, { speed: 12 }), 300);
      },
      fireworks(times = 4) {
        let i = 0;
        const fire = () => {
          burst(rand(innerWidth * .15, innerWidth * .85),
            rand(innerHeight * .12, innerHeight * .55),
            80, { speed: 11, gravity: .11, spread: Math.PI * 2 });
          if (++i < times) setTimeout(fire, rand(280, 520));
        };
        fire();
      },
      goldRain() {
        for (let i = 0; i < 26; i++) {
          setTimeout(() => burst(rand(0, innerWidth), -20, 6, {
            speed: 3, gravity: .05, spread: Math.PI * .4, dir: Math.PI / 2,
          }), i * 45);
        }
      },
    };
  })();

  /* ───────────── 3. 声音（Web Audio 实时合成） ───────────── */
  const Tune = (() => {
    let ctx = null, master = null, reverbSend = null, delaySend = null;
    let playing = false, muted = false, timer = 0;

    const SEMI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
    const freq = (name) => {
      const m = /^([A-G]#?)(-?\d)$/.exec(name);
      if (!m) return 440;
      const midi = 12 * (parseInt(m[2], 10) + 1) + SEMI[m[1]];
      return 440 * Math.pow(2, (midi - 69) / 12);
    };

    const BPM = 104;
    const BEAT = 60 / BPM;

    // 《生日快乐》主旋律 [音, 拍]
    const MELODY = [
      ['G4', .75], ['G4', .25], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 1.75], [null, .25],
      ['G4', .75], ['G4', .25], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 1.75], [null, .25],
      ['G4', .75], ['G4', .25], ['G5', 1], ['E5', 1], ['C5', 1], ['D5', 2], [null, 0],
      ['F5', .75], ['F5', .25], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 2.5], [null, 0],
    ];

    const PADS = [
      [['C3', 'G3', 'E4'], 0], [['C3', 'G3', 'E4'], 3],
      [['G2', 'D3', 'B3'], 6], [['G2', 'D3', 'B3'], 9],
      [['C3', 'G3', 'E4'], 12], [['C3', 'G3', 'E4'], 15],
      [['F2', 'C3', 'A3'], 18], [['C3', 'G3', 'E4'], 21],
    ];

    const TOTAL = MELODY.reduce((s, n) => s + n[1], 0) * BEAT;

    function impulse(seconds = 2.6, decay = 2.4) {
      const rate = ctx.sampleRate;
      const len = Math.floor(rate * seconds);
      const buf = ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
        }
      }
      return buf;
    }

    function init() {
      if (ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();

      master = ctx.createGain();
      master.gain.value = 0.0;
      master.connect(ctx.destination);

      const conv = ctx.createConvolver();
      conv.buffer = impulse();
      reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.34;
      reverbSend.connect(conv);
      conv.connect(master);

      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = BEAT * 0.5;
      const fb = ctx.createGain();
      fb.gain.value = 0.26;
      delay.connect(fb);
      fb.connect(delay);
      delaySend = ctx.createGain();
      delaySend.gain.value = 0.18;
      delaySend.connect(delay);
      delay.connect(master);
    }

    function note(name, t, beats, gain = 0.13, type = 'triangle') {
      const f = freq(name);
      const dur = Math.max(beats * BEAT, 0.22);

      const o1 = ctx.createOscillator();
      o1.type = type;
      o1.frequency.value = f;

      const o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.value = f * 2.004;

      const g2 = ctx.createGain();
      g2.gain.value = 0.2;

      const g = ctx.createGain();
      o1.connect(g);
      o2.connect(g2);
      g2.connect(g);
      g.connect(master);
      g.connect(reverbSend);
      g.connect(delaySend);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.5 + 0.1);

      const stop = t + dur * 1.5 + 0.2;
      o1.start(t); o2.start(t);
      o1.stop(stop); o2.stop(stop);
    }

    function pad(notes, t, beats) {
      const dur = beats * BEAT;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.035, t + 0.35);
      g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.2);
      g.connect(master);
      g.connect(reverbSend);

      notes.forEach((n, i) => {
        const o = ctx.createOscillator();
        o.type = i === 0 ? 'sine' : 'triangle';
        o.frequency.value = freq(n);
        o.detune.value = rand(-6, 6);
        o.connect(g);
        o.start(t);
        o.stop(t + dur + 0.3);
      });
    }

    function scheduleSong() {
      const t0 = ctx.currentTime + 0.12;

      let cursor = 0;
      MELODY.forEach(([n, b]) => {
        if (n) note(n, t0 + cursor * BEAT, b);
        cursor += b;
      });

      PADS.forEach(([notes, at]) => pad(notes, t0 + at * BEAT, 3));

      clearTimeout(timer);
      timer = setTimeout(scheduleSong, (TOTAL - 0.4) * 1000);
    }

    function start() {
      init();
      if (!ctx || playing) return;
      playing = true;
      if (ctx.state === 'suspended') ctx.resume();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(muted ? 0 : 0.62, ctx.currentTime, 0.6);
      scheduleSong();
    }

    function toggle() {
      if (!playing) { muted = false; start(); return true; }
      muted = !muted;
      if (ctx) master.gain.setTargetAtTime(muted ? 0 : 0.62, ctx.currentTime, 0.15);
      return !muted;
    }

    function blip(kind = 'sparkle') {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      if (kind === 'sparkle') {
        ['C6', 'E6', 'G6', 'C7'].forEach((n, i) => note(n, t + i * 0.06, 0.5, 0.07, 'sine'));
      } else if (kind === 'whoosh') {
        const len = Math.floor(ctx.sampleRate * 0.7);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(900, t);
        bp.frequency.exponentialRampToValueAtTime(260, t + 0.6);
        bp.Q.value = 1.1;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.45, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
        src.connect(bp); bp.connect(g); g.connect(master);
        src.start(t);
      }
    }

    return { start, toggle, blip, get playing() { return playing; } };
  })();

  /* ───────────── 4. 蛋糕雨 ───────────── */
  /* 小蛋糕：去掉盘子与投影，保证 30px 左右仍能认出「蛋糕＋蜡烛」 */
  const CAKE_SVG = (body) => `
    <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <rect x="7" y="32" width="50" height="24" rx="6" fill="${body}"/>
      <circle cx="13" cy="40" r="6.5" fill="#fff6e6"/>
      <circle cx="25.5" cy="42" r="7.2" fill="#fff6e6"/>
      <circle cx="38.5" cy="42" r="7.2" fill="#fff6e6"/>
      <circle cx="51" cy="40" r="6.5" fill="#fff6e6"/>
      <ellipse cx="32" cy="32" rx="25" ry="9.5" fill="#fff6e6"/>
      <rect x="29.4" y="12" width="5.2" height="22" rx="2.6" fill="#ff8fb3"/>
      <path d="M30.4 17h3.2M30.4 22.5h3.2M30.4 28h3.2" stroke="#fff" stroke-width="1.9" opacity=".85"/>
      <ellipse cx="32" cy="8.6" rx="2.7" ry="4.2" fill="#ffd76a"/>
      <ellipse cx="32" cy="9.2" rx="1.25" ry="2.2" fill="#fff6d0"/>
    </svg>`;

  const STAR_SVG = (col) => `
    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 1.5l2.4 7.1 7.1 2.4-7.1 2.4L12 20.5l-2.4-7.1L2.5 11l7.1-2.4z" fill="${col}"/>
    </svg>`;

  const RAIN_COLORS = ['#ff9dbb', '#f7aec9', '#e9c377', '#c9a2ff', '#ffb36b', '#ff8fa8'];

  const Rain = (() => {
    const box = $('#rain');
    let on = false;

    function spawn(instant) {
      const small = innerWidth < 640;
      const count = small ? 8 : 18;
      box.innerHTML = '';
      for (let i = 0; i < count; i++) {
        const isStar = Math.random() < 0.2;
        const el = document.createElement('div');
        el.className = 'rain__item';
        const size = isStar ? rand(8, 14) : (small ? rand(16, 30) : rand(28, 54));
        const dur = isStar ? rand(8, 15) : rand(10, 18);
        el.style.cssText =
          `--x:${rand(0, 96).toFixed(2)}%;--size:${size.toFixed(1)}px;` +
          `--dur:${dur.toFixed(2)}s;--delay:${instant ? -rand(0, dur).toFixed(2) : (-rand(0, 4)).toFixed(2)}s;` +
          `--drift:${rand(-70, 70).toFixed(0)}px;--rot:${rand(140, 420).toFixed(0)}deg;` +
          `opacity:${(isStar ? rand(.35, .7) : rand(.55, .95)).toFixed(2)}`;
        el.innerHTML = isStar
          ? STAR_SVG(pick(['#f7e4b0', '#ffd9e4', '#e9c377']))
          : CAKE_SVG(pick(RAIN_COLORS));
        box.appendChild(el);
      }
    }

    return {
      start() {
        if (on || reduceMotion) return;
        on = true;
        spawn(true);
      },
      refresh() { if (on) spawn(true); },
    };
  })();

  /* ───────────── 5. 揭幕流程 ───────────── */
  let opened = false;

  function openShow() {
    if (opened) return;
    opened = true;

    const veil = $('#veil');
    veil.classList.add('opening');
    document.body.classList.add('is-open');
    document.body.classList.remove('is-locked');

    Tune.start();
    setMusicUI(true);

    setTimeout(() => FX.celebrate(), 620);
    setTimeout(() => FX.goldRain(), 1100);
    setTimeout(() => Rain.start(), 1250);
    setTimeout(() => {
      veil.classList.add('gone');
      startReveals();
    }, 1900);
    setTimeout(() => Tune.blip('sparkle'), 1500);
  }

  /* 滚动进场观察 */
  let io = null;
  function startReveals() {
    const items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('in'));
      return;
    }
    io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
    items.forEach((el) => io.observe(el));
  }

  /* ───────────── 6. 音乐开关 ───────────── */
  const musicBtn = $('#musicBtn');
  function setMusicUI(on) {
    musicBtn.classList.toggle('is-on', on);
    musicBtn.setAttribute('aria-pressed', String(on));
    musicBtn.querySelector('.music__txt').textContent = on ? '音乐' : '静音';
  }
  musicBtn.addEventListener('click', () => {
    if (!opened) { openShow(); return; }
    const on = Tune.toggle();
    setMusicUI(on);
  });

  /* ───────────── 7. 蛋糕与许愿 ───────────── */
  const cakeStage = $('.cake-stage');
  const blowBtn = $('#blowBtn');
  const blowLabel = $('#blowLabel');
  const cakeWish = $('#cakeWish');
  let blown = false;

  function blowOut() {
    if (blown) return;
    blown = true;
    cakeStage.classList.add('is-blown');
    Tune.blip('whoosh');

    const rect = $('.cake-svg').getBoundingClientRect();
    const x = (rect.left + rect.width / 2);
    const y = (rect.top + rect.height * 0.34);
    FX.burst(x, y, 40, { speed: 6, gravity: .04, spread: Math.PI * 1.4, dir: -Math.PI / 2, glow: false });

    setTimeout(() => {
      cakeWish.classList.add('is-on');
      cakeWish.querySelector('p').textContent = '愿望已许下 ✦ 生日快乐，胡传青';
      FX.celebrate();
      Tune.blip('sparkle');
    }, 700);

    blowLabel.textContent = '重新点亮';
    blowBtn.classList.add('is-done');
  }

  function relight() {
    blown = false;
    cakeStage.classList.remove('is-blown');
    cakeWish.classList.remove('is-on');
    cakeWish.querySelector('p').textContent = '许个愿吧 —— 蜡烛已经替你听见了。';
    blowLabel.textContent = '吹 蜡 烛';
    blowBtn.classList.remove('is-done');
  }

  blowBtn.addEventListener('click', () => (blown ? relight() : blowOut()));

  /* ───────────── 8. 按钮 ───────────── */
  $('#openBtn').addEventListener('click', openShow);

  $('#fireworkBtn').addEventListener('click', () => {
    FX.fireworks(5);
    Tune.blip('sparkle');
  });

  $('#wishBtn').addEventListener('click', () => {
    const target = $('#cake');
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    setTimeout(() => { if (!blown) blowOut(); }, 1150);
  });

  /* ───────────── 9. 相框视差 ───────────── */
  (function parallax() {
    const wrap = $('#frameWrap');
    const glow = $('.frame__glow');
    if (!wrap || reduceMotion) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;

    function render() {
      cx += (tx - cx) * 0.09;
      cy += (ty - cy) * 0.09;
      wrap.style.transform = `rotateY(${cx.toFixed(2)}deg) rotateX(${cy.toFixed(2)}deg)`;
      if (glow) glow.style.transform = `translate(${(cx * 1.6).toFixed(1)}px, ${(-cy * 1.6).toFixed(1)}px)`;
      if (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) {
        raf = requestAnimationFrame(render);
      } else {
        raf = 0;
      }
    }

    window.addEventListener('mousemove', (e) => {
      const nx = e.clientX / innerWidth - 0.5;
      const ny = e.clientY / innerHeight - 0.5;
      tx = nx * 16;
      ty = -ny * 12;
      if (!raf) raf = requestAnimationFrame(render);
    }, { passive: true });
  })();

  /* ───────────── 10. 初始化 ───────────── */
  buildStars();

  let rt = 0;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => Rain.refresh(), 260);
  });

  // 键盘：回车/空格也可揭幕
  addEventListener('keydown', (e) => {
    if (!opened && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      openShow();
    }
  });

  // 隐藏标签页时暂停音乐循环，回来再续
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { /* 定时器自然会被节流 */ }
  });

  // 预览用：?open 直接揭幕（也方便分享时跳过等待）
  if (/(\?|&)open(=|&|$)/.test(location.search) || location.hash === '#open') {
    setTimeout(openShow, 80);
  }
})();
