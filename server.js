'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const os = require('node:os');
const { spawn } = require('node:child_process');

const Engine = require('./public/js/engine.js');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const WS_MAGIC = '258EAFA5-E914-47D6-95CA-C5AB0DC85B11';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.ogg': 'audio/ogg',
  '.oga': 'audio/ogg',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg'
};

// --- Optional Public Internet Tunnel (via built-in OpenSSH -> localhost.run) ---
const publicTunnel = {
  status: 'idle', // 'idle' | 'starting' | 'ready' | 'error'
  url: null,
  error: null,
  proc: null
};

function startPublicTunnel() {
  if (publicTunnel.status === 'ready' && publicTunnel.url) {
    return Promise.resolve({ status: 'ready', url: publicTunnel.url });
  }
  if (publicTunnel.status === 'starting' && publicTunnel.proc) {
    return new Promise((resolve) => {
      const check = setInterval(() => {
        if (publicTunnel.status !== 'starting') {
          clearInterval(check);
          resolve({ status: publicTunnel.status, url: publicTunnel.url, error: publicTunnel.error });
        }
      }, 250);
    });
  }

  publicTunnel.status = 'starting';
  publicTunnel.url = null;
  publicTunnel.error = null;

  return new Promise((resolve) => {
    let settled = false;
    let proc;
    try {
      proc = spawn('ssh', [
        '-T',
        '-o', 'StrictHostKeyChecking=accept-new',
        '-o', 'BatchMode=yes',
        '-o', 'ServerAliveInterval=30',
        '-o', 'ConnectTimeout=12',
        '-R', `80:127.0.0.1:${PORT}`,
        'nokey@localhost.run'
      ], { stdio: ['pipe', 'pipe', 'pipe'] });
    } catch (err) {
      publicTunnel.status = 'error';
      publicTunnel.error = 'أداة SSH غير متاحة لإنشاء رابط عام.';
      resolve({ status: 'error', error: publicTunnel.error });
      return;
    }

    publicTunnel.proc = proc;

    const handleChunk = (buf) => {
      const text = buf.toString('utf8');
      const matches = text.match(/https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:lhr\.life|localhost\.run)/gi);
      if (matches) {
        const candidate = matches.find((u) => !/^https:\/\/admin\.localhost\.run$/i.test(u));
        if (candidate) {
          publicTunnel.status = 'ready';
          publicTunnel.url = candidate;
          if (!settled) {
            settled = true;
            resolve({ status: 'ready', url: publicTunnel.url });
          }
        }
      }
    };

    proc.stdout.on('data', handleChunk);
    proc.stderr.on('data', handleChunk);

    proc.on('error', () => {
      publicTunnel.status = 'error';
      publicTunnel.error = 'تعذر تشغيل النفق العام.';
      if (!settled) {
        settled = true;
        resolve({ status: 'error', error: publicTunnel.error });
      }
    });

    proc.on('exit', () => {
      publicTunnel.proc = null;
      if (publicTunnel.status !== 'ready') {
        publicTunnel.status = 'error';
        publicTunnel.error = 'تعذر الاتصال بخدمة الرابط العام — تأكد من توفر الإنترنت.';
      } else {
        publicTunnel.status = 'idle';
        publicTunnel.url = null;
      }
      if (!settled) {
        settled = true;
        resolve({ status: 'error', error: publicTunnel.error });
      }
    });

    const timeout = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve({ status: publicTunnel.status, url: publicTunnel.url, error: publicTunnel.error || 'جاري إنشاء الرابط...' });
      }
    }, 10000);
    if (timeout.unref) timeout.unref();
  });
}

