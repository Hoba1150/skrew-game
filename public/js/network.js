(function (globalScope) {
  'use strict';

  const Engine = globalScope.SkrewEngine;
  const ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' }
  ];

  function getSavedPlayerId() {
    let id = localStorage.getItem('skrew_player_id');
    if (!id) {
      id = 'u_' + Math.random().toString(36).slice(2, 10);
      localStorage.setItem('skrew_player_id', id);
    }
    return id;
  }

  function humanDelay(minMs, maxMs) {
    return minMs + Math.floor(Math.random() * (maxMs - minMs));
  }

  function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  class SkrewClient {
    constructor(handlers) {
      this.handlers = handlers || {};
      this.mode = null; // 'offline' | 'online' | 'p2p-host' | 'p2p-guest'
      this.youId = getSavedPlayerId();
      this.localState = null;
      this.localTimers = [];
      this.ws = null;
      this.room = null;
      this.serverUrl = '';
      this.peer = null;
      this.p2pConn = null;
      this.p2pRoom = null;
      this._hasWsServer = null;
    }

    clearLocalTimers() {
      this.localTimers.forEach((t) => clearTimeout(t));
      this.localTimers = [];
    }

    destroy() {
      this.clearLocalTimers();
      if (this.ws) {
        try { this.ws.close(); } catch (_) {}
        this.ws = null;
      }
      if (this.p2pConn) {
        try { this.p2pConn.close(); } catch (_) {}
        this.p2pConn = null;
      }
      if (this.p2pRoom) {
        this.p2pRoom.members.forEach((m) => {
          if (m.conn) {
            try { m.conn.close(); } catch (_) {}
          }
        });
        this.p2pRoom = null;
      }
      if (this.peer) {
        try { this.peer.destroy(); } catch (_) {}
        this.peer = null;
      }
      this.localState = null;
      this.room = null;
      this.mode = null;
    }

    // --- OFFLINE MODE ---
    startOffline(config) {
      this.destroy();
      this.mode = 'offline';
      this.youId = 'human_1';

      const botNames = ['كريم', 'طارق', 'بندق', 'زغلول', 'رمضان'];
      const botCount = Math.max(1, Math.min(5, Number(config.botCount) || 3));
      const players = [{ id: this.youId, name: config.playerName || 'أنت', isBot: false }];
      for (let i = 0; i < botCount; i++) {
        players.push({
          id: `bot_${i + 1}`,
          name: botNames[i],
          isBot: true,
          difficulty: config.botDifficulty || 'medium'
        });
      }

      this.localState = Engine.createGame({
        players,
        includeRamadan: config.includeRamadan !== false,
        venue: config.venue || 'ahwa',
        totalRounds: 5,
        botDifficulty: config.botDifficulty || 'medium',
        peekDurationMs: 5000,
        turnDurationMs: 20000,
        pauseBankMs: 120000
      });

      this.emitLocalState();
    }

    emitLocalState() {
      if (!this.localState) return;
      const sanitized = Engine.sanitizeForPlayer(this.localState, this.youId);
      if (this.handlers.onGameState) this.handlers.onGameState(sanitized);
      this.scheduleStateTimers(this.localState, () => this.emitLocalState(), false);
    }

    scheduleStateTimers(st, onMutate, isMultiHuman) {
      this.clearLocalTimers();
      if (!st) return;

      // Global Pause -> freeze turn/peek/bot timers and watch 120s bank expiry
      if (st.pauseState) {
        const left = Math.max(100, st.pauseState.expiresAt - Date.now());
        const pt = setTimeout(() => {
          if (st.pauseState) {
            Engine.handlePauseTimeout(st);
            onMutate();
          }
        }, left);
        this.localTimers.push(pt);
        return;
      }

      if (st.phase === 'MULTIPLIER_VOTE' && st.multiplierVote) {
        const left = Math.max(150, st.multiplierVote.expiresAt - Date.now());
        const vt = setTimeout(() => {
          if (st.phase === 'MULTIPLIER_VOTE') {
            Engine.resolveMultiplierVote(st);
            onMutate();
          }
        }, left);
        this.localTimers.push(vt);
        return;
      }

      if (st.phase === 'INITIAL_PEEK') {
        st.players.forEach((p) => {
          if (!p.isBot && !p.peekReady && p.peekExpiresAt) {
            const left = Math.max(50, p.peekExpiresAt - Date.now());
            const t = setTimeout(() => {
              if (st.phase === 'INITIAL_PEEK') {
                Engine.applyAction(st, p.id, { type: 'CONFIRM_PEEK' });
                onMutate();
              }
            }, left);
            this.localTimers.push(t);
          }
        });
        if (isMultiHuman) {
          const forceT = setTimeout(() => {
            if (st.phase === 'INITIAL_PEEK') {
              Engine.forceStartAfterPeek(st);
              onMutate();
            }
          }, 20000);
          this.localTimers.push(forceT);
        }
        return;
      }

      if (st.tablePeek && st.phase !== 'ACTION_PENDING') {
        const left = Math.max(200, st.tablePeek.expiresAt - Date.now());
        const peekTimer = setTimeout(() => {
          if (st.tablePeek) {
            st.tablePeek = null;
            if (!isMultiHuman && this.handlers.onGameState) {
              this.handlers.onGameState(Engine.sanitizeForPlayer(st, this.youId));
            } else if (isMultiHuman) {
              onMutate(true);
            }
          }
        }, left);
        this.localTimers.push(peekTimer);
      }

      if (st.phase === 'ROUND_END' || st.phase === 'MATCH_END') return;

      if (st.phase === 'MESAHARATY_CHALLENGE' && st.mesaharatyWindow) {
        const left = Math.max(150, st.mesaharatyWindow.expiresAt - Date.now());
        const mt = setTimeout(() => {
          if (st.phase === 'MESAHARATY_CHALLENGE') {
            Engine.resolveMesaharatyTimeout(st);
            onMutate();
          }
        }, left);
        this.localTimers.push(mt);

        const thiefBot = st.players.find((b) => b.isBot && Engine.computeBotAction(st, b.id)?.type === 'COUNTER_MESAHARATY_THIEF');
        if (thiefBot) {
          const bt = setTimeout(() => {
            if (st.phase !== 'MESAHARATY_CHALLENGE') return;
            const act = Engine.computeBotAction(st, thiefBot.id);
            if (act && act.type === 'COUNTER_MESAHARATY_THIEF') {
              Engine.applyAction(st, thiefBot.id, act);
              onMutate();
            }
          }, humanDelay(2400, 3600));
          this.localTimers.push(bt);
        }
        return;
      }

      if (st.turnExpiresAt) {
        const left = Math.max(100, st.turnExpiresAt - Date.now());
        const turnT = setTimeout(() => {
          if (!st.pauseState) {
            Engine.handleTurnTimeout(st);
            onMutate();
          }
        }, left);
        this.localTimers.push(turnT);
      }

      const active = st.players[st.currentPlayerIndex];

      // Basra belongs exclusively to the active player whose turn it is in TURN_START
      if (active && active.isBot && st.phase === 'TURN_START' && st.basraWindow && !st.basraWindow.resolved) {
        const act = Engine.computeBotAction(st, active.id);
        if (act && act.type === 'ATTEMPT_BASRA') {
          const t = setTimeout(() => {
            const nextAct = Engine.computeBotAction(st, active.id);
            if (nextAct) {
              Engine.applyAction(st, active.id, nextAct);
              onMutate();
            }
          }, humanDelay(1400, 2100));
          this.localTimers.push(t);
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
        } else if (st.phase === 'ACTION_PENDING') {
          delay = humanDelay(1500, 2250);
        } else {
          delay = 1400;
        }

        const t = setTimeout(() => {
          const act = Engine.computeBotAction(st, active.id);
          if (act) {
            Engine.applyAction(st, active.id, act);
            onMutate();
          }
        }, delay);
        this.localTimers.push(t);
      }
    }

    // --- TRANSPORT DETECTION (Local Node WebSocket vs Serverless WebRTC P2P) ---
    async shouldUseWebSocket(customServerUrl) {
      if ((customServerUrl || '').trim()) return true;
      if (this._hasWsServer !== null) return this._hasWsServer;
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 1100) : null;
      try {
        const resp = await fetch('/healthz', { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
        if (resp.ok) {
          const data = await resp.json();
          this._hasWsServer = !!(data && data.ok);
          return this._hasWsServer;
        }
      } catch (_) {} finally {
        if (timer) clearTimeout(timer);
      }
      this._hasWsServer = false;
      return false;
    }

    // --- ONLINE MODE (WebSocket) ---
    resolveWsUrl(customUrl) {
      const clean = (customUrl || '').trim();
      if (!clean) {
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        return `${proto}//${window.location.host}`;
      }
      if (clean.startsWith('ws://') || clean.startsWith('wss://')) return clean;
      if (clean.startsWith('https://')) return 'wss://' + clean.slice(8).replace(/\/+$/, '');
      if (clean.startsWith('http://')) return 'ws://' + clean.slice(7).replace(/\/+$/, '');
      return 'wss://' + clean.replace(/\/+$/, '');
    }

    connectOnline(customServerUrl, onOpenCallback) {
      const targetWs = this.resolveWsUrl(customServerUrl);
      if (this.ws && this.ws.readyState === WebSocket.OPEN && this.serverUrl === targetWs) {
        if (onOpenCallback) onOpenCallback();
        return;
      }
      this.destroy();
      this.mode = 'online';
      this.serverUrl = targetWs;
      this.youId = getSavedPlayerId();

      let ws;
      try {
        ws = new WebSocket(targetWs);
      } catch (_) {
        if (this.handlers.onError) this.handlers.onError('رابط السيرفر غير صحيح.');
        return;
      }
      this.ws = ws;

      ws.onopen = () => {
        if (onOpenCallback) onOpenCallback();
      };

      ws.onmessage = (evt) => {
        let msg;
        try { msg = JSON.parse(evt.data); } catch (_) { return; }
        this.handleIncomingNetworkMsg(msg);
      };

      ws.onerror = () => {
        if (this.handlers.onError) {
          this.handlers.onError('تعذر الاتصال بسيرفر الأونلاين.');
        }
      };

      ws.onclose = () => {
        if (this.mode === 'online' && this.handlers.onDisconnect) {
          this.handlers.onDisconnect();
        }
      };
    }

    handleIncomingNetworkMsg(msg) {
      if (!msg || !msg.type) return;
      if (msg.type === 'ERROR') {
        if (this.handlers.onError) this.handlers.onError(msg.message);
      } else if (msg.type === 'ROOM_UPDATE') {
        this.room = msg.room;
        if (msg.youId) this.youId = msg.youId;
        if (this.handlers.onRoomUpdate) this.handlers.onRoomUpdate(msg.room, this.youId);
      } else if (msg.type === 'GAME_STATE') {
        if (this.handlers.onGameState) this.handlers.onGameState(msg.state);
      }
    }

    // --- ONLINE MODE (WebRTC P2P via PeerJS for Static/Vercel Hosting) ---
    sanitizeP2pRoom() {
      const r = this.p2pRoom;
      return {
        code: r.code,
        hostId: r.hostId,
        started: !!r.gameState,
        settings: r.settings,
        publicUrl: null,
        members: r.members.map((m) => ({
          id: m.id,
          name: m.name,
          isBot: !!m.isBot,
          connected: m.isBot ? true : (m.id === this.youId || !!(m.conn && m.conn.open))
        }))
      };
    }

    broadcastP2pRoom(skipReschedule = false) {
      const r = this.p2pRoom;
      if (!r) return;
      const summary = this.sanitizeP2pRoom();
      this.room = summary;
      if (this.handlers.onRoomUpdate) this.handlers.onRoomUpdate(summary, this.youId);

      r.members.forEach((m) => {
        if (!m.isBot && m.id !== this.youId && m.conn && m.conn.open) {
          m.conn.send({ type: 'ROOM_UPDATE', room: summary, youId: m.id });
        }
      });

      if (r.gameState) {
        const hostState = Engine.sanitizeForPlayer(r.gameState, this.youId);
        if (this.handlers.onGameState) this.handlers.onGameState(hostState);
        r.members.forEach((m) => {
          if (!m.isBot && m.id !== this.youId && m.conn && m.conn.open) {
            m.conn.send({ type: 'GAME_STATE', state: Engine.sanitizeForPlayer(r.gameState, m.id) });
          }
        });
        if (!skipReschedule) {
          this.scheduleStateTimers(r.gameState, (skip) => this.broadcastP2pRoom(!!skip), true);
        }
      }
    }

    createP2pRoom(opts) {
      if (typeof globalScope.Peer !== 'function') {
        if (this.handlers.onError) this.handlers.onError('مكتبة الاتصال المباشر غير محمّلة.');
        return;
      }
      this.destroy();
      this.mode = 'p2p-host';
      this.youId = getSavedPlayerId();

      const code = generateRoomCode();
      const name = String(opts.playerName || 'المضيف').trim().slice(0, 18) || 'المضيف';
      this.p2pRoom = {
        code,
        hostId: this.youId,
        members: [{ id: this.youId, name, isBot: false, conn: null }],
        settings: {
          includeRamadan: opts.includeRamadan !== false,
          venue: opts.venue || 'ahwa',
          botCount: Math.max(0, Math.min(5, Number(opts.botCount) || 0))
        },
        gameState: null
      };

      const peer = new globalScope.Peer(`skrew-room-${code}`, { config: { iceServers: ICE_SERVERS } });
      this.peer = peer;

      peer.on('open', () => {
        if (this.mode === 'p2p-host') this.broadcastP2pRoom();
      });

      peer.on('connection', (conn) => {
        conn.on('data', (msg) => this.handleP2pHostMessage(conn, msg));
        conn.on('close', () => {
          if (!this.p2pRoom) return;
          const m = this.p2pRoom.members.find((x) => x.conn === conn);
          if (m) m.conn = null;
          this.broadcastP2pRoom(true);
        });
      });

      peer.on('error', () => {
        if (this.handlers.onError) {
          this.handlers.onError('تعذر فتح غرفة الإنترنت المباشرة، تأكد من اتصالك وأعد المحاولة.');
        }
      });
    }

    handleP2pHostMessage(conn, msg) {
      const r = this.p2pRoom;
      if (!r || !msg || !msg.type) return;

      if (msg.type === 'JOIN_ROOM') {
        const playerId = String(msg.playerId || `u_${Math.random().toString(36).slice(2, 8)}`);
        const playerName = String(msg.playerName || 'لاعب').trim().slice(0, 18) || 'لاعب';
        const existing = r.members.find((m) => m.id === playerId);
        if (r.gameState && !existing) {
          conn.send({ type: 'ERROR', message: 'المباراة بدأت بالفعل.' });
          return;
        }
        if (existing) {
          existing.conn = conn;
          existing.name = playerName;
        } else {
          if (r.members.length >= 6) {
            conn.send({ type: 'ERROR', message: 'الغرفة ممتلئة (6 لاعبين).' });
            return;
          }
          r.members.push({ id: playerId, name: playerName, isBot: false, conn });
        }
        this.broadcastP2pRoom(true);
        return;
      }

      if (msg.type === 'GAME_ACTION') {
        if (!r.gameState) return;
        const sender = r.members.find((m) => m.conn === conn);
        if (!sender) return;
        const res = Engine.applyAction(r.gameState, sender.id, msg.action);
        if (!res.ok) {
          conn.send({ type: 'ERROR', message: res.error });
          return;
        }
        this.broadcastP2pRoom();
      }
    }

    joinP2pRoom(opts) {
      if (typeof globalScope.Peer !== 'function') {
        if (this.handlers.onError) this.handlers.onError('مكتبة الاتصال المباشر غير محمّلة.');
        return;
      }
      this.destroy();
      this.mode = 'p2p-guest';
      this.youId = getSavedPlayerId();

      const code = String(opts.roomCode || '').trim().toUpperCase();
      const playerName = String(opts.playerName || 'لاعب').trim().slice(0, 18) || 'لاعب';
      const peer = new globalScope.Peer(undefined, { config: { iceServers: ICE_SERVERS } });
      this.peer = peer;

      peer.on('open', () => {
        const conn = peer.connect(`skrew-room-${code}`, { reliable: true });
        this.p2pConn = conn;
        conn.on('open', () => {
          conn.send({ type: 'JOIN_ROOM', playerId: this.youId, playerName });
        });
        conn.on('data', (msg) => this.handleIncomingNetworkMsg(msg));
        conn.on('close', () => {
          if (this.mode === 'p2p-guest' && this.handlers.onDisconnect) {
            this.handlers.onDisconnect();
          }
        });
        conn.on('error', () => {
          if (this.handlers.onError) this.handlers.onError('تعذر الوصول لغرفة المضيف.');
        });
      });

      peer.on('error', () => {
        if (this.handlers.onError) this.handlers.onError('الغرفة غير موجودة أو أغلق المضيف الاتصال.');
      });
    }

    async createRoom(opts) {
      const useWs = await this.shouldUseWebSocket(opts.serverUrl);
      if (!useWs) {
        this.createP2pRoom(opts);
        return;
      }
      this.connectOnline(opts.serverUrl, () => {
        this.ws.send(JSON.stringify({
          type: 'CREATE_ROOM',
          playerId: this.youId,
          playerName: opts.playerName,
          includeRamadan: opts.includeRamadan,
          venue: opts.venue || 'ahwa',
          botCount: opts.botCount
        }));
      });
    }

    async joinRoom(opts) {
      const useWs = await this.shouldUseWebSocket(opts.serverUrl);
      if (!useWs) {
        this.joinP2pRoom(opts);
        return;
      }
      this.connectOnline(opts.serverUrl, () => {
        this.ws.send(JSON.stringify({
          type: 'JOIN_ROOM',
          playerId: this.youId,
          roomCode: opts.roomCode,
          playerName: opts.playerName
        }));
      });
    }

    updateRoomSettings(settings) {
      if (this.mode === 'p2p-host' && this.p2pRoom && !this.p2pRoom.gameState) {
        if (typeof settings.includeRamadan === 'boolean') this.p2pRoom.settings.includeRamadan = settings.includeRamadan;
        if (typeof settings.venue === 'string') this.p2pRoom.settings.venue = settings.venue;
        if (settings.botCount !== undefined) {
          this.p2pRoom.settings.botCount = Math.max(0, Math.min(5, Number(settings.botCount) || 0));
        }
        this.broadcastP2pRoom(true);
        return;
      }
      if (this.mode === 'online' && this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'UPDATE_SETTINGS', ...settings }));
      }
    }

    startOnlineGame() {
      if (this.mode === 'p2p-host' && this.p2pRoom && !this.p2pRoom.gameState) {
        const humans = this.p2pRoom.members.filter((m) => !m.isBot && (m.id === this.youId || (m.conn && m.conn.open)));
        const botNames = ['كريم', 'طارق', 'بندق', 'زغلول', 'رمضان'];
        const totalBots = Math.min(6 - humans.length, this.p2pRoom.settings.botCount);
        const bots = [];
        for (let i = 0; i < totalBots; i++) {
          bots.push({ id: `bot_${i + 1}`, name: botNames[i], isBot: true, conn: null });
        }
        const allPlayers = humans.concat(bots);
        if (allPlayers.length < 2) {
          if (this.handlers.onError) this.handlers.onError('تحتاج لاعبين على الأقل');
          return;
        }
        this.p2pRoom.members = allPlayers;
        this.p2pRoom.gameState = Engine.createGame({
          players: allPlayers.map((p) => ({ id: p.id, name: p.name, isBot: p.isBot })),
          includeRamadan: this.p2pRoom.settings.includeRamadan,
          venue: this.p2pRoom.settings.venue,
          totalRounds: 5
        });
        this.broadcastP2pRoom();
        return;
      }
      if (this.mode === 'online' && this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'START_GAME' }));
      }
    }

    sendAction(action) {
      if (this.mode === 'offline') {
        if (!this.localState) return;
        const res = Engine.applyAction(this.localState, this.youId, action);
        if (!res.ok) {
          if (this.handlers.onError) this.handlers.onError(res.error);
          return;
        }
        this.emitLocalState();
        return;
      }

      if (this.mode === 'p2p-host' && this.p2pRoom && this.p2pRoom.gameState) {
        const res = Engine.applyAction(this.p2pRoom.gameState, this.youId, action);
        if (!res.ok) {
          if (this.handlers.onError) this.handlers.onError(res.error);
          return;
        }
        this.broadcastP2pRoom();
        return;
      }

      if (this.mode === 'p2p-guest' && this.p2pConn && this.p2pConn.open) {
        this.p2pConn.send({ type: 'GAME_ACTION', action });
        return;
      }

      if (this.mode === 'online' && this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'GAME_ACTION', action }));
      }
    }
  }

  globalScope.SkrewClient = SkrewClient;
})(window);
