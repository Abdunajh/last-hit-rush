// Last Hit Rush — canvas booth mini-game. Mouse/touch only, no tutorial:
// click a sky-creep when its HP bar is in the gold zone.
(function () {
  'use strict';
  const L = window.LHR;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = 1280, H = 720;
  canvas.width = W; canvas.height = H;

  const LANES = [170, 300, 430, 560];
  let mode = 'attract'; // attract | playing | score
  let state = L.freshState();
  let creeps = [], particles = [], floaters = [], clouds = [];
  let spawnTimer = 0, idleTime = 0, scoreTime = 0, lastTs = 0, creepId = 0;
  let initials = ['A', 'A', 'A'], savedScore = false;
  let board = loadBoard();

  for (let i = 0; i < 14; i++) clouds.push({ x: Math.random() * W, y: 30 + Math.random() * 620, s: 0.5 + Math.random(), v: 6 + Math.random() * 14 });

  function loadBoard() {
    try { return JSON.parse(localStorage.getItem('lhr-board') || '[]'); } catch (e) { return []; }
  }
  function saveBoard() {
    try { localStorage.setItem('lhr-board', JSON.stringify(board)); } catch (e) { /* booth private mode */ }
  }

  function resetSession() {
    state = L.freshState();
    creeps = []; particles = []; floaters = [];
    spawnTimer = 0; scoreTime = 0; savedScore = false;
    initials = ['A', 'A', 'A'];
  }

  function spawnCreep(demo) {
    const phase = L.phaseAt(state.elapsed);
    const dir = Math.random() < 0.5 ? 1 : -1;
    creeps.push({
      id: ++creepId,
      x: dir > 0 ? -70 : W + 70,
      y: LANES[Math.floor(Math.random() * LANES.length)],
      dir, speed: phase.speed * (0.85 + Math.random() * 0.4),
      hp: 100, maxHp: 100, drain: phase.drain * (0.85 + Math.random() * 0.4),
      decoy: Math.random() < phase.decoyChance,
      alive: true, wobble: Math.random() * Math.PI * 2, demo: !!demo,
    });
  }

  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 220;
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.7, color, r: 3 + Math.random() * 5 });
    }
  }
  function floater(x, y, text, color) { floaters.push({ x, y, text, color, life: 1.1 }); }

  function hitCreep(c, phase, byDemo) {
    const outcome = L.clickCreep(state, c, phase);
    if (outcome === 'perfect') {
      burst(c.x, c.y, '#ffd94d', 26);
      floater(c.x, c.y - 60, 'PERFECT +' + state.lastGain, '#ffd94d');
      if (state.combo > 0 && state.combo % 5 === 0) floater(W / 2, 120, 'COMBO x' + state.combo + '!', '#7ee2ff');
    } else if (outcome === 'decoy') {
      burst(c.x, c.y, '#ff6b6b', 18);
      floater(c.x, c.y - 60, 'SHIELDED! -15', '#ff6b6b');
    } else if (outcome === 'early') {
      floater(c.x, c.y - 60, 'TOO EARLY', '#c9d6ff');
    }
    return outcome;
  }

  function update(dt) {
    for (const cl of clouds) { cl.x += cl.v * dt; if (cl.x > W + 160) cl.x = -160; }
    particles = particles.filter(p => (p.life -= dt) > 0);
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt; }
    floaters = floaters.filter(f => (f.life -= dt) > 0);
    for (const f of floaters) f.y -= 46 * dt;

    if (mode === 'attract') {
      idleTime += dt;
      // Idle auto-demo after 20s: ghost creeps, auto perfect hits.
      if (idleTime > 20) {
        spawnTimer -= dt;
        if (spawnTimer <= 0) { spawnCreep(true); spawnTimer = 1.2; }
        const phase = L.PHASES[0];
        for (const c of creeps) {
          if (c.alive && !c.decoy && L.inGoldZone(c, phase) && Math.random() < 0.06) {
            c.alive = false; burst(c.x, c.y, '#ffd94d', 20);
            floater(c.x, c.y - 60, 'PERFECT!', '#ffd94d');
          }
        }
        stepCreeps(dt, true);
      }
      return;
    }
    if (mode === 'score') {
      scoreTime += dt;
      if (scoreTime > 30) { mode = 'attract'; idleTime = 0; resetSession(); }
      return;
    }
    // playing
    state.elapsed += dt;
    if (state.elapsed >= L.SESSION_SECONDS) {
      state.over = true; mode = 'score'; scoreTime = 0; creeps = [];
      return;
    }
    const phase = L.phaseAt(state.elapsed);
    spawnTimer -= dt;
    if (spawnTimer <= 0) { spawnCreep(false); spawnTimer = phase.spawnEvery; }
    stepCreeps(dt, false);
  }

  function stepCreeps(dt, demo) {
    for (const c of creeps) {
      if (!c.alive) continue;
      c.x += c.dir * c.speed * dt;
      c.wobble += dt * 4;
      c.hp -= c.drain * dt;
      if (c.hp <= 0) {
        if (demo) { c.alive = false; }
        else { L.creepDiedToTower(state, c); floater(c.x, c.y - 60, 'LOST', '#9fb4d8'); }
      }
      if (c.x < -120 || c.x > W + 120) c.alive = false;
    }
    creeps = creeps.filter(c => c.alive);
  }

  // ---------- drawing ----------
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function text(str, x, y, size, color, align, weight) {
    ctx.font = (weight || 700) + ' ' + size + 'px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#7ec8f7'); g.addColorStop(0.6, '#bfe6ff'); g.addColorStop(1, '#e8f7ff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const cl of clouds) {
      ctx.beginPath();
      ctx.ellipse(cl.x, cl.y, 52 * cl.s, 20 * cl.s, 0, 0, Math.PI * 2);
      ctx.ellipse(cl.x + 34 * cl.s, cl.y + 6 * cl.s, 38 * cl.s, 16 * cl.s, 0, 0, Math.PI * 2);
      ctx.ellipse(cl.x - 36 * cl.s, cl.y + 7 * cl.s, 34 * cl.s, 15 * cl.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // lane guides
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.setLineDash([14, 18]);
    for (const y of LANES) { ctx.beginPath(); ctx.moveTo(0, y + 44); ctx.lineTo(W, y + 44); ctx.stroke(); }
    ctx.setLineDash([]);
  }

  function drawCreep(c, phase) {
    const bob = Math.sin(c.wobble) * 5;
    const x = c.x, y = c.y + bob;
    // body: round sky sprite, original design
    const body = ctx.createRadialGradient(x - 12, y - 14, 8, x, y, 46);
    if (c.decoy) { body.addColorStop(0, '#cfd8e6'); body.addColorStop(1, '#7d8aa5'); }
    else { body.addColorStop(0, '#ffffff'); body.addColorStop(1, '#a8d8f8'); }
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(x, y, 42, 34, 0, 0, Math.PI * 2); ctx.fill();
    // wing
    ctx.fillStyle = c.decoy ? 'rgba(90,105,135,0.8)' : 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.ellipse(x - c.dir * 30, y - 18 + Math.sin(c.wobble * 2) * 6, 24, 11, -c.dir * 0.5, 0, Math.PI * 2);
    ctx.fill();
    // eye
    ctx.fillStyle = '#17324f';
    ctx.beginPath(); ctx.arc(x + c.dir * 16, y - 6, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x + c.dir * 18, y - 8, 2.2, 0, Math.PI * 2); ctx.fill();
    // beak
    ctx.fillStyle = '#ffb340';
    ctx.beginPath();
    ctx.moveTo(x + c.dir * 34, y + 2); ctx.lineTo(x + c.dir * 50, y + 8); ctx.lineTo(x + c.dir * 34, y + 14);
    ctx.closePath(); ctx.fill();
    if (c.decoy) {
      // shield bubble + warning ring
      ctx.strokeStyle = 'rgba(255,107,107,0.95)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y, 52, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,107,107,0.14)';
      ctx.beginPath(); ctx.arc(x, y, 52, 0, Math.PI * 2); ctx.fill();
      text('🛡', x, y - 66, 26, '#d33');
    }
    // HP bar with gold zone
    const bw = 92, bh = 13, bx = x - bw / 2, by = y - 58;
    ctx.fillStyle = 'rgba(10,30,55,0.75)'; rr(bx - 2, by - 2, bw + 4, bh + 4, 6); ctx.fill();
    ctx.fillStyle = '#233a56'; ctx.fillRect(bx, by, bw, bh);
    // gold zone band
    ctx.fillStyle = 'rgba(255,217,77,0.55)';
    ctx.fillRect(bx + bw * phase.goldLow, by, bw * (phase.goldHigh - phase.goldLow), bh);
    const f = L.hpFraction(c);
    const inZone = L.inGoldZone(c, phase) && !c.decoy;
    ctx.fillStyle = c.decoy ? '#93a5c4' : (inZone ? '#ffd94d' : '#4ade80');
    ctx.fillRect(bx, by, bw * f, bh);
    if (inZone) {
      ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 3;
      rr(bx - 4, by - 4, bw + 8, bh + 8, 8); ctx.stroke();
    }
  }

  function drawHud() {
    const left = Math.max(0, L.SESSION_SECONDS - state.elapsed);
    ctx.fillStyle = 'rgba(10,30,55,0.55)'; rr(24, 20, 330, 74, 16); ctx.fill();
    text('🪙 ' + state.gold, 48, 58, 40, '#ffd94d', 'left', 800);
    ctx.fillStyle = 'rgba(10,30,55,0.55)'; rr(W / 2 - 110, 20, 220, 74, 16); ctx.fill();
    text(left.toFixed(0) + 's', W / 2, 58, 42, left <= 10 ? '#ff8a8a' : '#ffffff', 'center', 800);
    if (state.combo >= 2) {
      ctx.fillStyle = 'rgba(10,30,55,0.55)'; rr(W - 354, 20, 330, 74, 16); ctx.fill();
      text('COMBO x' + state.combo, W - 189, 58, 36, '#7ee2ff', 'center', 800);
    }
    const phaseIdx = L.PHASES.indexOf(L.phaseAt(state.elapsed));
    text('TEMPO ' + (phaseIdx + 1) + '/3', W / 2, 116, 20, 'rgba(23,50,79,0.75)');
  }

  function drawAttract() {
    text('LAST HIT RUSH', W / 2, 150, 96, '#123a63', 'center', 900);
    text('Click a sky-creep when its HP hits the GOLD ZONE!', W / 2, 228, 34, '#1d4e7e');
    text('Perfect last hit = gold + combo · Too early = combo breaks · 🛡 shielded = DON’T CLICK', W / 2, 276, 24, '#33597e', 'center', 600);
    const pulse = 1 + Math.sin(performance.now() / 280) * 0.04;
    ctx.save(); ctx.translate(W / 2, 380); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffb340'; rr(-220, -46, 440, 92, 46); ctx.fill();
    text('▶  CLICK TO PLAY', 0, 2, 44, '#5c3400', 'center', 900);
    ctx.restore();
    text('75 seconds · mouse or touch · one click is all you need', W / 2, 462, 22, '#33597e', 'center', 600);
    if (board.length) {
      ctx.fillStyle = 'rgba(255,255,255,0.78)'; rr(W / 2 - 260, 500, 520, 196, 18); ctx.fill();
      text('🏆 BOOTH LEADERBOARD', W / 2, 530, 26, '#123a63', 'center', 800);
      board.slice(0, 5).forEach((e, i) => {
        text((i + 1) + '.  ' + e.name + '   🪙 ' + e.gold + '   ' + e.rank, W / 2, 568 + i * 27, 23, '#1d4e7e', 'center', 700);
      });
    }
  }

  function drawScore() {
    ctx.fillStyle = 'rgba(10,30,55,0.45)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff'; rr(W / 2 - 380, 70, 760, 580, 28); ctx.fill();
    text('TIME UP!', W / 2, 130, 54, '#123a63', 'center', 900);
    text(L.rankFor(state), W / 2, 240, 130, '#ffb340', 'center', 900);
    text('🪙 ' + state.gold + ' gold', W / 2, 340, 44, '#123a63', 'center', 800);
    text('Perfect ' + L.perfectPercent(state) + '%  (' + state.perfects + ' last hits)   ·   Best combo x' + state.bestCombo, W / 2, 396, 26, '#33597e', 'center', 700);
    text('Lost ' + state.lost + '  ·  Too early ' + state.misses + '  ·  Shielded clicked ' + state.decoysHit, W / 2, 434, 22, '#6b86a3', 'center', 600);
    if (!savedScore) {
      text('Enter your initials for the booth leaderboard:', W / 2, 486, 24, '#123a63', 'center', 700);
      initials.forEach((ch, i) => {
        const cx = W / 2 - 110 + i * 110;
        text('▲', cx, 524, 28, '#1d4e7e');
        ctx.fillStyle = '#eef6ff'; rr(cx - 38, 544, 76, 64, 12); ctx.fill();
        text(ch, cx, 577, 44, '#123a63', 'center', 900);
        text('▼', cx, 628, 28, '#1d4e7e');
      });
      ctx.fillStyle = '#ffb340'; rr(W / 2 + 190, 544, 150, 64, 32); ctx.fill();
      text('SAVE', W / 2 + 265, 577, 30, '#5c3400', 'center', 900);
    } else {
      text('Saved! 🏆', W / 2, 540, 32, '#1d9e57', 'center', 800);
    }
    ctx.fillStyle = '#1d9e57'; rr(W / 2 - 340, 544, 0, 0, 0); // noop keep layout stable
    text('Click anywhere else to play again', W / 2, 688, 20, '#6b86a3', 'center', 600);
  }

  function draw() {
    drawBackground();
    const phase = mode === 'playing' ? L.phaseAt(state.elapsed) : L.PHASES[0];
    for (const c of creeps) drawCreep(c, phase);
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / 0.7);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const f of floaters) {
      ctx.globalAlpha = Math.min(1, f.life);
      text(f.text, f.x, f.y, 30, f.color, 'center', 900);
    }
    ctx.globalAlpha = 1;
    if (mode === 'playing') drawHud();
    else if (mode === 'attract') drawAttract();
    else drawScore();
  }

  function frame(ts) {
    const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
    lastTs = ts;
    update(dt); draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- input ----------
  function toGame(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  }

  canvas.addEventListener('pointerdown', function (e) {
    const p = toGame(e);
    if (mode === 'attract') {
      resetSession(); mode = 'playing'; idleTime = 0;
      return;
    }
    if (mode === 'score') {
      if (!savedScore) {
        // initials arrows / save button hit zones (match drawScore layout)
        for (let i = 0; i < 3; i++) {
          const cx = W / 2 - 110 + i * 110;
          if (Math.abs(p.x - cx) < 44 && Math.abs(p.y - 524) < 30) { cycleInitial(i, 1); return; }
          if (Math.abs(p.x - cx) < 44 && Math.abs(p.y - 628) < 30) { cycleInitial(i, -1); return; }
        }
        if (p.x > W / 2 + 190 && p.x < W / 2 + 340 && p.y > 544 && p.y < 608) {
          board = L.addToLeaderboard(board, { name: initials.join(''), gold: state.gold, rank: L.rankFor(state) });
          saveBoard(); savedScore = true; scoreTime = 0;
          return;
        }
        return; // ignore other clicks until saved or timeout, avoids accidental skip
      }
      resetSession(); mode = 'playing';
      return;
    }
    // playing: nearest creep within hit radius (topmost = last drawn)
    const phase = L.phaseAt(state.elapsed);
    for (let i = creeps.length - 1; i >= 0; i--) {
      const c = creeps[i];
      if (Math.hypot(p.x - c.x, p.y - c.y) <= 58) { hitCreep(c, phase, false); return; }
    }
  });

  function cycleInitial(i, dir) {
    const code = initials[i].charCodeAt(0) - 65;
    initials[i] = String.fromCharCode(65 + ((code + dir + 26) % 26));
  }

  // Keyboard initials as a convenience (booth stays mouse-only capable).
  window.addEventListener('keydown', function (e) {
    if (mode !== 'score' || savedScore) return;
    const k = e.key.toUpperCase();
    if (/^[A-Z]$/.test(k)) {
      initials = [initials[1], initials[2], k];
    } else if (e.key === 'Enter') {
      board = L.addToLeaderboard(board, { name: initials.join(''), gold: state.gold, rank: L.rankFor(state) });
      saveBoard(); savedScore = true; scoreTime = 0;
    }
  });
})();
