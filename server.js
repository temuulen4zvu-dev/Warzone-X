const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

const ARENA_HALF = 28;
const PLAYER_RADIUS = 0.7;
const WIN_SCORE = 5;
const BOMB_TIMER_SEC = 35;

// CS2 MIRAGE ЗАГВАРЫН СААД БА БАРИЛГУУД (A Site, B Site, Mid, Connector)
const OBSTACLES = [
  // Mid & Window / Connector хуваах хананууд
  { x: 0, z: 4, w: 6, d: 2.5, h: 3.4, type: 'sandWall' },
  { x: 0, z: -7, w: 5, d: 2.5, h: 3.4, type: 'sandWall' },
  { x: -7, z: -1, w: 2.5, d: 7, h: 3.4, type: 'sandWall' },
  { x: 7, z: -1, w: 2.5, d: 7, h: 3.4, type: 'sandWall' },

  // A Site (Баруун дээд хэсэг: x: 16, z: -15) - Triple Box & Firebox
  { x: 16, z: -14, w: 2.4, d: 2.4, h: 2.4, type: 'crate' },
  { x: 18.4, z: -14, w: 2.2, d: 2.2, h: 1.5, type: 'crate' },
  { x: 21, z: -18, w: 2.2, d: 2.2, h: 2.0, type: 'crate' },
  { x: 12, z: -18, w: 2.5, d: 4.5, h: 3.2, type: 'sandWall' }, // Ramp хаалт

  // B Site (Зүүн дээд хэсэг: x: -16, z: -15) - Van & Pillars
  { x: -17, z: -13, w: 4.2, d: 2.2, h: 2.1, type: 'van' },
  { x: -14, z: -18, w: 2.2, d: 2.2, h: 3.5, type: 'pillar' },
  { x: -20, z: -18, w: 2.2, d: 2.2, h: 1.6, type: 'crate' },
  { x: -12, z: -11, w: 2.5, d: 4.5, h: 3.2, type: 'sandWall' }, // Apartments хаалт

  // T-Spawn & Mid хайрцагнууд
  { x: -6, z: 14, w: 2.5, d: 2.5, h: 1.8, type: 'crate' },
  { x: 6, z: 14, w: 2.5, d: 2.5, h: 1.8, type: 'crate' },
  { x: 0, z: 19, w: 4, d: 2, h: 2.4, type: 'sandWall' }
];

// A болон B Bomb Plant бүсүүд
const BOMB_SITES = [
  { name: 'A', x: 17.5, z: -16.5, radius: 3.6 },
  { name: 'B', x: -17.5, z: -16.5, radius: 3.6 }
];

const users = {};
const codeToSocket = {};
const parties = {};
const rooms = {};
let matchQueue = [];

function generate4Digit(existingMap) {
  let code;
  do {
    code = Math.floor(1000 + Math.random() * 9000).toString();
  } while (existingMap[code]);
  return code;
}

function checkCollision(x, z, r) {
  if (x - r < -ARENA_HALF || x + r > ARENA_HALF || z - r < -ARENA_HALF || z + r > ARENA_HALF) {
    return true;
  }
  for (const ob of OBSTACLES) {
    if (Math.abs(x - ob.x) < ob.w / 2 + r && Math.abs(z - ob.z) < ob.d / 2 + r) {
      return true;
    }
  }
  return false;
}

// CT (Blue) нь A/B сайт руу ойр, T (Red) нь T-Spawn хэсэгт төрнө
function getSpawnPoint(team, indexInTeam) {
  const offset = indexInTeam === 0 ? -2.2 : 2.2;
  if (team === 'blue') {
    return { x: offset, y: 0, z: -22, yaw: 0 };
  } else {
    return { x: offset, y: 0, z: 23, yaw: Math.PI };
  }
}

function clearRoomTimers(room) {
  if (room.bombInterval) {
    clearInterval(room.bombInterval);
    room.bombInterval = null;
  }
}