// --- Minimal RFC 6455 WebSocket Frame Codec ---
function encodeWsFrame(text, opcode = 0x1) {
  const payload = Buffer.from(text, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | opcode;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function attachWsClient(socket, onMessage, onClose) {
  let buffer = Buffer.alloc(0);
  let closed = false;
  let fragChunks = [];

  // Periodic WebSocket Ping keeps connections alive across cloud reverse proxies (Render/Koyeb/Cloudflare)
  const pingTimer = setInterval(() => {
    if (closed || socket.destroyed) {
      clearInterval(pingTimer);
      return;
    }
    try {
      socket.write(encodeWsFrame('', 0x9));
    } catch (_) {}
  }, 25000);
  if (pingTimer.unref) pingTimer.unref();

  const client = {
    id: crypto.randomUUID(),
    send(obj) {
      if (closed || socket.destroyed) return;
      try {
        socket.write(encodeWsFrame(JSON.stringify(obj)));
      } catch (_) {}
    },
    close() {
      if (closed) return;
      closed = true;
      clearInterval(pingTimer);
      try {
        socket.write(encodeWsFrame('', 0x8));
      } catch (_) {}
      socket.destroy();
    }
  };

  socket.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length >= 2) {
      const b0 = buffer[0];
      const b1 = buffer[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (buffer.length < 4) break;
        payloadLen = buffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (buffer.length < 10) break;
        const bigLen = buffer.readBigUInt64BE(2);
        payloadLen = Number(bigLen);
        offset = 10;
      }

      const maskLen = masked ? 4 : 0;
      if (buffer.length < offset + maskLen + payloadLen) break;

      let payload = buffer.subarray(offset + maskLen, offset + maskLen + payloadLen);
      if (masked) {
        const mask = buffer.subarray(offset, offset + 4);
        const unmasked = Buffer.alloc(payloadLen);
        for (let i = 0; i < payloadLen; i++) {
          unmasked[i] = payload[i] ^ mask[i % 4];
        }
        payload = unmasked;
      }

      buffer = buffer.subarray(offset + maskLen + payloadLen);

      if (opcode === 0x8) {
        closed = true;
        clearInterval(pingTimer);
        socket.end();
        onClose(client);
        return;
      }
      if (opcode === 0x9) {
        try {
          socket.write(encodeWsFrame(payload.toString('utf8'), 0xa));
        } catch (_) {}
        continue;
      }
      if (opcode === 0xa) continue;

      if (opcode === 0x1 || opcode === 0x0) {
        fragChunks.push(payload);
        if (fin) {
          const fullText = Buffer.concat(fragChunks).toString('utf8');
          fragChunks = [];
          try {
            const parsed = JSON.parse(fullText);
            onMessage(client, parsed);
          } catch (_) {
            client.send({ type: 'ERROR', message: 'رسالة غير صالحة.' });
          }
        }
      }
    }
  });

  socket.on('close', () => {
    clearInterval(pingTimer);
    if (!closed) {
      closed = true;
      onClose(client);
    }
  });

  socket.on('error', () => {
    clearInterval(pingTimer);
    if (!closed) {
      closed = true;
      onClose(client);
    }
  });

  return client;
}

// --- Room Management ---
const rooms = new Map();
const clientMeta = new Map();

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function getRoomSnapshot(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    started: !!room.gameState,
    settings: room.settings,
    publicUrl: publicTunnel.status === 'ready' ? publicTunnel.url : null,
    members: room.members.map((m) => ({
      id: m.id,
      name: m.name,
      isBot: m.isBot,
      connected: m.isBot || !!m.client
    }))
  };
}

function broadcastRoom(room) {
  const lobby = getRoomSnapshot(room);
  room.members.forEach((m) => {
    if (!m.client) return;
    m.client.send({
      type: 'ROOM_UPDATE',
      room: lobby,
      youId: m.id
    });
    if (room.gameState) {
      m.client.send({
        type: 'GAME_STATE',
        state: Engine.sanitizeForPlayer(room.gameState, m.id)
      });
    }
  });
}

