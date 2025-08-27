
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const cell = 30; // 20x20 grid on 600px
  const gridSize = 20;
  const keys = new Set();
  let loopId = null;

  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const levelEl = document.getElementById('level');
  const speedEl = document.getElementById('speed');

  const btnStart = document.getElementById('btnStart');
  const btnPause = document.getElementById('btnPause');
  const btnReset = document.getElementById('btnReset');
  const btnMusic = document.getElementById('btnMusic');

  const bgm = document.getElementById('bgm');
  const sfxPower = document.getElementById('sfxPower');

  // State
  let snake, dir, pendingDir, food, obstacles, powerUps, score, best, tickMs, baseTickMs, level;
  let boostUntil = 0;
  let shieldUntil = 0;

  function randCell() {
    return { x: Math.floor(Math.random()*gridSize), y: Math.floor(Math.random()*gridSize) };
  }

  function cellsEqual(a,b){ return a.x===b.x && a.y===b.y }
  function inSnake(p){ return snake.some(s=>cellsEqual(s,p)) }
  function inObstacles(p){ return obstacles.some(o=>cellsEqual(o,p)) }
  function inPowerUps(p){ return powerUps.some(u=>cellsEqual(u,p)) }

  function placeAvoiding(conflicts){
    let tries = 0;
    while (tries++ < 1000) {
      const p = randCell();
      if (!conflicts.some(fn => fn(p))) return p;
    }
    return randCell();
  }

  function init(){
    snake = [{x:10,y:10},{x:9,y:10},{x:8,y:10}];
    dir = {x:1,y:0};
    pendingDir = dir;
    obstacles = [];
    powerUps = [];
    score = 0;
    level = 1;
    baseTickMs = 140; // base speed
    tickMs = baseTickMs;
    boostUntil = 0;
    shieldUntil = 0;
    spawnFood();
    generateObstacles(18);
    updateHUD();
    draw();
  }

  function spawnFood(){
    food = placeAvoiding([inSnake, inObstacles, inPowerUps]);
  }

  function generateObstacles(n){
    for (let i=0;i<n;i++){
      const p = placeAvoiding([inSnake, p=>cellsEqual(p,food), inObstacles]);
      obstacles.push(p);
    }
  }

  function maybeSpawnPowerUp(){
    // low probability each tick
    if (powerUps.length>2) return;
    if (Math.random() < 0.03){
      const p = placeAvoiding([inSnake, p=>cellsEqual(p,food), inObstacles, inPowerUps]);
      const types = ['coffee','boost','shield'];
      const type = types[Math.floor(Math.random()*types.length)];
      powerUps.push({...p, type, expires: Date.now()+ 15000}); // 15s on board
    }
  }

  function start(){
    if (loopId) return;
    loopId = setInterval(tick, tickMs);
  }

  function pause(){
    if (loopId){
      clearInterval(loopId);
      loopId = null;
    }
  }

  function reset(){
    pause();
    init();
  }

  function setSpeed(ms){
    if (loopId){
      clearInterval(loopId);
      loopId = null;
    }
    tickMs = ms;
    loopId = setInterval(tick, tickMs);
    speedEl.textContent = (140 / tickMs).toFixed(2) + 'x';
  }

  function updateHUD(){
    scoreEl.textContent = score;
    best = Math.max(Number(localStorage.getItem('best')||0), score);
    localStorage.setItem('best', String(best));
    bestEl.textContent = best;
    levelEl.textContent = level;
    speedEl.textContent = (140 / tickMs).toFixed(2) + 'x';
  }

  function wrapOrDie(p){
    // Die on hitting walls except when shield active only bypass obstacles, not walls
    if (p.x < 0 || p.x >= gridSize || p.y < 0 || p.y >= gridSize) return true;
    return false;
  }

  function tick(){
    // apply pending direction to prevent instant reverse
    if ((pendingDir.x !== -dir.x) || (pendingDir.y !== -dir.y)){
      dir = pendingDir;
    }

    const head = {x: snake[0].x + dir.x, y: snake[0].y + dir.y};

    if (wrapOrDie(head)) {
      gameOver();
      return;
    }

    const hitSelf = snake.some((s,idx)=> idx>0 && cellsEqual(s,head));
    if (hitSelf){
      gameOver(); return;
    }

    const hitObstacle = inObstacles(head);
    if (hitObstacle && Date.now() > shieldUntil){
      gameOver(); return;
    }

    snake.unshift(head);

    if (cellsEqual(head, food)){
      score += 1;
      if (score % 5 === 0){
        level += 1;
        baseTickMs = Math.max(80, baseTickMs - 6);
      }
      spawnFood();
      // 25% chance extra obstacle on eating
      if (Math.random() < 0.25) {
        const p = placeAvoiding([inSnake, p=>cellsEqual(p,food), inObstacles]);
        obstacles.push(p);
      }
    } else {
      snake.pop();
    }

    // power-up pickup
    powerUps.forEach((u, idx) => {
      if (cellsEqual(head, u)){
        sfxPower.currentTime = 0; sfxPower.play().catch(()=>{});
        if (u.type === 'coffee') score += 5;
        if (u.type === 'boost'){
          boostUntil = Date.now() + 10000; // 10s
        }
        if (u.type === 'shield'){
          shieldUntil = Date.now() + 6000; // 6s
        }
        powerUps.splice(idx,1);
      }
    });

    // reactive speed if boost active or not
    const targetMs = (Date.now() < boostUntil) ? Math.max(50, baseTickMs * 0.62) : baseTickMs;
    if (Math.abs(targetMs - tickMs) > 1) setSpeed(targetMs);

    // prune expired powerups
    powerUps = powerUps.filter(u => u.expires > Date.now());

    maybeSpawnPowerUp();
    updateHUD();
    draw();
  }

  function gameOver(){
    pause();
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0,0,canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 42px system-ui, sans-serif';
    ctx.textAlign='center';
    ctx.fillText('Game Over!', canvas.width/2, canvas.height/2 - 10);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Press Play to try again', canvas.width/2, canvas.height/2 + 24);
    ctx.restore();
  }

  function drawCell(p, color){
    ctx.fillStyle = color;
    ctx.fillRect(p.x*cell, p.y*cell, cell-1, cell-1);
  }

  function drawApple(p){
    // FRIENDS dots color apple
    ctx.save();
    ctx.fillStyle = '#f1da2e';
    ctx.beginPath();
    ctx.arc(p.x*cell+cell/2, p.y*cell+cell/2, cell*0.33, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
  }

  function drawObstacle(p){
    ctx.save();
    ctx.fillStyle = '#654c3c';
    ctx.fillRect(p.x*cell+3, p.y*cell+3, cell-6, cell-6);
    ctx.restore();
  }

  function drawPowerUp(u){
    ctx.save();
    let emoji = '☕';
    if (u.type==='boost') emoji = '⚡';
    if (u.type==='shield') emoji = '🛡️';
    ctx.font = `${Math.floor(cell*0.8)}px system-ui`;
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(emoji, u.x*cell+cell/2, u.y*cell+cell/2+1);
    ctx.restore();
  }

  function draw(){
    ctx.clearRect(0,0,canvas.width,canvas.height);

    // subtle grid
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    for (let i=0;i<=gridSize;i++){
      ctx.beginPath(); ctx.moveTo(i*cell,0); ctx.lineTo(i*cell, canvas.height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0,i*cell); ctx.lineTo(canvas.width, i*cell); ctx.stroke();
    }
    ctx.restore();

    // obstacles
    obstacles.forEach(drawObstacle);

    // food
    drawApple(food);

    // powerUps
    powerUps.forEach(drawPowerUp);

    // snake
    snake.forEach((s,idx)=>{
      const isHead = idx===0;
      const color = isHead ? '#13c34a' : '#10a446';
      drawCell(s, color);
      if (isHead && Date.now() < shieldUntil){
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.x*cell+cell/2, s.y*cell+cell/2, cell*0.45, 0, Math.PI*2);
        ctx.stroke();
        ctx.restore();
      }
    });
  }

  // Input
  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (['arrowup','w'].includes(k) && dir.y !== 1) pendingDir = {x:0,y:-1};
    else if (['arrowdown','s'].includes(k) && dir.y !== -1) pendingDir = {x:0,y:1};
    else if (['arrowleft','a'].includes(k) && dir.x !== 1) pendingDir = {x:-1,y:0};
    else if (['arrowright','d'].includes(k) && dir.x !== -1) pendingDir = {x:1,y:0};
  });

  // Touch controls (swipe)
  let touchStart = null;
  canvas.addEventListener('touchstart', e=>{
    const t = e.changedTouches[0];
    touchStart = {x:t.clientX, y:t.clientY};
  });
  canvas.addEventListener('touchend', e=>{
    if (!touchStart) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;
    if (Math.abs(dx) > Math.abs(dy)){
      if (dx>0 && dir.x !== -1) pendingDir = {x:1,y:0};
      if (dx<0 && dir.x !== 1) pendingDir = {x:-1,y:0};
    } else {
      if (dy>0 && dir.y !== -1) pendingDir = {x:0,y:1};
      if (dy<0 && dir.y !== 1) pendingDir = {x:0,y:-1};
    }
    touchStart = null;
  });

  // Buttons
  btnStart.addEventListener('click', () => { start(); bgm.play().catch(()=>{}); });
  btnPause.addEventListener('click', pause);
  btnReset.addEventListener('click', reset);
  btnMusic.addEventListener('click', () => {
    if (bgm.paused) bgm.play().catch(()=>{});
    else bgm.pause();
  });

  // Init
  init();

  // Expose for debugging
  window._snake = { reset, pause, start };
})();
