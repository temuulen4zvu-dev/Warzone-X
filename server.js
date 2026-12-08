const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

const ARENA_HALF = 24;
const PLAYER_RADIUS = 0.7;
const WIN_SCORE = 5;

const OBSTACLES = [
  { x: 0, z: 0, w: 4, d: 4, h: 3.5, type: 'pillar' },
  { x: -10, z: -8, w: 5, d: 2, h: 2.5, type: 'wall' },
  { x: 10, z: 8, w: 5, d: 2, h: 2.5, type: 'wall' },
  { x: -10, z: 8, w: 2, d: 5, h: 2.5, type: 'wall' },
  { x: 10, z: -8, w: 2, d: 5, h: 2.5, type: 'wall' },
  { x: -5, z: 14, w: 2.5, d: 2.5, h: 2, type: 'crate' },
  { x: 5, z: -14, w: 2.5, d: 2.5, h: 2, type: 'crate' },
  { x: -16, z: 0, w: 2.5, d: 2.5, h: 2, type: 'crate' },
  { x: 16, z: 0, w: 2.5, d: 2.5, h: 2, type: 'crate' }
];

const rooms = {};

function generateRoomCode() {
  let code;
  do {
    code = Math.floor(1000 + Math.random() * 9000).toString();
  } while (rooms[code]);
  return code;
}

function checkCollision(x, z, r) {
  if (x - r < -ARENA_HALF || x + r > ARENA_HALF || z - r < -ARENA_HALF || z + r > ARENA_HALF) {
    return true;
  }
  for (const ob of OBSTACLES) {
    const halfW = ob.w / 2 + r;
    const halfD = ob.d / 2 + r;
    if (Math.abs(x - ob.x) < halfW && Math.abs(z - ob.z) < halfD) {
      return true;
    }
  }
  return false;
}

// 30 сумтай 2 магазин (30 / 60) болон 100 HP-тэйгээр анхны цэг дээр тавих
function resetPlayersToSpawn(room) {
  const host = room.players[room.hostId];
  const guest = room.players[room.guestId];

  if (host) {
    host.x = -18;
    host.y = 0;
    host.z = -18;
    host.yaw = -Math.PI * 0.75;
    host.hp = 100;
    host.ammo = 30;
    host.reserveAmmo = 60;
    host.weapon = 'akr';
  }

  if (guest) {
    guest.x = 18;
    guest.y = 0;
    guest.z = 18;
    guest.yaw = Math.PI * 0.25;
    guest.hp = 100;
    guest.ammo = 30;
    guest.reserveAmmo = 60;
    guest.weapon = 'akr';
  }
}

// 3D Сумны чиглэл ба Толгой (Headshot) оносон эсэхийг шалгах
function traceShot(startX, startY, startZ, yaw, pitch, shooterId, room) {
  const step = 0.25;
  const maxDist = 65;

  const cosPitch = Math.cos(pitch);
  const dx = -Math.sin(yaw) * cosPitch * step;
  const dy = Math.sin(pitch) * step;
  const dz = -Math.cos(yaw) * cosPitch * step;

  let cx = startX;
  let cy = startY;
  let cz = startZ;

  const targetId = shooterId === room.hostId ? room.guestId : room.hostId;
  const target = room.players[targetId];

  for (let d = 0; d < maxDist; d += step) {
    cx += dx;
    cy += dy;
    cz += dz;

    if (cy <= 0 || checkCollision(cx, cz, 0.1)) {
      return { hitPlayer: false, isHeadshot: false, endX: cx, endY: Math.max(0, cy), endZ: cz };
    }

    if (target) {
      const horizDist = Math.hypot(cx - target.x, cz - target.z);
      const targetFeetY = target.y;

      // Толгойн хэсэг (өндөр: 1.56 - 2.02 метр)
      if (horizDist < 0.34 && cy >= targetFeetY + 1.56 && cy <= targetFeetY + 2.02) {
        return { hitPlayer: true, isHeadshot: true, targetId, endX: cx, endY: cy, endZ: cz };
      }

      // Их биеийн хэсэг (өндөр: 0.0 - 1.56 метр)
      if (horizDist < PLAYER_RADIUS && cy >= targetFeetY && cy < targetFeetY + 1.56) {
        return { hitPlayer: true, isHeadshot: false, targetId, endX: cx, endY: cy, endZ: cz };
      }
    }
  }
  return { hitPlayer: false, isHeadshot: false, endX: cx, endY: cy, endZ: cz };
}

