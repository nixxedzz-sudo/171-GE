const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const minimap = document.getElementById('minimap');
const mCtx = minimap.getContext('2d');

// Elementos de UI
const mainMenu = document.getElementById('main-menu');
const controlsModal = document.getElementById('controls-modal');
const hud = document.getElementById('hud');
const btnPlay = document.getElementById('btn-play');
const btnControls = document.getElementById('btn-controls');
const btnCloseControls = document.getElementById('btn-close-controls');
const vehicleIndicator = document.getElementById('vehicle-indicator');

let gameStarted = false;

btnPlay.addEventListener('click', () => {
  gameStarted = true;
  mainMenu.classList.add('hidden');
  hud.classList.remove('hidden');
});

btnControls.addEventListener('click', () => {
  controlsModal.classList.remove('hidden');
});

btnCloseControls.addEventListener('click', () => {
  controlsModal.classList.add('hidden');
});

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
  speed: 3.5,
  walkCycle: 0,
  money: 500,
  wanted: 0,
  wantedTimer: 0,
  inVehicle: null
};

// Partículas de fumaça / marcas de pneu
const particles = [];

// Árvores e vegetação urbana para enriquecer o mapa
const trees = [
  { x: 130, y: 130, r: 26 },
  { x: 680, y: 140, r: 22 },
  { x: 680, y: 630, r: 28 },
  { x: 1230, y: 650, r: 24 },
  { x: 1890, y: 130, r: 30 },
  { x: 1890, y: 650, r: 25 },
  { x: 130, y: 980, r: 28 },
  { x: 670, y: 970, r: 22 },
  { x: 130, y: 1850, r: 30 },
  { x: 960, y: 1550, r: 26 },
  { x: 1180, y: 1750, r: 28 },
  { x: 1870, y: 1820, r: 26 },
  { x: 2200, y: 500, r: 28 },
  { x: 2200, y: 1150, r: 24 },
  { x: 2200, y: 1750, r: 30 }
];

// Prédios e Cenário Brasileiro
const buildings = [
  { x: 360, y: 360, w: 310, h: 240, color: '#c2410c', label: 'PADARIA DO ZÉ', roofColor: '#9a3412', awningColor: '#facc15' },
  { x: 1470, y: 360, w: 360, h: 270, color: '#15803d', label: 'ARENA SOCIETY DA QUEBRADA', roofColor: '#166534', isField: true },
  { x: 360, y: 1480, w: 410, h: 320, color: '#b45309', label: 'MORRO DO DENDÊ (LAJES)', roofColor: '#78350f', isFavela: true },
  { x: 1480, y: 1480, w: 310, h: 240, color: '#1e3a8a', label: 'BATALHÃO PM', roofColor: '#172554', isPoliceHQ: true },
  { x: 920, y: 420, w: 230, h: 170, color: '#be123c', label: 'ADEGA 24H', roofColor: '#881337', awningColor: '#38bdf8' }
];

// Veículos Brasileiros
const vehicles = [
  {
    id: 1,
    name: 'Gol Quadrado',
    type: 'car',
    x: 1020,
    y: 1120,
    w: 48,
    h: 26,
    angle: 0,
    speed: 0,
    maxSpeed: 7.5,
    accel: 0.22,
    color: '#cbd5e1',
    accent: '#475569',
    wheelie: 0
  },
  {
    id: 2,
    name: 'Uno c/ Escada',
    type: 'uno',
    x: 1220,
    y: 1080,
    w: 46,
    h: 25,
    angle: Math.PI / 2,
    speed: 0,
    maxSpeed: 10.5,
    accel: 0.32,
    color: '#f8fafc',
    accent: '#94a3b8',
    wheelie: 0
  },
  {
    id: 3,
    name: 'CG 160 Titan',
    type: 'moto',
    x: 1150,
    y: 1230,
    w: 34,
    h: 14,
    angle: 0,
    speed: 0,
    maxSpeed: 8.8,
    accel: 0.3,
    color: '#dc2626',
    accent: '#1e293b',
    wheelie: 0
  },
  {
    id: 4,
    name: 'Viatura PM',
    type: 'police',
    x: 1550,
    y: 1380,
    w: 52,
    h: 27,
    angle: Math.PI,
    speed: 0,
    maxSpeed: 8.4,
    accel: 0.26,
    color: '#1e293b',
    accent: '#f8fafc',
    sirenOn: false,
    wheelie: 0
  }
];

