const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const minimap = document.getElementById('minimap');
const mCtx = minimap.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// Estado do Jogo
const WORLD_SIZE = 2400;
const keys = {};
const stations = [
  'Funk da Quebrada FM',
  'Sertanejo Raiz 98.5',
  'Pagode do Churrasco',
  'Rap Nacional SP',
  'Rádio Desligada'
];
let currentStation = 0;

const player = {
  x: 1100,
  y: 1150,
  radius: 14,
  angle: 0,
  speed: 3.4,
  money: 500,
  wanted: 0,
  wantedTimer: 0,
  inVehicle: null
};

// Prédios e Cenário Brasileiro
const buildings = [
  { x: 300, y: 300, w: 320, h: 240, color: '#b45309', label: 'PADARIA DO ZÉ', roofColor: '#92400e' },
  { x: 1450, y: 280, w: 380, h: 280, color: '#15803d', label: 'ARENA SOCIETY DA QUEBRADA', roofColor: '#166534', isField: true },
  { x: 320, y: 1450, w: 420, h: 320, color: '#9a3412', label: 'MORRO DO DENDÊ (LAJES)', roofColor: '#7c2d12', isFavela: true },
  { x: 1480, y: 1450, w: 300, h: 240, color: '#1d4ed8', label: 'BATALHÃO PM', roofColor: '#1e3a8a' },
  { x: 880, y: 420, w: 220, h: 160, color: '#be123c', label: 'ADEGA 24H', roofColor: '#9f1239' }
];

// Veículos Brasileiros
const vehicles = [
  {
    id: 1,
    name: 'Gol Quadrado',
    type: 'car',
    x: 1020,
    y: 1120,
    w: 44,
    h: 24,
    angle: 0,
    speed: 0,
    maxSpeed: 7.5,
    accel: 0.22,
    color: '#e2e8f0',
    wheelie: 0
  },
  {
    id: 2,
    name: 'Uno c/ Escada',
    type: 'uno',
    x: 1220,
    y: 1080,
    w: 42,
    h: 23,
    angle: Math.PI / 2,
    speed: 0,
    maxSpeed: 10.5, // O mais rápido do jogo
    accel: 0.32,
    color: '#ffffff',
    wheelie: 0
  },
  {
    id: 3,
    name: 'CG 160 Titan',
    type: 'moto',
    x: 1150,
    y: 1230,
    w: 30,
    h: 12,
    angle: 0,
    speed: 0,
    maxSpeed: 8.8,
    accel: 0.3,
    color: '#dc2626',
    wheelie: 0
  },
  {
    id: 4,
    name: 'Viatura PM',
    type: 'police',
    x: 1550,
    y: 1360,
    w: 48,
    h: 25,
    angle: Math.PI,
    speed: 0,
    maxSpeed: 8.4,
    accel: 0.26,
    color: '#1e293b',
    sirenOn: false,
    wheelie: 0
  }
];

// Pedestres / NPCs
const peds = [];
const pedColors = ['#facc15', '#38bdf8', '#f472b6', '#4ade80', '#fb923c'];
for (let i = 0; i < 28; i++) {
  peds.push({
    x: 200 + Math.random() * (WORLD_SIZE - 400),
    y: 200 + Math.random() * (WORLD_SIZE - 400),
    angle: Math.random() * Math.PI * 2,
    speed: 1.1 + Math.random() * 0.6,
    color: pedColors[i % pedColors.length],
    timer: Math.random() * 120
  });
}