function clearRoomTimers(room) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  if (room.peekTimer) {
    clearTimeout(room.peekTimer);
    room.peekTimer = null;
  }
  if (room.tablePeekTimer) {
    clearTimeout(room.tablePeekTimer);
    room.tablePeekTimer = null;
  }
  if (room.turnTimer) {
    clearTimeout(room.turnTimer);
    room.turnTimer = null;
  }
  if (room.pauseTimer) {
    clearTimeout(room.pauseTimer);
    room.pauseTimer = null;
  }
  if (room.voteTimer) {
    clearTimeout(room.voteTimer);
    room.voteTimer = null;
  }
  if (room.mesaharatyTimer) {
    clearTimeout(room.mesaharatyTimer);
    room.mesaharatyTimer = null;
  }
  if (room.playerPeekTimers && room.playerPeekTimers.length) {
    room.playerPeekTimers.forEach((t) => clearTimeout(t));
    room.playerPeekTimers = [];
  }
}

function humanDelay(minMs, maxMs) {
  return minMs + Math.floor(Math.random() * (maxMs - minMs));
}

function scheduleOnlineAutomation(room) {
  clearRoomTimers(room);
  const st = room.gameState;
  if (!st) return;

  // Global Pause active -> only schedule the 120s expiry check
  if (st.pauseState) {
    const left = Math.max(100, st.pauseState.expiresAt - Date.now());
    room.pauseTimer = setTimeout(() => {
      if (room.gameState && room.gameState.pauseState) {
        Engine.handlePauseTimeout(room.gameState);
        broadcastRoom(room);
        scheduleOnlineAutomation(room);
      }
    }, left);
    return;
  }

  if (st.phase === 'MULTIPLIER_VOTE' && st.multiplierVote) {
    const left = Math.max(150, st.multiplierVote.expiresAt - Date.now());
    room.voteTimer = setTimeout(() => {
      if (room.gameState && room.gameState.phase === 'MULTIPLIER_VOTE') {
        Engine.resolveMultiplierVote(room.gameState);
        broadcastRoom(room);
        scheduleOnlineAutomation(room);
      }
    }, left);
    return;
  }

  if (st.tablePeek && st.phase !== 'ACTION_PENDING') {
    const left = Math.max(250, st.tablePeek.expiresAt - Date.now());
    room.tablePeekTimer = setTimeout(() => {
      if (room.gameState && room.gameState.tablePeek) {
        room.gameState.tablePeek = null;
        broadcastRoom(room);
      }
    }, left);
  }

  if (st.phase === 'INITIAL_PEEK') {
    room.playerPeekTimers = [];
    st.players.forEach((p) => {
      if (!p.isBot && !p.peekReady && p.peekExpiresAt) {
        const left = Math.max(50, p.peekExpiresAt - Date.now());
        const pt = setTimeout(() => {
          if (room.gameState && room.gameState.phase === 'INITIAL_PEEK') {
            Engine.applyAction(room.gameState, p.id, { type: 'CONFIRM_PEEK' });
            broadcastRoom(room);
            scheduleOnlineAutomation(room);
          }
        }, left);
        room.playerPeekTimers.push(pt);
      }
    });

    room.peekTimer = setTimeout(() => {
      if (room.gameState && room.gameState.phase === 'INITIAL_PEEK') {
        Engine.forceStartAfterPeek(room.gameState);
        broadcastRoom(room);
        scheduleOnlineAutomation(room);
      }
    }, 20000);
    return;
  }

  if (st.phase === 'ROUND_END' || st.phase === 'MATCH_END') return;

  if (st.phase === 'MESAHARATY_CHALLENGE' && st.mesaharatyWindow) {
    const left = Math.max(150, st.mesaharatyWindow.expiresAt - Date.now());
    room.mesaharatyTimer = setTimeout(() => {
      if (room.gameState && room.gameState.phase === 'MESAHARATY_CHALLENGE') {
        Engine.resolveMesaharatyTimeout(room.gameState);
        broadcastRoom(room);
        scheduleOnlineAutomation(room);
      }
    }, left);

    const thiefBot = st.players.find((b) => b.isBot && Engine.computeBotAction(st, b.id)?.type === 'COUNTER_MESAHARATY_THIEF');
    if (thiefBot) {
      room.botTimer = setTimeout(() => {
        if (!room.gameState || room.gameState.phase !== 'MESAHARATY_CHALLENGE') return;
        const act = Engine.computeBotAction(room.gameState, thiefBot.id);
        if (act && act.type === 'COUNTER_MESAHARATY_THIEF') {
          Engine.applyAction(room.gameState, thiefBot.id, act);
          broadcastRoom(room);
          scheduleOnlineAutomation(room);
        }
      }, humanDelay(2300, 3600));
    }
    return;
  }

  if (st.turnExpiresAt) {
    const left = Math.max(100, st.turnExpiresAt - Date.now());
    room.turnTimer = setTimeout(() => {
      if (room.gameState && !room.gameState.pauseState) {
        Engine.handleTurnTimeout(room.gameState);
        broadcastRoom(room);
        scheduleOnlineAutomation(room);
      }
    }, left);
  }

  const bots = st.players.filter((p) => p.isBot);
  if (bots.length === 0) return;

  const active = st.players[st.currentPlayerIndex];
  // Basra belongs exclusively to the active player whose turn it is in TURN_START
  if (active && active.isBot && st.phase === 'TURN_START' && st.basraWindow && !st.basraWindow.resolved) {
    const act = Engine.computeBotAction(st, active.id);
    if (act && act.type === 'ATTEMPT_BASRA') {
      room.botTimer = setTimeout(() => {
        const nextAct = Engine.computeBotAction(room.gameState, active.id);
        if (nextAct) {
          Engine.applyAction(room.gameState, active.id, nextAct);
          broadcastRoom(room);
          scheduleOnlineAutomation(room);
        }
      }, humanDelay(1400, 2100));
      return;
    }
  }

  if (active && active.isBot) {
    let delay;
    if (st.phase === 'TURN_START') {
      const basraOpen = st.basraWindow && !st.basraWindow.resolved;
      delay = basraOpen ? humanDelay(3200, 4100) : humanDelay(1600, 2500);
    } else if (st.phase === 'DRAWN_DECISION' || st.phase === 'DRAWN_SWAP_REVEAL') {
      delay = humanDelay(1450, 2200);
    } else {
      delay = humanDelay(1500, 2250);
    }

    room.botTimer = setTimeout(() => {
      const act = Engine.computeBotAction(room.gameState, active.id);
      if (act) {
        Engine.applyAction(room.gameState, active.id, act);
        broadcastRoom(room);
        scheduleOnlineAutomation(room);
      }
    }, delay);
  }
}

