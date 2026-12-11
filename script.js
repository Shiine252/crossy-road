/* Pip Hop - an endless lane-crossing arcade game. No libraries. */
(() => {
  'use strict';

  // ---------- Config ----------
  const COLS = 9;            // tiles across
  const ROWS = 14;           // tiles visible vertically
  const HOP_TIME = 0.12;     // seconds per hop
  const BEHIND = 3;          // rows kept behind the camera before death

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const overlay = document.getElementById('gameover');

  let T = 40;                // tile size in px (set on resize)

  // ---------- State ----------
  let lanes, player, camY, score, best, alive, lastT, rowsMade;
  best = Number(localStorage.getItem('piphop-best') || 0);
  bestEl.textContent = best;

  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));

  // ---------- Lane generation ----------
  // Difficulty grows with the row index: more traffic, faster objects, fewer logs.
  function makeLane(row) {
    const d = Math.min(row / 80, 1);            // 0..1 difficulty
    if (row < 4) return grassLane(row, false);   // safe start area
    const r = Math.random();
    if (r < 0.3) return grassLane(row, true);
    return roadLane(row, d);
  }

  function grassLane(row, trees) {
    const l = { type: 'grass', row, trees: [] };
    if (trees) {
      for (let c = 0; c < COLS; c++) {
        // keep the middle column clear so a path always exists
        if (Math.random() < 0.22 && c !== Math.floor(COLS / 2)) l.trees.push(c);
      }
    }
    return l;
  }

  function roadLane(row, d) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    const rush = Math.random() < 0.25;           // rush hour: packed lane, a bit faster
    const speed = rand(2.2, 3.4) + d * 3.4 + (rush ? 0.8 : 0); // tiles / second
    const l = { type: 'road', row, dir, speed, rush, items: [] };
    // gap between vehicles: tighter later, and much tighter in rush lanes
    const gap = rush ? rand(1.6, 2.4) : rand(2.8, 4.6) - d * 1.2;
    let x = rand(0, 3);
    while (x < COLS + 4) {
      const truck = Math.random() < 0.3;
      const w = truck ? 2.2 : 1.2;
      l.items.push({ x, w, truck, color: pick(['#e84a4a', '#4a7be8', '#f2a33a', '#9b59d0']) });
      x += w + Math.max(1.6, gap) + rand(0, rush ? 0.8 : 1.6);
    }
    return l;
  }

  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  function ensureLanes() {
    // generate ahead of the camera
    while (rowsMade < player.row + ROWS + 4) lanes[rowsMade] = makeLane(rowsMade++);
    // forget lanes far behind
    for (const k in lanes) if (k < player.row - BEHIND - 6) delete lanes[k];
  }

  // ---------- Reset / start ----------
  function reset() {
    lanes = {}; rowsMade = -3;
    player = { col: Math.floor(COLS / 2), row: 0, x: Math.floor(COLS / 2), // x = float tile pos
               fromX: 0, fromRow: 0, hop: 1, face: 1, squash: 0 };
    player.fromX = player.x;
    camY = 0; score = 0; alive = true;
    scoreEl.textContent = 0;
    overlay.classList.add('hidden');
    ensureLanes();
  }

  // ---------- Input ----------
  function tryMove(dx, dy) {
    if (!alive || player.hop < 1) return;        // ignore while mid-hop
    const nx = Math.round(player.x) + dx;
    const nr = player.row + dy;
    if (nx < 0 || nx >= COLS) return;            // sides blocked
    const lane = lanes[nr];
    if (lane && lane.type === 'grass' && lane.trees.includes(nx)) return; // tree blocks
    player.fromX = player.x; player.fromRow = player.row;
    player.x = nx; player.row = nr; player.hop = 0;
    if (dx) player.face = dx;
    if (nr > score) { score = nr; scoreEl.textContent = score; }
    ensureLanes();
  }

  const keys = { ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1],
                 ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
  addEventListener('keydown', e => {
    if (keys[e.code]) { e.preventDefault(); tryMove(...keys[e.code]); }
    else if ((e.code === 'Enter' || e.code === 'Space') && !alive) reset();
  });

  document.querySelectorAll('#pad button').forEach(b => {
    const m = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] }[b.dataset.dir];
    b.addEventListener('pointerdown', e => { e.preventDefault(); tryMove(...m); });
  });

  // Swipe (a tap with little movement = hop forward)
  let sx = 0, sy = 0;
  canvas.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
  canvas.addEventListener('pointerup', e => {
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.hypot(dx, dy) < 20) return tryMove(0, 1);
    if (Math.abs(dx) > Math.abs(dy)) tryMove(Math.sign(dx), 0);
    else tryMove(0, dy < 0 ? 1 : -1);
  });

  document.getElementById('restart').addEventListener('click', reset);

  // ---------- Update ----------
  function update(dt) {
    // move lane objects (wrap around the screen edges)
    for (const k in lanes) {
      const l = lanes[k];
      if (!l.items) continue;
      for (const it of l.items) {
        it.x += l.dir * l.speed * dt;
        if (l.dir > 0 && it.x > COLS + 3) it.x = -it.w - 3;
        if (l.dir < 0 && it.x < -it.w - 3) it.x = COLS + 3;
      }
    }
    if (!alive) return;

    // hop animation
    if (player.hop < 1) player.hop = Math.min(1, player.hop + dt / HOP_TIME);
    const hopping = player.hop < 1;
    const ph = player.hop;
    const px = hopping ? player.fromX + (player.x - player.fromX) * ph : player.x;
    const lane = lanes[player.row];

    if (!hopping) {
      if (lane.type === 'road') hitCheck(lane, player.x);
    } else {
      player.x = player.x; // target stays; visual x is interpolated in draw
    }
    // also check the vehicle in the current lane while hopping onto it
    if (hopping && ph > 0.6 && lane.type === 'road') hitCheck(lane, player.x);

    // camera follows (smooth), and death if too far behind
    const target = player.row - 4;
    camY += (Math.max(camY, target) - camY) * Math.min(1, dt * 6);
    if (player.row < camY - 0.5 && player.row < score - BEHIND) die('Too slow! The screen left you behind.');
    // slow auto-scroll pressure that grows with score
    camY += Math.min(0.15 + score / 400, 0.5) * dt * (score > 3 ? 1 : 0);
    if (player.row - camY < -1.2) die('Too slow! The screen left you behind.');
  }

  function hitCheck(lane, x) {
    for (const it of lane.items) {
      if (x + 0.8 > it.x && x + 0.2 < it.x + it.w) return die('Flattened by a vehicle.');
    }
  }

  function die(reason) {
    if (!alive) return;
    alive = false;
    if (score > best) { best = score; localStorage.setItem('piphop-best', best); }
    bestEl.textContent = best;
    document.getElementById('reason').textContent = reason;
    document.getElementById('finalScore').textContent = score;
    document.getElementById('finalBest').textContent = best;
    setTimeout(() => overlay.classList.remove('hidden'), 450);
  }

  // ---------- Drawing ----------
  const screenY = row => canvas.clientHeight - (row - camY + 1) * T; // row -> top pixel

  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    const first = Math.floor(camY) - 1, last = Math.ceil(camY + h / T) + 1;

    for (let r = first; r <= last; r++) {
      const l = lanes[r];
      if (!l) continue;
      const y = screenY(r);
      if (l.type === 'grass') drawGrass(l, y);
      else drawRoad(l, y);
    }
    drawPlayer();
  }

  function drawGrass(l, y) {
    ctx.fillStyle = l.row % 2 ? '#7ec850' : '#72bd46';
    ctx.fillRect(0, y, COLS * T, T + 1);
    for (const c of l.trees) {               // blocky trees
      const x = c * T;
      ctx.fillStyle = '#6b4423'; ctx.fillRect(x + T * .4, y + T * .55, T * .2, T * .4);
      ctx.fillStyle = '#2f8f3a'; ctx.fillRect(x + T * .12, y + T * .1, T * .76, T * .55);
      ctx.fillStyle = '#3fae4a'; ctx.fillRect(x + T * .2, y + T * .1, T * .4, T * .25);
    }
  }

  function drawRoad(l, y) {
    ctx.fillStyle = '#4a4f58'; ctx.fillRect(0, y, COLS * T, T + 1);
    ctx.fillStyle = 'rgba(255,255,255,.35)';           // dashed centre line
    for (let x = 0; x < COLS * T; x += T) ctx.fillRect(x + T * .2, y + T * .47, T * .4, T * .06);
    for (const it of l.items) {
      const x = it.x * T, w = it.w * T;
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x, y + T * .82, w, T * .1);
      ctx.fillStyle = it.truck ? '#e8e8e8' : it.color;
      ctx.fillRect(x, y + T * .18, w, T * .64);
      ctx.fillStyle = it.truck ? it.color : 'rgba(255,255,255,.75)';
      // cab / windscreen on the leading end
      const cab = it.truck ? T * .7 : T * .4;
      ctx.fillRect(l.dir > 0 ? x + w - cab : x, y + T * .22, cab, T * .56);
      ctx.fillStyle = '#222';                          // wheels
      ctx.fillRect(x + T * .15, y + T * .76, T * .22, T * .12);
      ctx.fillRect(x + w - T * .37, y + T * .76, T * .22, T * .12);
    }
  }

  // The hero: Pip, a little square chick with a beak, eyes and a tuft
  function drawPlayer() {
    const ph = player.hop;
    const px = ph < 1 ? player.fromX + (player.x - player.fromX) * ph : player.x;
    const pr = ph < 1 ? player.fromRow + (player.row - player.fromRow) * ph : player.row;
    const lift = ph < 1 ? Math.sin(ph * Math.PI) * T * .45 : 0;
    const x = px * T, y = screenY(pr) - lift;
    const stretch = ph < 1 ? 1 + Math.sin(ph * Math.PI) * .12 : 1;

    ctx.fillStyle = 'rgba(0,0,0,.25)';                 // shadow stays on the ground
    ctx.fillRect(x + T * .2, screenY(pr) + T * .8, T * .6, T * .1);

    ctx.save();
    ctx.translate(x + T / 2, y + T);
    ctx.scale(player.face >= 0 ? 1 : -1, 1);
    ctx.scale(1 / stretch, stretch);
    const s = T;
    ctx.fillStyle = '#fff4c2'; ctx.fillRect(-s * .3, -s * .8, s * .6, s * .65);   // body
    ctx.fillStyle = '#ffd24a'; ctx.fillRect(-s * .3, -s * .8, s * .6, s * .2);    // head tint
    ctx.fillStyle = '#f08a24'; ctx.fillRect(s * .3, -s * .62, s * .16, s * .14);  // beak
    ctx.fillRect(-s * .18, -s * .15, s * .1, s * .1); ctx.fillRect(s * .08, -s * .15, s * .1, s * .1); // feet
    ctx.fillStyle = '#d93a3a'; ctx.fillRect(-s * .06, -s * .92, s * .14, s * .14);// tuft
    ctx.fillStyle = '#222'; ctx.fillRect(s * .1, -s * .7, s * .08, s * .08);       // eye
    ctx.restore();
  }

  // ---------- Resize ----------
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    T = Math.floor(Math.min(w / COLS, h / ROWS));
    // centre the board horizontally by CSS: canvas is full width, tiles fill COLS
    T = w / COLS;
  }
  addEventListener('resize', resize);

  // ---------- Main loop ----------
  function frame(t) {
    const dt = Math.min((t - lastT) / 1000, 0.05);     // clamp to avoid big jumps
    lastT = t;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  resize();
  reset();
  lastT = performance.now();
  requestAnimationFrame(frame);
})();