// Pedestres / NPCs
const peds = [];
const pedShirts = ['#facc15', '#38bdf8', '#f472b6', '#4ade80', '#fb923c', '#a855f7'];
const pedSkins = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524'];
for (let i = 0; i < 28; i++) {
  peds.push({
    x: 200 + Math.random() * (WORLD_SIZE - 400),
    y: 200 + Math.random() * (WORLD_SIZE - 400),
    angle: Math.random() * Math.PI * 2,
    speed: 1.1 + Math.random() * 0.6,
    shirt: pedShirts[i % pedShirts.length],
    skin: pedSkins[i % pedSkins.length],
    walkCycle: Math.random() * 10,
    timer: Math.random() * 120
  });
}

// Controles
window.addEventListener('keydown', (e) => {
  if (!gameStarted) return;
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
    player.x = v.x + Math.cos(v.angle + Math.PI / 2) * 34;
    player.y = v.y + Math.sin(v.angle + Math.PI / 2) * 34;
    player.inVehicle = null;
    vehicleIndicator.classList.add('hidden');
  } else {
    let closest = null;
    let minDist = 65;
    for (const v of vehicles) {
      const d = Math.hypot(player.x - v.x, player.y - v.y);
      if (d < minDist) {
        minDist = d;
        closest = v;
      }
    }
    if (closest) {
      player.inVehicle = closest;
      vehicleIndicator.textContent = `🚘 ${closest.name}`;
      vehicleIndicator.classList.remove('hidden');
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

function spawnExhaust(v) {
  if (Math.abs(v.speed) > 1.5 && Math.random() < 0.45) {
    const backX = v.x - Math.cos(v.angle) * (v.w / 2 + 2);
    const backY = v.y - Math.sin(v.angle) * (v.w / 2 + 2);
    particles.push({
      x: backX + (Math.random() - 0.5) * 6,
      y: backY + (Math.random() - 0.5) * 6,
      vx: -Math.cos(v.angle) * 0.6 + (Math.random() - 0.5) * 0.4,
      vy: -Math.sin(v.angle) * 0.6 + (Math.random() - 0.5) * 0.4,
      r: 3 + Math.random() * 3,
      alpha: 0.45
    });
  }
}

function update() {
  if (!gameStarted) return;

  // Decaimento de procurado
  if (player.wanted > 0) {
    player.wantedTimer--;
    if (player.wantedTimer <= 0) {
      player.wanted--;
      player.wantedTimer = 600;
      updateHUD();
    }
  }

  // Atualização de partículas
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.r += 0.18;
    pt.alpha -= 0.018;
    if (pt.alpha <= 0) particles.splice(i, 1);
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
      player.walkCycle += 0.25;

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
    } else {
      player.walkCycle = 0;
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

    spawnExhaust(v);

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
    p.walkCycle += 0.18;

    if (p.x < 50 || p.x > WORLD_SIZE - 50) p.angle = Math.PI - p.angle;
    if (p.y < 50 || p.y > WORLD_SIZE - 50) p.angle = -p.angle;

    if (player.inVehicle && Math.abs(player.inVehicle.speed) > 2.2) {
      const dist = Math.hypot(p.x - player.inVehicle.x, p.y - player.inVehicle.y);
      if (dist < 25) {
        player.money += 25;
        addWanted(1);
        peds.splice(i, 1);
      }
    }
  }
}

function drawHuman(x, y, angle, walkCycle, shirtColor, skinColor, isPlayer = false) {
  ctx.save();
  ctx.translate(x, y);

  // Sombra projetada
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(4, 5, 14, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(angle);

  const swing = Math.sin(walkCycle) * 5;

  // Braços / Mãos
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(4 + swing, -12, 4.5, 0, Math.PI * 2);
  ctx.arc(4 - swing, 12, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Ombros / Camisa
  ctx.fillStyle = shirtColor;
  ctx.beginPath();
  ctx.roundRect(-8, -12, 16, 24, 6);
  ctx.fill();
  ctx.strokeStyle = isPlayer ? '#15803d' : 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Cabeça
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(1, 0, 8, 0, Math.PI * 2);
  ctx.fill();

  // Boné ou cabelo
  ctx.fillStyle = isPlayer ? '#0f172a' : '#27272a';
  ctx.beginPath();
  ctx.arc(-1, 0, 7.5, Math.PI * 0.4, Math.PI * 1.6);
  ctx.fill();

  if (isPlayer) {
    // Aba do boné para trás
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-11, -4, 5, 8);
  }

  ctx.restore();
}

function drawVehicle(v) {
  ctx.save();
  ctx.translate(v.x, v.y);
  ctx.rotate(v.angle);

  const scale = 1 + v.wheelie * 0.28;
  ctx.scale(scale, scale);

  // Feixe de luz dos faróis
  const grad = ctx.createLinearGradient(v.w / 2, 0, v.w / 2 + 120, 0);
  grad.addColorStop(0, 'rgba(254, 249, 195, 0.32)');
  grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(v.w / 2, -v.h * 0.35);
  ctx.lineTo(v.w / 2 + 120, -v.h * 1.4);
  ctx.lineTo(v.w / 2 + 120, v.h * 1.4);
  ctx.lineTo(v.w / 2, v.h * 0.35);
  ctx.closePath();
  ctx.fill();

  // Sombra do veículo
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.roundRect(-v.w / 2 + 5, -v.h / 2 + 6, v.w, v.h, 5);
  ctx.fill();

  if (v.type === 'moto') {
    // Pneus da moto
    ctx.fillStyle = '#09090b';
    ctx.fillRect(-v.w / 2 - 2, -3, 10, 6);
    ctx.fillRect(v.w / 2 - 8, -3, 10, 6);

    // Tanque e carenagem
    ctx.fillStyle = v.color;
    ctx.beginPath();
    ctx.roundRect(-v.w / 2 + 3, -v.h / 2 + 2, v.w - 6, v.h - 4, 4);
    ctx.fill();

    // Banco
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-10, -4, 14, 8);

    // Guidão
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(7, -11);
    ctx.lineTo(7, 11);
    ctx.stroke();

    // Piloto na moto se o jogador estiver dirigindo
    if (player.inVehicle === v) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(-2, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Rodas salientes nos cantos
    ctx.fillStyle = '#09090b';
    ctx.fillRect(-v.w / 2 + 6, -v.h / 2 - 2, 10, 3);
    ctx.fillRect(v.w / 2 - 16, -v.h / 2 - 2, 10, 3);
    ctx.fillRect(-v.w / 2 + 6, v.h / 2 - 1, 10, 3);
    ctx.fillRect(v.w / 2 - 16, v.h / 2 - 1, 10, 3);

    // Retrovisores
    ctx.fillStyle = v.color;
    ctx.fillRect(4, -v.h / 2 - 3, 4, 3);
    ctx.fillRect(4, v.h / 2, 4, 3);

    // Carroceria principal com cantos arredondados
    ctx.fillStyle = v.color;
    ctx.beginPath();
    ctx.roundRect(-v.w / 2, -v.h / 2, v.w, v.h, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Para-brisa dianteiro e vidro traseiro
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(4, -v.h / 2 + 3, 9, v.h - 6, 2);
    ctx.roundRect(-v.w / 2 + 4, -v.h / 2 + 4, 6, v.h - 8, 2);
    ctx.fill();

    // Teto
    ctx.fillStyle = v.type === 'police' ? '#f8fafc' : v.color;
    ctx.fillRect(-10, -v.h / 2 + 3, 13, v.h - 6);

    // Detalhes específicos por modelo
    if (v.type === 'uno') {
      // Escada de firma no teto
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.strokeRect(-v.w / 2 - 4, -5, v.w + 8, 10);
      for (let rx = -v.w / 2 + 2; rx < v.w / 2; rx += 7) {
        ctx.beginPath();
        ctx.moveTo(rx, -5);
        ctx.lineTo(rx, 5);
        ctx.stroke();
      }
    } else if (v.type === 'police') {
      // Faixa vermelha lateral e sirene
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-4, -v.h / 2, 8, v.h);

      // Barra do giroflex
      ctx.fillStyle = '#334155';
      ctx.fillRect(-3, -8, 6, 16);

      if (v.sirenOn) {
        const blink = Math.floor(Date.now() / 110) % 2 === 0;
        ctx.fillStyle = blink ? '#3b82f6' : '#ef4444';
        ctx.shadowColor = blink ? '#3b82f6' : '#ef4444';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(0, blink ? -4 : 4, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    // Faróis dianteiros e lanternas traseiras
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(v.w / 2 - 2, -v.h / 2 + 3, 2, 5);
    ctx.fillRect(v.w / 2 - 2, v.h / 2 - 8, 2, 5);

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-v.w / 2, -v.h / 2 + 3, 2, 5);
    ctx.fillRect(-v.w / 2, v.h / 2 - 8, 2, 5);
  }

  ctx.restore();
}

function drawWorld(camX, camY) {
  ctx.save();
  ctx.translate(-camX, -camY);

  // Chão base (grama rica com textura sutil)
  ctx.fillStyle = '#365314';
  ctx.fillRect(0, 0, WORLD_SIZE, WORLD_SIZE);

  ctx.fillStyle = '#3f6212';
  for (let gx = 0; gx < WORLD_SIZE; gx += 120) {
    for (let gy = 0; gy < WORLD_SIZE; gy += 120) {
      if ((gx + gy) % 240 === 0) {
        ctx.fillRect(gx, gy, 120, 120);
      }
    }
  }

  // Ruas asfaltadas + Calçadas com meio-fio
  const roadPositions = [200, 750, 1300, 1950];
  const roadWidth = 130;
  const sidewalkPad = 16;

  // 1. Calçadas
  ctx.fillStyle = '#94a3b8';
  for (const pos of roadPositions) {
    ctx.fillRect(0, pos - sidewalkPad, WORLD_SIZE, roadWidth + sidewalkPad * 2);
    ctx.fillRect(pos - sidewalkPad, 0, roadWidth + sidewalkPad * 2, WORLD_SIZE);
  }

  // 2. Asfalto escuro
  ctx.fillStyle = '#1e293b';
  for (const pos of roadPositions) {
    ctx.fillRect(0, pos, WORLD_SIZE, roadWidth);
    ctx.fillRect(pos, 0, roadWidth, WORLD_SIZE);
  }

  // 3. Faixas amarelas centrais e faixas de pedestres
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.setLineDash([22, 22]);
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

  // Faixas de pedestre nos cruzamentos
  ctx.fillStyle = 'rgba(248, 250, 252, 0.75)';
  for (const rx of roadPositions) {
    for (const ry of roadPositions) {
      for (let s = 12; s < roadWidth - 12; s += 18) {
        ctx.fillRect(rx + s, ry - 12, 9, 10);
        ctx.fillRect(rx + s, ry + roadWidth + 2, 9, 10);
      }
    }
  }

  // Partículas de fumaça
  for (const pt of particles) {
    ctx.fillStyle = `rgba(203, 213, 225, ${pt.alpha})`;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Construções com profundidade 3D e detalhes
  for (const b of buildings) {
    // Sombra do prédio
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(b.x + 12, b.y + 14, b.w, b.h);

    // Base / Parede externa
    ctx.fillStyle = b.color;
    ctx.fillRect(b.x, b.y, b.w, b.h);

    if (b.isField) {
      // Gramado listrado do Society
      ctx.fillStyle = '#16a34a';
      for (let fx = b.x + 15; fx < b.x + b.w - 30; fx += 40) {
        ctx.fillRect(fx, b.y + 15, 20, b.h - 30);
      }
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.strokeRect(b.x + 15, b.y + 15, b.w - 30, b.h - 30);
      ctx.beginPath();
      ctx.moveTo(b.x + b.w / 2, b.y + 15);
      ctx.lineTo(b.x + b.w / 2, b.y + b.h - 15);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(b.x + b.w / 2, b.y + b.h / 2, 36, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Telhado / Laje recuada
      ctx.fillStyle = b.roofColor;
      ctx.fillRect(b.x + 14, b.y + 14, b.w - 28, b.h - 28);

      // Textura de telhas ou laje
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.lineWidth = 2;
      for (let ty = b.y + 24; ty < b.y + b.h - 20; ty += 16) {
        ctx.beginPath();
        ctx.moveTo(b.x + 14, ty);
        ctx.lineTo(b.x + b.w - 14, ty);
        ctx.stroke();
      }

      if (b.awningColor) {
        // Toldo listrado na frente do comércio
        ctx.fillStyle = b.awningColor;
        ctx.fillRect(b.x + 20, b.y + b.h - 8, b.w - 40, 12);
      }

      if (b.isFavela) {
        // Duas caixas d'água azuis e mureta na laje
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.arc(b.x + 65, b.y + 65, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#0369a1';
        ctx.beginPath();
        ctx.arc(b.x + 120, b.y + 58, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      if (b.isPoliceHQ) {
        // Heliponto no teto do Batalhão
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(b.x + b.w / 2, b.y + b.h / 2, 46, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Placa estilizada do local
    ctx.font = 'bold 13px sans-serif';
    const textWidth = ctx.measureText(b.label).width;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(b.x + b.w / 2 - textWidth / 2 - 10, b.y + b.h / 2 - 13, textWidth + 20, 24, 6);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 4);
  }

  // Pedestres
  for (const p of peds) {
    drawHuman(p.x, p.y, p.angle, p.walkCycle, p.shirt, p.skin, false);
  }

  // Veículos
  for (const v of vehicles) {
    drawVehicle(v);
  }

  // Jogador (se estiver a pé)
  if (!player.inVehicle) {
    drawHuman(player.x, player.y, player.angle, player.walkCycle, '#facc15', '#d99b66', true);
  }

  // Árvores (copas por cima para dar profundidade)
  for (const t of trees) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.arc(t.x + 8, t.y + 10, t.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(t.x - 5, t.y - 5, t.r * 0.65, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawMinimap() {
  mCtx.clearRect(0, 0, minimap.width, minimap.height);
  const scale = minimap.width / WORLD_SIZE;

  mCtx.fillStyle = '#0f172a';
  mCtx.fillRect(0, 0, minimap.width, minimap.height);

  // Ruas no minimapa
  mCtx.fillStyle = '#334155';
  const roadPositions = [200, 750, 1300, 1950];
  const roadWidth = 130;
  for (const pos of roadPositions) {
    mCtx.fillRect(0, pos * scale, minimap.width, roadWidth * scale);
    mCtx.fillRect(pos * scale, 0, roadWidth * scale, minimap.height);
  }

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
  if (gameStarted) {
    drawMinimap();
  }

  requestAnimationFrame(loop);
}

updateHUD();
loop();