function pickRoomSettings(msg) {
  return {
    includeRamadan: msg.includeRamadan !== false,
    enableDrinks: msg.enableDrinks !== false,
    venue: msg.venue || 'ahwa',
    totalRounds: Number(msg.totalRounds) === 3 ? 3 : 5,
    botCount: Math.max(0, Math.min(5, Number(msg.botCount) || 0)),
    lastRoundMode: ['normal', 'double', 'quad', 'blind_double', 'blind_quad'].includes(msg.lastRoundMode) ? msg.lastRoundMode : 'blind_double',
    enableKoozDouble: msg.enableKoozDouble !== false,
    mesaharatyMode: msg.mesaharatyMode === 'hard' ? 'hard' : 'free',
    mesaharatyPlacement: msg.mesaharatyPlacement === 'random' ? 'random' : 'late60',
    thiefMode: msg.thiefMode === 'active' ? 'active' : 'disabled',
    allowThiefCancelMesaharaty: msg.allowThiefCancelMesaharaty === true,
    thiefCancelWindowMs: msg.thiefCancelWindowMs === 0 ? 0 : (Number(msg.thiefCancelWindowMs) || 10000),
    cannonDuration: msg.cannonDuration === '5s' ? '5s' : 'permanent',
    tieRule: msg.tieRule === 'strict' ? 'strict' : 'friendly',
    protectSkrewCaller: msg.protectSkrewCaller !== false,
    basraMode: msg.basraMode === 'anytime' ? 'anytime' : 'active_turn',
    turnDurationMs: [15000, 20000, 30000].includes(Number(msg.turnDurationMs)) ? Number(msg.turnDurationMs) : 30000
  };
}