function resetPlayersToSpawn(room) {
  clearRoomTimers(room);
  room.bomb = {
    planted: false,
    site: null,
    x: 0,
    z: 0,
    timeLeft: BOMB_TIMER_SEC,
    carrierId: null
  };

  let blueIdx = 0;
  let redIdx = 0;
  const redIds = [];

  for (const pid of Object.keys(room.players)) {
    const p = room.players[pid];
    const sp = p.team === 'blue' ? getSpawnPoint('blue', blueIdx++) : getSpawnPoint('red', redIdx++);
    p.x = sp.x;
    p.y = 0;
    p.z = sp.z;
    p.yaw = sp.yaw;
    p.hp = 100;
    p.ammo = 30;
    p.reserveAmmo = 60;
    p.weapon = 'akr';
    p.hasBomb = false;
    if (p.team === 'red') redIds.push(pid);
  }

  // Улаан багийн (Terrorist) нэг тоглогчид C4 бомб өгөх
  if (redIds.length > 0) {
    const carrier = redIds[0];
    room.players[carrier].hasBomb = true;
    room.bomb.carrierId = carrier;
  }
}

function traceShot(startX, startY, startZ, yaw, pitch, shooter, room) {
  const step = 0.25;
  const maxDist = 70;
  const cosPitch = Math.cos(pitch);
  const dx = -Math.sin(yaw) * cosPitch * step;
  const dy = Math.sin(pitch) * step;
  const dz = -Math.cos(yaw) * cosPitch * step;

  let cx = startX, cy = startY, cz = startZ;

  for (let d = 0; d < maxDist; d += step) {
    cx += dx; cy += dy; cz += dz;

    if (cy <= 0 || checkCollision(cx, cz, 0.1)) {
      return { hitPlayer: false, isHeadshot: false, endX: cx, endY: Math.max(0, cy), endZ: cz };
    }

    for (const tid of Object.keys(room.players)) {
      if (tid === shooter.id) continue;
      const target = room.players[tid];
      if (!target || target.hp <= 0 || target.team === shooter.team) continue;

      const horizDist = Math.hypot(cx - target.x, cz - target.z);
      const targetFeetY = target.y;

      if (horizDist < 0.34 && cy >= targetFeetY + 1.56 && cy <= targetFeetY + 2.02) {
        return { hitPlayer: true, isHeadshot: true, targetId: tid, endX: cx, endY: cy, endZ: cz };
      }
      if (horizDist < PLAYER_RADIUS && cy >= targetFeetY && cy < targetFeetY + 1.56) {
        return { hitPlayer: true, isHeadshot: false, targetId: tid, endX: cx, endY: cy, endZ: cz };
      }
    }
  }
  return { hitPlayer: false, isHeadshot: false, endX: cx, endY: cy, endZ: cz };
}

function finishRoundWithWinner(room, code, winningTeam, reasonText) {
  if (room.state !== 'playing') return;
  clearRoomTimers(room);
  room.scores[winningTeam] += 1;

  if (room.scores[winningTeam] >= WIN_SCORE) {
    room.state = 'ended';
    io.to(code).emit('matchOver', {
      winningTeam,
      reasonText,
      scores: room.scores,
      players: room.players
    });
  } else {
    room.state = 'roundReset';
    const finishedRound = room.round;
    room.round += 1;

    io.to(code).emit('roundEnded', {
      winningTeam,
      reasonText,
      finishedRound,
      nextRound: room.round,
      scores: room.scores,
      players: room.players
    });

    setTimeout(() => {
      const activeRoom = rooms[code];
      if (!activeRoom) return;
      activeRoom.state = 'playing';
      resetPlayersToSpawn(activeRoom);
      io.to(code).emit('roundStarted', {
        round: activeRoom.round,
        scores: activeRoom.scores,
        players: activeRoom.players,
        bomb: activeRoom.bomb
      });
    }, 3000);
  }
}

function checkEliminationRoundEnd(room, code) {
  const allPlayers = Object.values(room.players);
  const blueAlive = allPlayers.some(p => p.team === 'blue' && p.hp > 0);
  const redAlive = allPlayers.some(p => p.team === 'red' && p.hp > 0);

  if (!blueAlive) {
    finishRoundWithWinner(room, code, 'red', 'Цэнхэр баг (CT) бүрэн устгагдлаа!');
  } else if (!redAlive && !room.bomb.planted) {
    // Бомб тавигдаагүй үед Улаан баг устбал Цэнхэр баг шууд ялна
    finishRoundWithWinner(room, code, 'blue', 'Улаан баг (T) устгагдлаа!');
  }
}

function broadcastPartyUpdate(partyId) {
  const party = parties[partyId];
  if (!party) return;
  const membersInfo = party.members
    .map(sid => users[sid])
    .filter(Boolean)
    .map(u => ({ id: u.id, code: u.playerCode, name: u.name, isLeader: u.id === party.leaderId }));
  io.to(partyId).emit('partyUpdated', { partyId, leaderId: party.leaderId, members: membersInfo });
}