// Ялалт ба дараагийн раунд руу шилжих нэгдсэн функц
function handlePlayerEliminated(room, code, killer, victim) {
  killer.kills += 1;

  if (killer.kills >= WIN_SCORE) {
    room.state = 'ended';
    io.to(room.code).emit('matchOver', {
      winnerId: killer.id,
      players: room.players
    });
  } else {
    room.state = 'roundReset';
    const finishedRound = room.round;
    room.round += 1;

    io.to(room.code).emit('roundEnded', {
      winnerId: killer.id,
      finishedRound,
      nextRound: room.round,
      players: room.players
    });

    setTimeout(() => {
      const activeRoom = rooms[code];
      if (!activeRoom) return;
      activeRoom.state = 'playing';
      resetPlayersToSpawn(activeRoom);
      io.to(activeRoom.code).emit('roundStarted', {
        round: activeRoom.round,
        players: activeRoom.players
      });
    }, 2500);
  }
}

io.on('connection', (socket) => {
  socket.on('createRoom', () => {
    const code = generateRoomCode();
    rooms[code] = {
      code,
      hostId: socket.id,
      guestId: null,
      state: 'waiting',
      round: 1,
      players: {}
    };
    socket.join(code);
    socket.roomCode = code;
    socket.emit('roomCreated', { code });
  });

  socket.on('joinRoom', (code) => {
    const room = rooms[code];
    if (!room) return socket.emit('errorMsg', 'Ийм кодтой өрөө олдсонгүй.');
    if (room.guestId) return socket.emit('errorMsg', 'Өрөө дүүрсэн байна.');

    room.guestId = socket.id;
    room.state = 'playing';
    room.round = 1;
    room.players = {
      [room.hostId]: {
        id: room.hostId, role: 'host', x: -18, y: 0, z: -18, yaw: -Math.PI * 0.75,
        hp: 100, ammo: 30, reserveAmmo: 60, kills: 0, weapon: 'akr', color: '#2563eb'
      },
      [room.guestId]: {
        id: room.guestId, role: 'guest', x: 18, y: 0, z: 18, yaw: Math.PI * 0.25,
        hp: 100, ammo: 30, reserveAmmo: 60, kills: 0, weapon: 'akr', color: '#d97706'
      }
    };

    socket.join(code);
    socket.roomCode = code;

    io.to(room.code).emit('gameStart', {
      obstacles: OBSTACLES,
      arenaHalf: ARENA_HALF,
      players: room.players,
      round: room.round,
      winScore: WIN_SCORE
    });
  });

  socket.on('moveUpdate', ({ x, y, z, yaw, isMoving, weapon }) => {
    const room = rooms[socket.roomCode];
    if (!room || room.state !== 'playing' || !room.players[socket.id]) return;

    const p = room.players[socket.id];
    if (!checkCollision(x, z, PLAYER_RADIUS)) {
      p.x = x;
      p.z = z;
    }
    p.y = Math.max(0, Math.min(3, y));
    p.yaw = yaw;
    if (weapon) p.weapon = weapon;

    socket.to(room.code).emit('opponentMoved', {
      id: socket.id,
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: p.yaw,
      isMoving,
      weapon: p.weapon
    });
  });

  // Сум цэнэглэх (30 сумтай магазин)
  socket.on('reloadWeapon', () => {
    const room = rooms[socket.roomCode];
    if (!room || room.state !== 'playing' || !room.players[socket.id]) return;

    const p = room.players[socket.id];
    if (p.ammo >= 30 || p.reserveAmmo <= 0) return;

    const needed = 30 - p.ammo;
    const toLoad = Math.min(needed, p.reserveAmmo);
    p.ammo += toLoad;
    p.reserveAmmo -= toLoad;

    socket.emit('ammoUpdated', { ammo: p.ammo, reserveAmmo: p.reserveAmmo });
  });

  // AKR буугаар буудах
  socket.on('shoot', ({ pitch }) => {
    const room = rooms[socket.roomCode];
    if (!room || room.state !== 'playing' || !room.players[socket.id]) return;

    const shooter = room.players[socket.id];
    if (shooter.ammo <= 0) return;

    shooter.ammo -= 1;
    socket.emit('ammoUpdated', { ammo: shooter.ammo, reserveAmmo: shooter.reserveAmmo });

    const startY = shooter.y + 1.5;
    const result = traceShot(shooter.x, startY, shooter.z, shooter.yaw, pitch || 0, socket.id, room);

    io.to(room.code).emit('bulletFired', {
      shooterId: socket.id,
      startX: shooter.x,
      startY: shooter.y + 1.35,
      startZ: shooter.z,
      endX: result.endX,
      endY: result.endY,
      endZ: result.endZ,
      hitPlayer: result.hitPlayer,
      isHeadshot: result.isHeadshot
    });

    if (result.hitPlayer) {
      const target = room.players[result.targetId];
      const damage = result.isHeadshot ? 100 : 20;
      target.hp = Math.max(0, target.hp - damage);

      io.to(room.code).emit('hitIndicator', {
        shooterId: socket.id,
        targetId: target.id,
        damage,
        isHeadshot: result.isHeadshot
      });

      if (target.hp <= 0) {
        handlePlayerEliminated(room, socket.roomCode, shooter, target);
      } else {
        io.to(room.code).emit('hpUpdated', { players: room.players });
      }
    }
  });

  // Butterfly хутгаар зүсэх (Melee Attack)
  socket.on('knifeAttack', () => {
    const room = rooms[socket.roomCode];
    if (!room || room.state !== 'playing' || !room.players[socket.id]) return;

    const attacker = room.players[socket.id];
    const targetId = socket.id === room.hostId ? room.guestId : room.hostId;
    const target = room.players[targetId];
    if (!target) return;

    const dist = Math.hypot(target.x - attacker.x, target.z - attacker.z);
    if (dist <= 2.3) {
      const forwardX = -Math.sin(attacker.yaw);
      const forwardZ = -Math.cos(attacker.yaw);
      const toTargetX = (target.x - attacker.x) / (dist || 1);
      const toTargetZ = (target.z - attacker.z) / (dist || 1);
      const dot = forwardX * toTargetX + forwardZ * toTargetZ;

      if (dot > 0.45) {
        const targetForwardX = -Math.sin(target.yaw);
        const targetForwardZ = -Math.cos(target.yaw);
        const isBackstab = (forwardX * targetForwardX + forwardZ * targetForwardZ) > 0.5;
        const damage = isBackstab ? 100 : 55;

        target.hp = Math.max(0, target.hp - damage);
        io.to(room.code).emit('hitIndicator', {
          shooterId: socket.id,
          targetId: target.id,
          damage,
          isHeadshot: isBackstab,
          isKnife: true
        });

        if (target.hp <= 0) {
          handlePlayerEliminated(room, socket.roomCode, attacker, target);
        } else {
          io.to(room.code).emit('hpUpdated', { players: room.players });
        }
      }
    }
  });

  socket.on('playAgain', () => {
    const room = rooms[socket.roomCode];
    if (!room || !room.hostId || !room.guestId) return;
    room.state = 'playing';
    room.round = 1;

    room.players[room.hostId].kills = 0;
    room.players[room.guestId].kills = 0;
    resetPlayersToSpawn(room);

    io.to(room.code).emit('gameStart', {
      obstacles: OBSTACLES,
      arenaHalf: ARENA_HALF,
      players: room.players,
      round: room.round,
      winScore: WIN_SCORE
    });
  });

  socket.on('disconnect', () => {
    const code = socket.roomCode;
    if (code && rooms[code]) {
      io.to(code).emit('opponentDisconnected');
      delete rooms[code];
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`3D FPS Сервер ${PORT} порт дээр ажиллаж байна: http://localhost:${PORT}`);
});