function handleClientMessage(client, msg) {
  if (!msg || !msg.type) return;

  if (msg.type === 'CREATE_ROOM') {
    const name = String(msg.playerName || 'اللاعب 1').trim().slice(0, 18) || 'اللاعب 1';
    const code = generateRoomCode();
    const playerId = msg.playerId || `u_${crypto.randomBytes(4).toString('hex')}`;
    const room = {
      code,
      hostId: playerId,
      settings: pickRoomSettings(msg),
      members: [{ id: playerId, name, isBot: false, client }],
      gameState: null,
      botTimer: null,
      peekTimer: null,
      tablePeekTimer: null,
      turnTimer: null,
      pauseTimer: null,
      voteTimer: null
    };
    rooms.set(code, room);
    clientMeta.set(client.id, { roomCode: code, playerId });
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'JOIN_ROOM') {
    const code = String(msg.roomCode || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      client.send({ type: 'ERROR', message: 'كود الغرفة غير موجود' });
      return;
    }
    const name = String(msg.playerName || 'لاعب').trim().slice(0, 18) || 'لاعب';
    const reqId = msg.playerId;
    const existing = reqId ? room.members.find((m) => m.id === reqId && !m.isBot) : null;

    if (existing) {
      existing.client = client;
      existing.name = name;
      clientMeta.set(client.id, { roomCode: code, playerId: existing.id });
      broadcastRoom(room);
      return;
    }

    if (room.gameState) {
      client.send({ type: 'ERROR', message: 'المباراة بدأت بالفعل' });
      return;
    }

    if (room.members.length >= 6) {
      client.send({ type: 'ERROR', message: 'الغرفة ممتلئة' });
      return;
    }

    const playerId = reqId || `u_${crypto.randomBytes(4).toString('hex')}`;
    room.members.push({ id: playerId, name, isBot: false, client });
    clientMeta.set(client.id, { roomCode: code, playerId });
    broadcastRoom(room);
    return;
  }

  const meta = clientMeta.get(client.id);
  if (!meta) return;
  const room = rooms.get(meta.roomCode);
  if (!room) return;

  if (msg.type === 'UPDATE_SETTINGS') {
    if (meta.playerId !== room.hostId || room.gameState) return;
    room.settings = pickRoomSettings({ ...room.settings, ...msg });
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'START_GAME') {
    if (meta.playerId !== room.hostId) {
      client.send({ type: 'ERROR', message: 'صاحب الغرفة فقط يبدأ' });
      return;
    }
    const humans = room.members.filter((m) => !m.isBot);
    const botNames = ['كريم', 'طارق', 'بندق', 'زغلول', 'رمضان'];
    const totalBots = Math.min(6 - humans.length, room.settings.botCount);
    const bots = [];
    for (let i = 0; i < totalBots; i++) {
      bots.push({
        id: `bot_${i + 1}`,
        name: botNames[i],
        isBot: true,
        client: null
      });
    }
    const allPlayers = humans.concat(bots);
    if (allPlayers.length < 2) {
      client.send({ type: 'ERROR', message: 'تحتاج لاعبين على الأقل' });
      return;
    }
    room.members = allPlayers;
    room.gameState = Engine.createGame({
      ...room.settings,
      players: allPlayers.map((p) => ({ id: p.id, name: p.name, isBot: p.isBot })),
      isOffline: false
    });
    broadcastRoom(room);
    scheduleOnlineAutomation(room);
    return;
  }

  if (msg.type === 'GAME_ACTION') {
    if (!room.gameState) return;
    const res = Engine.applyAction(room.gameState, meta.playerId, msg.action);
    if (!res.ok) {
      client.send({ type: 'ERROR', message: res.error });
      return;
    }
    broadcastRoom(room);
    scheduleOnlineAutomation(room);
  }
}