function startMatchWithTeams(blueSockets, redSockets) {
  const code = generate4Digit(rooms);
  const room = {
    code,
    state: 'playing',
    round: 1,
    scores: { blue: 0, red: 0 },
    players: {},
    bomb: { planted: false, site: null, x: 0, z: 0, timeLeft: BOMB_TIMER_SEC, carrierId: null },
    bombInterval: null
  };

  blueSockets.forEach((sid, idx) => {
    const u = users[sid];
    const sp = getSpawnPoint('blue', idx);
    room.players[sid] = {
      id: sid, name: u ? u.name : 'CT', team: 'blue',
      x: sp.x, y: 0, z: sp.z, yaw: sp.yaw,
      hp: 100, ammo: 30, reserveAmmo: 60, kills: 0, weapon: 'akr', hasBomb: false
    };
  });

  redSockets.forEach((sid, idx) => {
    const u = users[sid];
    const sp = getSpawnPoint('red', idx);
    const isCarrier = idx === 0;
    room.players[sid] = {
      id: sid, name: u ? u.name : 'T', team: 'red',
      x: sp.x, y: 0, z: sp.z, yaw: sp.yaw,
      hp: 100, ammo: 30, reserveAmmo: 60, kills: 0, weapon: 'akr', hasBomb: isCarrier
    };
    if (isCarrier) room.bomb.carrierId = sid;
  });

  rooms[code] = room;
  [...blueSockets, ...redSockets].forEach(sid => {
    const s = io.sockets.sockets.get(sid);
    if (s) {
      s.join(code);
      s.roomCode = code;
    }
  });

  io.to(code).emit('gameStart', {
    obstacles: OBSTACLES,
    bombSites: BOMB_SITES,
    arenaHalf: ARENA_HALF,
    players: room.players,
    scores: room.scores,
    bomb: room.bomb,
    round: 1
  });
}