// Controles
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;

  if (e.code === 'KeyF') {
    toggleVehicle();
  }
  if (e.code === 'KeyR') {
    currentStation = (currentStation + 1) % stations.length;
    document.getElementById('radio-station').textContent = stations[currentStation];
  }
  if (e.code === 'KeyE' && player.inVehicle) {
    if (player.inVehicle.type === 'police') {
      player.inVehicle.sirenOn = !player.inVehicle.sirenOn;
    }
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

function toggleVehicle() {
  if (player.inVehicle) {
    const v = player.inVehicle;
    player.x = v.x + Math.cos(v.angle + Math.PI / 2) * 32;
    player.y = v.y + Math.sin(v.angle + Math.PI / 2) * 32;
    player.inVehicle = null;
  } else {
    let closest = null;
    let minDist = 60;
    for (const v of vehicles) {
      const d = Math.hypot(player.x - v.x, player.y - v.y);
      if (d < minDist) {
        minDist = d;
        closest = v;
      }
    }
    if (closest) {
      player.inVehicle = closest;
      if (closest.type === 'police') {
        addWanted(1);
      }
    }
  }
}

function addWanted(stars) {
  player.wanted = Math.min(5, player.wanted + stars);
  player.wantedTimer = 600;
  updateHUD();
}

function updateHUD() {
  const filled = '★'.repeat(player.wanted);
  const empty = '☆'.repeat(5 - player.wanted);
  document.getElementById('stars').textContent = filled + empty;
  document.getElementById('money').textContent = player.money;
}

function rectCircleCollide(cx, cy, r, rx, ry, rw, rh) {
  const testX = Math.max(rx, Math.min(cx, rx + rw));
  const testY = Math.max(ry, Math.min(cy, ry + rh));
  const distX = cx - testX;
  const distY = cy - testY;
  return (distX * distX + distY * distY) <= r * r;
}

function update() {
  // Decaimento de procurado
  if (player.wanted > 0) {
    player.wantedTimer--;
    if (player.wantedTimer <= 0) {
      player.wanted--;
      player.wantedTimer = 600;
      updateHUD();
    }
  }

  // Atualização do Jogador (A pé ou no Veículo)
  if (!player.inVehicle) {
    let vx = 0;
    let vy = 0;
    if (keys['KeyW'] || keys['ArrowUp']) vy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) vy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) vx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) vx += 1;

    if (vx !== 0 || vy !== 0) {
      const len = Math.hypot(vx, vy);
      vx = (vx / len) * player.speed;
      vy = (vy / len) * player.speed;
      player.angle = Math.atan2(vy, vx);

      let nextX = Math.max(20, Math.min(WORLD_SIZE - 20, player.x + vx));
      let nextY = Math.max(20, Math.min(WORLD_SIZE - 20, player.y + vy));

      let blocked = false;
      for (const b of buildings) {
        if (!b.isField && rectCircleCollide(nextX, nextY, player.radius, b.x, b.y, b.w, b.h)) {
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        player.x = nextX;
        player.y = nextY;
      }
    }
  } else {
    const v = player.inVehicle;
    const up = keys['KeyW'] || keys['ArrowUp'];
    const down = keys['KeyS'] || keys['ArrowDown'];
    const left = keys['KeyA'] || keys['ArrowLeft'];
    const right = keys['KeyD'] || keys['ArrowRight'];
    const space = keys['Space'];

    if (up) v.speed += v.accel;
    else if (down) v.speed -= v.accel * 0.8;
    else v.speed *= 0.96;

    // Grau de Moto
    if (v.type === 'moto' && space && Math.abs(v.speed) > 2.5) {
      v.wheelie = Math.min(1, v.wheelie + 0.08);
    } else {
      v.wheelie = Math.max(0, v.wheelie - 0.1);
      if (space && v.type !== 'moto') {
        v.speed *= 0.88;
      }
    }

    v.speed = Math.max(-v.maxSpeed * 0.4, Math.min(v.maxSpeed, v.speed));

    if (Math.abs(v.speed) > 0.2) {
      const turnSpeed = 0.048 * (v.speed > 0 ? 1 : -1);
      if (left) v.angle -= turnSpeed;
      if (right) v.angle += turnSpeed;
    }
  }

  // Física de todos os veículos + IA da Polícia
  for (const v of vehicles) {
    // Se for viatura e o jogador estiver procurado
    if (v.type === 'police' && player.inVehicle !== v && player.wanted > 0) {
      v.sirenOn = true;
      const targetX = player.inVehicle ? player.inVehicle.x : player.x;
      const targetY = player.inVehicle ? player.inVehicle.y : player.y;
      const desiredAngle = Math.atan2(targetY - v.y, targetX - v.x);
      let diff = desiredAngle - v.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      v.angle += Math.sign(diff) * Math.min(Math.abs(diff), 0.045);
      v.speed = Math.min(v.maxSpeed * 0.9, v.speed + v.accel * 0.8);
    } else if (player.inVehicle !== v) {
      v.speed *= 0.94;
    }

    const nextX = v.x + Math.cos(v.angle) * v.speed;
    const nextY = v.y + Math.sin(v.angle) * v.speed;

    let hit = false;
    for (const b of buildings) {
      if (!b.isField && rectCircleCollide(nextX, nextY, 18, b.x, b.y, b.w, b.h)) {
        hit = true;
        break;
      }
    }

    if (!hit && nextX > 30 && nextX < WORLD_SIZE - 30 && nextY > 30 && nextY < WORLD_SIZE - 30) {
      v.x = nextX;
      v.y = nextY;
    } else {
      v.speed = -v.speed * 0.4;
    }

    if (player.inVehicle === v) {
      player.x = v.x;
      player.y = v.y;
    }
  }

  // Atualização de Pedestres
  for (let i = peds.length - 1; i >= 0; i--) {
    const p = peds[i];
    p.timer--;
    if (p.timer <= 0) {
      p.angle += (Math.random() - 0.5) * 2;
      p.timer = 60 + Math.random() * 120;
    }
    p.x += Math.cos(p.angle) * p.speed;
    p.y += Math.sin(p.angle) * p.speed;

    if (p.x < 50 || p.x > WORLD_SIZE - 50) p.angle = Math.PI - p.angle;
    if (p.y < 50 || p.y > WORLD_SIZE - 50) p.angle = -p.angle;

    // Atropelamento
    if (player.inVehicle && Math.abs(player.inVehicle.speed) > 2.2) {
      const dist = Math.hypot(p.x - player.inVehicle.x, p.y - player.inVehicle.y);
      if (dist < 24) {
        player.money += 25;
        addWanted(1);
        peds.splice(i, 1);
      }
    }
  }
}