function handleClientDisconnect(client) {
  const meta = clientMeta.get(client.id);
  clientMeta.delete(client.id);
  if (!meta) return;
  const room = rooms.get(meta.roomCode);
  if (!room) return;
  const member = room.members.find((m) => m.id === meta.playerId);
  if (member) {
    member.client = null;
  }
  const anyConnected = room.members.some((m) => !m.isBot && m.client);
  if (!anyConnected) {
    clearRoomTimers(room);
    const cleanupTimer = setTimeout(() => {
      const r = rooms.get(room.code);
      if (r && !r.members.some((m) => !m.isBot && m.client)) {
        clearRoomTimers(r);
        rooms.delete(room.code);
      }
    }, 120000);
    if (cleanupTimer.unref) cleanupTimer.unref();
  } else {
    broadcastRoom(room);
  }
}

// --- Static HTTP Server + Health + Tunnel API ---
const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/healthz' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size }));
    return;
  }

  if (urlPath === '/api/tunnel/status' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ status: publicTunnel.status, url: publicTunnel.url, error: publicTunnel.error }));
    return;
  }

  if (urlPath === '/api/tunnel/start' && req.method === 'POST') {
    const result = await startPublicTunnel();
    if (result.status === 'ready') {
      rooms.forEach((room) => broadcastRoom(room));
    }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(result));
    return;
  }

  let relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  relPath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(PUBLIC_DIR, relPath);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(fullPath, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    const isMedia = ext === '.ogg' || ext === '.oga' || ext === '.wav' || ext === '.mp3';
    const range = req.headers.range;

    if (range && st.size > 0) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (m) {
        const start = m[1] ? parseInt(m[1], 10) : 0;
        const end = m[2] ? Math.min(st.size - 1, parseInt(m[2], 10)) : st.size - 1;
        if (start <= end && start < st.size) {
          res.writeHead(206, {
            'Content-Range': `bytes ${start}-${end}/${st.size}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': (end - start) + 1,
            'Content-Type': mime,
            'Cache-Control': isMedia ? 'public, max-age=86400' : 'no-cache, no-store, must-revalidate'
          });
          fs.createReadStream(fullPath, { start, end }).pipe(res);
          return;
        }
      }
    }

    res.writeHead(200, {
      'Accept-Ranges': 'bytes',
      'Content-Length': st.size,
      'Content-Type': mime,
      'Cache-Control': isMedia ? 'public, max-age=86400' : 'no-cache, no-store, must-revalidate'
    });
    fs.createReadStream(fullPath).pipe(res);
  });
});

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key || req.headers.upgrade?.toLowerCase() !== 'websocket') {
    socket.destroy();
    return;
  }
  const accept = crypto.createHash('sha1').update(key + WS_MAGIC).digest('base64');
  const headers = [
    'HTTP/1.1 101 Switching Protocols',
    'Upgrade: websocket',
    'Connection: Upgrade',
    `Sec-WebSocket-Accept: ${accept}`,
    '',
    ''
  ].join('\r\n');
  socket.write(headers);
  attachWsClient(socket, handleClientMessage, handleClientDisconnect);
});

function getLocalIps() {
  const ips = [];
  const nets = os.networkInterfaces();
  Object.values(nets).forEach((list) => {
    (list || []).forEach((iface) => {
      if (iface.family === 'IPv4' && !iface.internal) ips.push(iface.address);
    });
  });
  return ips;
}

if (require.main === module) {
  server.listen(PORT, '0.0.0.0', async () => {
    console.log(`\n🌙 لعبة سكرو تعمل الآن!`);
    console.log(`   على جهازك:   http://localhost:${PORT}`);
    getLocalIps().forEach((ip) => {
      console.log(`   على الواي فاي: http://${ip}:${PORT}`);
    });
    if (process.argv.includes('--public')) {
      console.log('   جاري إنشاء رابط إنترنت عام...');
      const t = await startPublicTunnel();
      if (t.url) console.log(`   رابط الإنترنت العام: ${t.url}`);
      else console.log(`   تعذر الرابط العام: ${t.error}`);
    }
    console.log('');
  });
}

module.exports = { server, rooms, clearRoomTimers };