io.on('connection', (socket) => {
  const playerCode = generate4Digit(codeToSocket);
  const defaultName = `Player_${playerCode}`;
  const partyId = `party_${socket.id}`;

  users[socket.id] = { id: socket.id, playerCode, name: defaultName, partyId };
  codeToSocket[playerCode] = socket.id;
  parties[partyId] = { id: partyId, leaderId: socket.id, members: [socket.id] };
  socket.join(partyId);

  socket.emit('profileInit', { id: socket.id, playerCode, name: defaultName });
  broadcastPartyUpdate(partyId);

  socket.on('updateName', (newName) => {
    const clean = (newName || '').trim().slice(0, 14);
    if (clean && users[socket.id]) {
      users[socket.id].name = clean;
      broadcastPartyUpdate(users[socket.id].partyId);
    }
  });

  socket.on('inviteToParty', (targetCode) => {
    const sender = users[socket.id];
    const targetSid = codeToSocket[(targetCode || '').trim()];
    if (!sender || !targetSid || targetSid === socket.id) return socket.emit('lobbyToast', 'Тоглогчийн ID олдсонгүй.');
    const party = parties[sender.partyId];
    if (!party || party.members.length >= 2) return socket.emit('lobbyToast', 'Party дүүрсэн байна.');
    io.to(targetSid).emit('partyInviteReceived', { fromName: sender.name, fromCode: sender.playerCode, partyId: sender.partyId });
    socket.emit('lobbyToast', `${targetCode} руу урилга илгээлээ!`);
  });

  socket.on('acceptPartyInvite', (targetPartyId) => {
    const me = users[socket.id];
    const targetParty = parties[targetPartyId];
    if (!me || !targetParty || targetParty.members.length >= 2) return socket.emit('lobbyToast', 'Party руу нэгдэх боломжгүй.');
    const oldParty = parties[me.partyId];
    if (oldParty) {
      oldParty.members = oldParty.members.filter(id => id !== socket.id);
      socket.leave(me.partyId);
      if (oldParty.members.length === 0) delete parties[me.partyId];
    }
    me.partyId = targetPartyId;
    targetParty.members.push(socket.id);
    socket.join(targetPartyId);
    broadcastPartyUpdate(targetPartyId);
  });

  socket.on('leaveParty', () => {
    const me = users[socket.id];
    if (!me) return;
    const oldParty = parties[me.partyId];
    if (oldParty && oldParty.members.length > 1) {
      oldParty.members = oldParty.members.filter(id => id !== socket.id);
      if (oldParty.leaderId === socket.id) oldParty.leaderId = oldParty.members[0];
      socket.leave(me.partyId);
      broadcastPartyUpdate(me.partyId);
      const newPid = `party_${socket.id}`;
      me.partyId = newPid;
      parties[newPid] = { id: newPid, leaderId: socket.id, members: [socket.id] };
      socket.join(newPid);
      broadcastPartyUpdate(newPid);
    }
  });

  socket.on('startMatchmaking', () => {
    const me = users[socket.id];
    if (!me) return;
    const party = parties[me.partyId];
    if (!party || party.leaderId !== socket.id || matchQueue.some(q => q.partyId === party.id)) return;
    matchQueue.push({ partyId: party.id, members: [...party.members] });
    io.to(party.id).emit('matchmakingStatus', { searching: true });

    const teamSize = party.members.length;
    const sameSizeEntries = matchQueue.filter(q => q.members.length === teamSize);
    if (sameSizeEntries.length >= 2) {
      const teamA = sameSizeEntries[0];
      const teamB = sameSizeEntries[1];
      matchQueue = matchQueue.filter(q => q.partyId !== teamA.partyId && q.partyId !== teamB.partyId);
      io.to(teamA.partyId).emit('matchmakingStatus', { searching: false });
      io.to(teamB.partyId).emit('matchmakingStatus', { searching: false });
      startMatchWithTeams(teamA.members, teamB.members);
    }
  });

  socket.on('cancelMatchmaking', () => {
    const me = users[socket.id];
    if (!me) return;
    matchQueue = matchQueue.filter(q => q.partyId !== me.partyId);
    io.to(me.partyId).emit('matchmakingStatus', { searching: false });
  });

  socket.on('createCustomRoom', () => {
    const code = generate4Digit(rooms);
    const u = users[socket.id];
    rooms[code] = {
      code, isCustom: true, hostId: socket.id, state: 'waiting',
      lobbyPlayers: [{ id: socket.id, name: u ? u.name : 'Host', team: 'blue' }]
    };
    socket.join(code);
    socket.roomCode = code;
    socket.emit('customRoomUpdated', { code, hostId: socket.id, lobbyPlayers: rooms[code].lobbyPlayers });
  });

  socket.on('joinCustomRoom', (code) => {
    const room = rooms[(code || '').trim()];
    if (!room || !room.isCustom || room.state !== 'waiting') return socket.emit('lobbyToast', 'Custom өрөө олдсонгүй.');
    if (room.lobbyPlayers.length >= 4) return socket.emit('lobbyToast', 'Өрөө дүүрсэн байна.');
    const u = users[socket.id];
    const blueCount = room.lobbyPlayers.filter(p => p.team === 'blue').length;
    const redCount = room.lobbyPlayers.filter(p => p.team === 'red').length;
    room.lobbyPlayers.push({ id: socket.id, name: u ? u.name : 'Player', team: blueCount <= redCount ? 'blue' : 'red' });
    socket.join(room.code);
    socket.roomCode = room.code;
    io.to(room.code).emit('customRoomUpdated', { code: room.code, hostId: room.hostId, lobbyPlayers: room.lobbyPlayers });
  });

  socket.on('switchCustomTeam', () => {
    const room = rooms[socket.roomCode];
    if (!room || !room.isCustom || room.state !== 'waiting') return;
    const p = room.lobbyPlayers.find(lp => lp.id === socket.id);
    if (p) {
      p.team = p.team === 'blue' ? 'red' : 'blue';
      io.to(room.code).emit('customRoomUpdated', { code: room.code, hostId: room.hostId, lobbyPlayers: room.lobbyPlayers });
    }
  });

  socket.on('startCustomMatch', () => {
    const room = rooms[socket.roomCode];
    if (!room || !room.isCustom || room.hostId !== socket.id) return;
    const blues = room.lobbyPlayers.filter(p => p.team === 'blue').map(p => p.id);
    const reds = room.lobbyPlayers.filter(p => p.team === 'red').map(p => p.id);
    if (blues.length === 0 || reds.length === 0) return socket.emit('lobbyToast', 'Хоёр багт хоёуланд нь тоглогч байх ёстой!');
    delete rooms[room.code];
    startMatchWithTeams(blues, reds);
  });

  // ---------------- C4 BOMB PLANT & DEFUSE (CS2) ----------------
  socket.on('plantBomb', () => {
    const room = rooms[socket.roomCode];
    if (!room || room.state !== 'playing' || room.bomb.planted) return;
    const p = room.players[socket.id];
    if (!p || p.hp <= 0 || p.team !== 'red' || !p.hasBomb) return;

    // A эсвэл B сайт дотор байгаа эсэхийг шалгах
    const site = BOMB_SITES.find(s => Math.hypot(p.x - s.x, p.z - s.z) <= s.radius);
    if (!site) return;

    p.hasBomb = false;
    room.bomb = {
      planted: true,
      site: site.name,
      x: p.x,
      z: p.z,
      timeLeft: BOMB_TIMER_SEC,
      carrierId: null
    };

    io.to(room.code).emit('bombPlanted', { bomb: room.bomb });

    room.bombInterval = setInterval(() => {
      const activeRoom = rooms[socket.roomCode];
      if (!activeRoom || activeRoom.state !== 'playing' || !activeRoom.bomb.planted) {
        clearRoomTimers(room);
        return;
      }
      activeRoom.bomb.timeLeft -= 1;
      io.to(activeRoom.code).emit('bombTick', { timeLeft: activeRoom.bomb.timeLeft });

      if (activeRoom.bomb.timeLeft <= 0) {
        io.to(activeRoom.code).emit('bombExploded', { x: activeRoom.bomb.x, z: activeRoom.bomb.z });
        finishRoundWithWinner(activeRoom, socket.roomCode, 'red', `💥 ${activeRoom.bomb.site} SITE ДЭЭР БОМБ ДЭЛБЭРЛЭЭ!`);
      }
    }, 1000);
  });

  socket.on('defuseBomb', () => {
    const room = rooms[socket.roomCode];
    if (!room || room.state !== 'playing' || !room.bomb.planted) return;
    const p = room.players[socket.id];
    if (!p || p.hp <= 0 || p.team !== 'blue') return;

    // Бомбтой ойрхон (2.5м дотор) байгаа эсэхийг шалгах
    const dist = Math.hypot(p.x - room.bomb.x, p.z - room.bomb.z);
    if (dist <= 2.6) {
      io.to(room.code).emit('bombDefused');
      finishRoundWithWinner(room, socket.roomCode, 'blue', '🔧 БОМБЫГ АМЖИЛТТАЙ DEFUSE ХИЙЛЭЭ!');
    }
  });

  // ---------------- ХӨДӨЛГӨӨН БА БУУДАЛТ ----------------
  socket.on('moveUpdate', ({ x, y, z, yaw, isMoving, isSilent, weapon }) => {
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

    socket.to(room.code).emit('playerMoved', {
      id: socket.id, x: p.x, y: p.y, z: p.z, yaw: p.yaw, isMoving, isSilent, weapon: p.weapon
    });
  });

  socket.on('footstepSound', ({ x, y, z }) => {
    const room = rooms[socket.roomCode];
    if (!room || room.state !== 'playing') return;
    socket.to(room.code).emit('remoteFootstep', { id: socket.id, x, y, z });
  });

  socket.on('reloadWeapon', () => {
    const room = rooms[socket.roomCode];
    if (!room || room.state !== 'playing' || !room.players[socket.id]) return;
    const p = room.players[socket.id];
    if (p.ammo >= 30 || p.reserveAmmo <= 0) return;
    const toLoad = Math.min(30 - p.ammo, p.reserveAmmo);
    p.ammo += toLoad;
    p.reserveAmmo -= toLoad;
    socket.emit('ammoUpdated', { ammo: p.ammo, reserveAmmo: p.reserveAmmo });
  });

  socket.on('shoot', ({ pitch }) => {
    const room = rooms[socket.roomCode];
    if (!room || room.state !== 'playing' || !room.players[socket.id]) return;
    const shooter = room.players[socket.id];
    if (shooter.ammo <= 0 || shooter.hp <= 0) return;

    shooter.ammo -= 1;
    socket.emit('ammoUpdated', { ammo: shooter.ammo, reserveAmmo: shooter.reserveAmmo });

    const result = traceShot(shooter.x, shooter.y + 1.5, shooter.z, shooter.yaw, pitch || 0, shooter, room);
    io.to(room.code).emit('bulletFired', {
      shooterId: socket.id, startX: shooter.x, startY: shooter.y + 1.35, startZ: shooter.z,
      endX: result.endX, endY: result.endY, endZ: result.endZ,
      hitPlayer: result.hitPlayer, isHeadshot: result.isHeadshot
    });

    if (result.hitPlayer) {
      const target = room.players[result.targetId];
      const damage = result.isHeadshot ? 100 : 22;
      target.hp = Math.max(0, target.hp - damage);

      io.to(room.code).emit('hitIndicator', { shooterId: socket.id, targetId: target.id, damage, isHeadshot: result.isHeadshot });

      if (target.hp <= 0) {
        shooter.kills += 1;
        // Хэрэв C4 тээгч үхвэл амьд үлдсэн Т багийн гишүүнд шилжүүлнэ
        if (target.hasBomb && !room.bomb.planted) {
          target.hasBomb = false;
          const aliveTeammate = Object.values(room.players).find(pl => pl.team === 'red' && pl.hp > 0);
          if (aliveTeammate) {
            aliveTeammate.hasBomb = true;
            room.bomb.carrierId = aliveTeammate.id;
            io.to(room.code).emit('bombCarrierChanged', { carrierId: aliveTeammate.id });
          }
        }
        io.to(room.code).emit('hpUpdated', { players: room.players, scores: room.scores });
        checkEliminationRoundEnd(room, socket.roomCode);
      } else {
        io.to(room.code).emit('hpUpdated', { players: room.players, scores: room.scores });
      }
    }
  });

  socket.on('knifeAttack', () => {
    const room = rooms[socket.roomCode];
    if (!room || room.state !== 'playing' || !room.players[socket.id]) return;
    const attacker = room.players[socket.id];
    if (attacker.hp <= 0) return;

    for (const tid of Object.keys(room.players)) {
      if (tid === socket.id) continue;
      const target = room.players[tid];
      if (!target || target.hp <= 0 || target.team === attacker.team) continue;

      const dist = Math.hypot(target.x - attacker.x, target.z - attacker.z);
      if (dist <= 2.3) {
        const forwardX = -Math.sin(attacker.yaw), forwardZ = -Math.cos(attacker.yaw);
        const dot = forwardX * ((target.x - attacker.x) / (dist || 1)) + forwardZ * ((target.z - attacker.z) / (dist || 1));
        if (dot > 0.45) {
          const isBackstab = (forwardX * (-Math.sin(target.yaw)) + forwardZ * (-Math.cos(target.yaw))) > 0.5;
          const damage = isBackstab ? 100 : 55;
          target.hp = Math.max(0, target.hp - damage);
          io.to(room.code).emit('hitIndicator', { shooterId: socket.id, targetId: target.id, damage, isHeadshot: isBackstab, isKnife: true });

          if (target.hp <= 0) {
            attacker.kills += 1;
            if (target.hasBomb && !room.bomb.planted) {
              target.hasBomb = false;
              const aliveTeammate = Object.values(room.players).find(pl => pl.team === 'red' && pl.hp > 0);
              if (aliveTeammate) {
                aliveTeammate.hasBomb = true;
                room.bomb.carrierId = aliveTeammate.id;
                io.to(room.code).emit('bombCarrierChanged', { carrierId: aliveTeammate.id });
              }
            }
            io.to(room.code).emit('hpUpdated', { players: room.players, scores: room.scores });
            checkEliminationRoundEnd(room, socket.roomCode);
          } else {
            io.to(room.code).emit('hpUpdated', { players: room.players, scores: room.scores });
          }
          break;
        }
      }
    }
  });

  socket.on('disconnect', () => {
    const u = users[socket.id];
    if (u) {
      delete codeToSocket[u.playerCode];
      matchQueue = matchQueue.filter(q => q.partyId !== u.partyId);
      const p = parties[u.partyId];
      if (p) {
        p.members = p.members.filter(id => id !== socket.id);
        if (p.members.length === 0) delete parties[u.partyId];
        else {
          if (p.leaderId === socket.id) p.leaderId = p.members[0];
          broadcastPartyUpdate(u.partyId);
        }
      }
      delete users[socket.id];
    }
    const code = socket.roomCode;
    if (code && rooms[code]) {
      clearRoomTimers(rooms[code]);
      io.to(code).emit('opponentDisconnected');
      delete rooms[code];
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Warzone-X Mirage Сервер ${PORT} порт дээр ажиллаж байна.`);
});