function drawWorld(camX, camY) {
  ctx.save();
  ctx.translate(-camX, -camY);

  // Chão base (grama / terra)
  ctx.fillStyle = '#3f6212';
  ctx.fillRect(0, 0, WORLD_SIZE, WORLD_SIZE);

  // Ruas asfaltadas (Grade)
  ctx.fillStyle = '#334155';
  const roadPositions = [200, 750, 1300, 1950];
  const roadWidth = 130;

  for (const pos of roadPositions) {
    ctx.fillRect(0, pos, WORLD_SIZE, roadWidth);
    ctx.fillRect(pos, 0, roadWidth, WORLD_SIZE);
  }

  // Faixas amarelas nas ruas
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.setLineDash([20, 20]);
  for (const pos of roadPositions) {
    ctx.beginPath();
    ctx.moveTo(0, pos + roadWidth / 2);
    ctx.lineTo(WORLD_SIZE, pos + roadWidth / 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pos + roadWidth / 2, 0);
    ctx.lineTo(pos + roadWidth / 2, WORLD_SIZE);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Construções
  for (const b of buildings) {
    ctx.fillStyle = b.color;
    ctx.fillRect(b.x, b.y, b.w, b.h);

    if (b.isField) {
      // Campo de futebol society
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.strokeRect(b.x + 15, b.y + 15, b.w - 30, b.h - 30);
      ctx.beginPath();
      ctx.moveTo(b.x + b.w / 2, b.y + 15);
      ctx.lineTo(b.x + b.w / 2, b.y + b.h - 15);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(b.x + b.w / 2, b.y + b.h / 2, 35, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Telhado / Laje
      ctx.fillStyle = b.roofColor;
      ctx.fillRect(b.x + 12, b.y + 12, b.w - 24, b.h - 24);

      if (b.isFavela) {
        // Caixa d'água azul típica na laje
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.arc(b.x + 60, b.y + 60, 22, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Placa / Nome do local
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
  }

  // Pedestres
  for (const p of peds) {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Veículos
  for (const v of vehicles) {
    ctx.save();
    ctx.translate(v.x, v.y);
    ctx.rotate(v.angle);

    // Escala se estiver dando grau
    const scale = 1 + v.wheelie * 0.25;
    ctx.scale(scale, scale);

    // Sombra
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(-v.w / 2 + 4, -v.h / 2 + 4, v.w, v.h);

    // Carroceria
    ctx.fillStyle = v.color;
    ctx.fillRect(-v.w / 2, -v.h / 2, v.w, v.h);

    // Detalhes específicos
    if (v.type === 'uno') {
      // Escada no teto do Uno!
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.strokeRect(-v.w / 2 - 4, -5, v.w + 8, 10);
    } else if (v.type === 'police') {
      // Faixas e giroflex
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-5, -v.h / 2, 10, v.h);
      if (v.sirenOn && Math.floor(Date.now() / 120) % 2 === 0) {
        ctx.fillStyle = '#3b82f6';
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (v.type === 'moto') {
      // Guidão
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(6, -10);
      ctx.lineTo(6, 10);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Jogador (se estiver a pé)
  if (!player.inVehicle) {
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);

    // Camisa do Brasil / Estilo quebrada
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Boné pra trás
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(-4, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  ctx.restore();
}

function drawMinimap() {
  mCtx.clearRect(0, 0, minimap.width, minimap.height);
  const scale = minimap.width / WORLD_SIZE;

  mCtx.fillStyle = '#1e293b';
  mCtx.fillRect(0, 0, minimap.width, minimap.height);

  // Prédios no minimapa
  mCtx.fillStyle = '#64748b';
  for (const b of buildings) {
    mCtx.fillRect(b.x * scale, b.y * scale, b.w * scale, b.h * scale);
  }

  // Veículos no minimapa
  for (const v of vehicles) {
    mCtx.fillStyle = v.type === 'police' ? '#3b82f6' : '#f8fafc';
    mCtx.fillRect(v.x * scale - 2, v.y * scale - 2, 4, 4);
  }

  // Jogador no minimapa
  mCtx.fillStyle = '#22c55e';
  mCtx.beginPath();
  mCtx.arc(player.x * scale, player.y * scale, 4, 0, Math.PI * 2);
  mCtx.fill();
}

function loop() {
  update();

  const camX = Math.max(0, Math.min(WORLD_SIZE - canvas.width, player.x - canvas.width / 2));
  const camY = Math.max(0, Math.min(WORLD_SIZE - canvas.height, player.y - canvas.height / 2));

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawWorld(camX, camY);
  drawMinimap();

  requestAnimationFrame(loop);
}

updateHUD();
loop();
