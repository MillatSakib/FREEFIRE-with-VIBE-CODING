const { createServer } = require('http');
const { Server } = require('socket.io');

const httpServer = createServer();
const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

const rooms = new Map();
// roomCode -> { players: Map<socketId, playerData>, bullets: [], started: bool }

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

io.on('connection', (socket) => {
  console.log('Player connected:', socket.id);

  socket.on('create_room', ({ playerName }) => {
    let code;
    do { code = generateRoomCode(); } while (rooms.has(code));

    rooms.set(code, {
      players: new Map(),
      bullets: [],
      started: false,
      hostId: socket.id
    });

    const spawnPos = { x: 0, y: 0, z: 0 };
    const player = {
      id: socket.id,
      name: playerName,
      hp: 200,
      maxHp: 200,
      x: spawnPos.x, y: spawnPos.y, z: spawnPos.z,
      rotY: 0,
      kills: 0,
      score: 0,
      ammo: 30,
      alive: true,
      isHost: true,
      color: randomColor()
    };

    rooms.get(code).players.set(socket.id, player);
    socket.join(code);
    socket.data.roomCode = code;
    socket.data.playerId = socket.id;

    socket.emit('room_created', { roomCode: code, playerId: socket.id, player });
    console.log(`Room ${code} created by ${playerName}`);
  });

  socket.on('join_room', ({ roomCode, playerName }) => {
    const code = roomCode.toUpperCase();
    const room = rooms.get(code);

    if (!room) {
      socket.emit('join_error', { message: 'Room not found! Check the code.' });
      return;
    }
    if (room.players.size >= 10) {
      socket.emit('join_error', { message: 'Room is full (max 10 players).' });
      return;
    }

    const angle = Math.random() * Math.PI * 2;
    const dist = 10 + Math.random() * 20;
    const player = {
      id: socket.id,
      name: playerName,
      hp: 200,
      maxHp: 200,
      x: Math.cos(angle) * dist, y: 0, z: Math.sin(angle) * dist,
      rotY: 0,
      kills: 0,
      score: 0,
      ammo: 30,
      alive: true,
      isHost: false,
      color: randomColor()
    };

    room.players.set(socket.id, player);
    socket.join(code);
    socket.data.roomCode = code;
    socket.data.playerId = socket.id;

    // Send existing players to new player
    const existingPlayers = Array.from(room.players.values()).filter(p => p.id !== socket.id);
    socket.emit('room_joined', { roomCode: code, playerId: socket.id, player, existingPlayers });

    // Notify others
    socket.to(code).emit('player_joined', { player });
    console.log(`${playerName} joined room ${code}`);
  });

  socket.on('player_move', (data) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room) return;
    const player = room.players.get(socket.id);
    if (!player || !player.alive) return;

    player.x = data.x;
    player.y = data.y;
    player.z = data.z;
    player.rotY = data.rotY;
    player.pitch = data.pitch;
    player.isMoving = data.isMoving;
    player.walkPhase = data.walkPhase;

    socket.to(code).emit('player_moved', {
      id: socket.id,
      x: data.x, y: data.y, z: data.z,
      rotY: data.rotY, pitch: data.pitch,
      isMoving: data.isMoving, walkPhase: data.walkPhase
    });
  });

  socket.on('player_shoot', (data) => {
    const code = socket.data.roomCode;
    if (!code) return;
    socket.to(code).emit('bullet_fired', {
      shooterId: socket.id,
      ox: data.ox, oy: data.oy, oz: data.oz,
      dx: data.dx, dy: data.dy, dz: data.dz,
      bulletId: data.bulletId
    });
  });

  socket.on('player_hit', ({ targetId, damage, bulletId }) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room) return;
    const target = room.players.get(targetId);
    if (!target || !target.alive) return;

    target.hp -= damage;
    const shooter = room.players.get(socket.id);

    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      if (shooter) {
        shooter.kills++;
        shooter.score += 200;
      }
      io.to(code).emit('player_killed', {
        victimId: targetId,
        victimName: target.name,
        killerId: socket.id,
        killerName: shooter?.name || 'Unknown'
      });
      // Check win condition
      const alivePlayers = Array.from(room.players.values()).filter(p => p.alive);
      if (alivePlayers.length === 1) {
        io.to(code).emit('game_over', { winnerId: alivePlayers[0].id, winnerName: alivePlayers[0].name });
      }
    } else {
      io.to(targetId).emit('take_damage', { damage, shooterId: socket.id, hp: target.hp });
      socket.to(code).emit('player_hp_update', { playerId: targetId, hp: target.hp });
    }
  });

  socket.on('enemy_killed', ({ score: pts }) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room) return;
    const player = room.players.get(socket.id);
    if (player) {
      player.score += pts;
      io.to(code).emit('score_update', { playerId: socket.id, score: player.score, kills: player.kills });
    }
  });

  socket.on('chat_message', ({ message }) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room) return;
    const player = room.players.get(socket.id);
    io.to(code).emit('chat_message', { name: player?.name || 'Unknown', message, id: socket.id });
  });

  socket.on('disconnect', () => {
    const code = socket.data.roomCode;
    if (!code) return;
    const room = rooms.get(code);
    if (!room) return;
    const player = room.players.get(socket.id);
    room.players.delete(socket.id);
    io.to(code).emit('player_left', { id: socket.id, name: player?.name });
    if (room.players.size === 0) {
      rooms.delete(code);
      console.log(`Room ${code} deleted (empty)`);
    }
    console.log(`${player?.name || socket.id} disconnected from ${code}`);
  });
});

function randomColor() {
  const colors = [0x2244aa, 0xaa2222, 0x22aa44, 0xaa6622, 0x8822aa, 0x22aaaa, 0xaaaa22, 0xaa2288];
  return colors[Math.floor(Math.random() * colors.length)];
}

const PORT = process.env.SOCKET_PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`🔥 FreeFire Socket.io server running on port ${PORT}`);
});
