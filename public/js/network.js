(function (globalScope) {
  'use strict';

  const Engine = globalScope.SkrewEngine;
  const Cards = globalScope.SkrewCards;

  const ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:global.stun.twilio.com:3478' },
    {
      urls: 'turn:openrelay.metered.ca:80',
      username: 'openrelayproject',
      credential: 'openrelayproject'
    },
    {
      urls: 'turn:openrelay.metered.ca:443?transport=tcp',
      username: 'openrelayproject',
      credential: 'openrelayproject'
    }
  ];

  const MQTT_BROKERS = {
    H: 'wss://broker.hivemq.com:8884/mqtt',
    E: 'wss://broker.emqx.io:8084/mqtt'
  };

  // Compact state compression for low-bandwidth mobile online relays
  function compactCardForWire(c) {
    if (!c) return null;
    if (c.hidden) return { id: c.id, hidden: true };
    const out = { id: c.id, key: c.key };
    if (c.revealedToAll) out.revealedToAll = true;
    return out;
  }

  function hydrateCardFromWire(c) {
    if (!c) return null;
    if (c.hidden) return { id: c.id, hidden: true, revealedToAll: false };
    const tpl = Cards && Cards.CARD_CATALOG ? Cards.CARD_CATALOG[c.key] : null;
    if (!tpl) return c;
    return {
      id: c.id,
      key: tpl.key,
      title: tpl.title,
      subtitle: tpl.subtitle || '',
      badge: tpl.badge,
      value: tpl.value,
      theme: tpl.theme,
      category: tpl.category,
      ability: tpl.ability,
      ramadan: !!tpl.ramadan,
      desc: tpl.desc,
      revealedToAll: !!c.revealedToAll,
      hidden: false
    };
  }

  function compactStateForWire(st) {
    return {
      ...st,
      topDiscard: compactCardForWire(st.topDiscard),
      discardPreview: Array.isArray(st.discardPreview) ? st.discardPreview.map(compactCardForWire) : [],
      drawnCard: compactCardForWire(st.drawnCard),
      drawnPreviewForOthers: compactCardForWire(st.drawnPreviewForOthers),
      pendingAction: st.pendingAction
        ? {
            ...st.pendingAction,
            options: Array.isArray(st.pendingAction.options) ? st.pendingAction.options.map(compactCardForWire) : undefined
          }
        : null,
      logs: Array.isArray(st.logs) ? st.logs.slice(0, 4) : [],
      players: st.players.map((p) => ({
        ...p,
        cards: p.cards.map(compactCardForWire)
      }))
    };
  }

  function hydrateStateFromWire(st) {
    if (!st || !Array.isArray(st.players)) return st;
    return {
      ...st,
      topDiscard: hydrateCardFromWire(st.topDiscard),
      discardPreview: Array.isArray(st.discardPreview) ? st.discardPreview.map(hydrateCardFromWire) : [],
      drawnCard: hydrateCardFromWire(st.drawnCard),
      drawnPreviewForOthers: hydrateCardFromWire(st.drawnPreviewForOthers),
      pendingAction: st.pendingAction
        ? {
            ...st.pendingAction,
            options: Array.isArray(st.pendingAction.options) ? st.pendingAction.options.map(hydrateCardFromWire) : undefined
          }
        : null,
      players: st.players.map((p) => ({
        ...p,
        cards: p.cards.map(hydrateCardFromWire)
      }))
    };
  }

  // --- Minimal MQTT 3.1.1 over WSS fallback client ---
  const _te = new TextEncoder();
  const _td = new TextDecoder();

  function mqttVarLen(n) {
    const out = [];
    let x = n;
    do {
      let b = x % 128;
      x = Math.floor(x / 128);
      if (x > 0) b |= 128;
      out.push(b);
    } while (x > 0);
    return out;
  }

  function mqttStr(str) {
    const bytes = _te.encode(String(str));
    const out = new Uint8Array(2 + bytes.length);
    out[0] = (bytes.length >> 8) & 0xff;
    out[1] = bytes.length & 0xff;
    out.set(bytes, 2);
    return out;
  }

  function mqttPkt(typeFlags, parts) {
    let remLen = 0;
    for (const p of parts) remLen += p.length;
    const vl = mqttVarLen(remLen);
    const buf = new Uint8Array(1 + vl.length + remLen);
    buf[0] = typeFlags;
    buf.set(vl, 1);
    let off = 1 + vl.length;
    for (const p of parts) { buf.set(p, off); off += p.length; }
    return buf;
  }

  class MiniMqttClient {
    constructor(url, clientId) {
      this.url = url;
      this.clientId = clientId;
      this.ws = null;
      this.rx = new Uint8Array(0);
      this.packetId = 1;
      this.pingTimer = null;
      this.closed = false;
      this.onConnect = null;
      this.onSubAck = null;
      this.onMessage = null;
      this.onError = null;
      this.onClose = null;
    }

    connect() {
      this.ws = new WebSocket(this.url, 'mqtt');
      this.ws.binaryType = 'arraybuffer';
      this.ws.onopen = () => {
        if (this.closed) return;
        const varHdr = new Uint8Array([0, 4, 77, 81, 84, 84, 4, 2, 0, 25]);
        this.ws.send(mqttPkt(0x10, [varHdr, mqttStr(this.clientId)]));
        this.pingTimer = setInterval(() => {
          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(new Uint8Array([0xc0, 0x00]));
          }
        }, 15000);
      };
      this.ws.onmessage = (evt) => {
        const chunk = new Uint8Array(evt.data);
        const merged = new Uint8Array(this.rx.length + chunk.length);
        merged.set(this.rx, 0);
        merged.set(chunk, this.rx.length);
        this.rx = merged;
        while (this.rx.length >= 2) {
          let mult = 1, remLen = 0, idx = 1, complete = false;
          while (idx < this.rx.length && idx <= 4) {
            const b = this.rx[idx++];
            remLen += (b & 127) * mult;
            if ((b & 128) === 0) { complete = true; break; }
            mult *= 128;
          }
          if (!complete || this.rx.length < idx + remLen) break;
          const hdrByte = this.rx[0];
          const pktType = hdrByte >> 4;
          const body = this.rx.subarray(idx, idx + remLen);
          this.rx = this.rx.subarray(idx + remLen);
          if (pktType === 2) {
            if (body[1] === 0 && this.onConnect) this.onConnect();
            else if (body[1] !== 0 && this.onError) this.onError();
          } else if (pktType === 3) {
            const qos = (hdrByte >> 1) & 3;
            const tLen = (body[0] << 8) | body[1];
            let pos = 2;
            const topic = _td.decode(body.subarray(pos, pos + tLen));
            pos += tLen;
            if (qos > 0) pos += 2;
            const payload = _td.decode(body.subarray(pos));
            if (this.onMessage) this.onMessage(topic, payload);
          } else if (pktType === 9) {
            if (this.onSubAck) this.onSubAck();
          }
        }
      };
      this.ws.onerror = () => { if (!this.closed && this.onError) this.onError(); };
      this.ws.onclose = () => {
        clearInterval(this.pingTimer);
        if (!this.closed && this.onClose) this.onClose();
      };
    }

    subscribe(topics) {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      const pid = this.packetId++;
      const parts = [new Uint8Array([(pid >> 8) & 0xff, pid & 0xff])];
      topics.forEach((t) => { parts.push(mqttStr(t)); parts.push(new Uint8Array([0])); });
      this.ws.send(mqttPkt(0x82, parts));
    }

    publish(topic, obj) {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
      this.ws.send(mqttPkt(0x30, [mqttStr(topic), _te.encode(JSON.stringify(obj))]));
      return true;
    }

    close() {
      this.closed = true;
      clearInterval(this.pingTimer);
      if (this.ws) { try { this.ws.close(); } catch (_) {} this.ws = null; }
    }
  }

  function getSavedPlayerId() {
    // Use sessionStorage so 2 tabs or incognito sessions on same device never steal each other's playerId
    let id = sessionStorage.getItem('skrew_player_id');
    if (!id) {
      id = 'u_' + Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem('skrew_player_id', id);
    }
    return id;
  }

  function humanDelay(minMs, maxMs) {
    return minMs + Math.floor(Math.random() * (maxMs - minMs));
  }

  function generateRoomCode(prefix) {
    const chars = 'ABCDFGHIJKLMNPQRSTUVWXYZ23456789';
    let code = prefix || 'P';
    while (code.length < 5) {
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
      this.mqtt = null;
      this.p2pRoom = null;
      this._joinRetryTimer = null;
      this._hasWsServer = null;
    }

    clearLocalTimers() {
      this.localTimers.forEach((t) => clearTimeout(t));
      this.localTimers = [];
    }

    destroy() {
      this.clearLocalTimers();
      if (this._joinRetryTimer) {
        clearInterval(this._joinRetryTimer);
        this._joinRetryTimer = null;
      }
      if (this.mqtt) {
        this.mqtt.close();
        this.mqtt = null;
      }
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
          if (m.conn) { try { m.conn.close(); } catch (_) {} }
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
        ...config,
        players,
        includeRamadan: config.includeRamadan !== false,
        enableDrinks: config.enableDrinks !== false,
        isOffline: true,
        venue: config.venue || 'ahwa',
        totalRounds: Number(config.totalRounds) === 3 ? 3 : 5,
        botDifficulty: config.botDifficulty || 'medium',
        peekDurationMs: 5000,
        turnDurationMs: [15000, 20000, 30000].includes(Number(config.turnDurationMs)) ? Number(config.turnDurationMs) : 30000,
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

      if (st.pauseState) {
        const left = Math.max(100, st.pauseState.expiresAt - Date.now());
        this.localTimers.push(setTimeout(() => {
          if (st.pauseState) { Engine.handlePauseTimeout(st); onMutate(); }
        }, left));
        return;
      }

      if (st.phase === 'MULTIPLIER_VOTE' && st.multiplierVote) {
        const left = Math.max(150, st.multiplierVote.expiresAt - Date.now());
        this.localTimers.push(setTimeout(() => {
          if (st.phase === 'MULTIPLIER_VOTE') { Engine.resolveMultiplierVote(st); onMutate(); }
        }, left));
        return;
      }

      if (st.phase === 'INITIAL_PEEK') {
        st.players.forEach((p) => {
          if (!p.isBot && !p.peekReady && p.peekExpiresAt) {
            const left = Math.max(50, p.peekExpiresAt - Date.now());
            this.localTimers.push(setTimeout(() => {
              if (st.phase === 'INITIAL_PEEK') { Engine.applyAction(st, p.id, { type: 'CONFIRM_PEEK' }); onMutate(); }
            }, left));
          }
        });
        if (isMultiHuman) {
          this.localTimers.push(setTimeout(() => {
            if (st.phase === 'INITIAL_PEEK') { Engine.forceStartAfterPeek(st); onMutate(); }
          }, 20000));
        }
        return;
      }

      if (st.tablePeek && st.phase !== 'ACTION_PENDING') {
        const left = Math.max(200, st.tablePeek.expiresAt - Date.now());
        this.localTimers.push(setTimeout(() => {
          if (st.tablePeek) {
            st.tablePeek = null;
            if (!isMultiHuman && this.handlers.onGameState) {
              this.handlers.onGameState(Engine.sanitizeForPlayer(st, this.youId));
            } else if (isMultiHuman) {
              onMutate(true);
            }
          }
        }, left));
      }

      if (st.phase === 'ROUND_END' || st.phase === 'MATCH_END') return;

      if (st.phase === 'MESAHARATY_CHALLENGE' && st.mesaharatyWindow) {
        const left = Math.max(150, st.mesaharatyWindow.expiresAt - Date.now());
        this.localTimers.push(setTimeout(() => {
          if (st.phase === 'MESAHARATY_CHALLENGE') { Engine.resolveMesaharatyTimeout(st); onMutate(); }
        }, left));

        const thiefBot = st.players.find((b) => b.isBot && Engine.computeBotAction(st, b.id)?.type === 'COUNTER_MESAHARATY_THIEF');
        if (thiefBot) {
          this.localTimers.push(setTimeout(() => {
            if (st.phase !== 'MESAHARATY_CHALLENGE') return;
            const act = Engine.computeBotAction(st, thiefBot.id);
            if (act && act.type === 'COUNTER_MESAHARATY_THIEF') {
              Engine.applyAction(st, thiefBot.id, act);
              onMutate();
            }
          }, humanDelay(2400, 3600)));
        }
        return;
      }

      if (st.turnExpiresAt) {
        const left = Math.max(100, st.turnExpiresAt - Date.now());
        this.localTimers.push(setTimeout(() => {
          if (!st.pauseState) { Engine.handleTurnTimeout(st); onMutate(); }
        }, left));
      }

      const active = st.players[st.currentPlayerIndex];

      if (active && active.isBot && st.phase === 'TURN_START' && st.basraWindow && !st.basraWindow.resolved) {
        const act = Engine.computeBotAction(st, active.id);
        if (act && act.type === 'ATTEMPT_BASRA') {
          this.localTimers.push(setTimeout(() => {
            const nextAct = Engine.computeBotAction(st, active.id);
            if (nextAct) { Engine.applyAction(st, active.id, nextAct); onMutate(); }
          }, humanDelay(1400, 2100)));
          return;
        }
      }

      if (active && active.isBot) {
        let delay = 1400;
        if (st.phase === 'TURN_START') {
          const basraOpen = st.basraWindow && !st.basraWindow.resolved;
          delay = basraOpen ? humanDelay(3200, 4100) : humanDelay(1600, 2500);
        } else if (st.phase === 'DRAWN_DECISION' || st.phase === 'DRAWN_SWAP_REVEAL') {
          delay = humanDelay(1450, 2200);
        } else if (st.phase === 'ACTION_PENDING') {
          delay = humanDelay(1500, 2250);
        }
        this.localTimers.push(setTimeout(() => {
          const act = Engine.computeBotAction(st, active.id);
          if (act) { Engine.applyAction(st, active.id, act); onMutate(); }
        }, delay));
      }
    }

    // --- TRANSPORT DETECTION (Local Node WebSocket vs Serverless Vercel Online) ---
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
      try { ws = new WebSocket(targetWs); } catch (_) {
        if (this.handlers.onError) this.handlers.onError('رابط السيرفر غير صحيح.');
        return;
      }
      this.ws = ws;
      ws.onopen = () => { if (onOpenCallback) onOpenCallback(); };
      ws.onmessage = (evt) => {
        let msg;
        try { msg = JSON.parse(evt.data); } catch (_) { return; }
        this.handleIncomingNetworkMsg(msg);
      };
      ws.onerror = () => {
        if (this.handlers.onError) this.handlers.onError('تعذر الاتصال بسيرفر الأونلاين.');
      };
      ws.onclose = () => {
        if (this.mode === 'online' && this.handlers.onDisconnect) this.handlers.onDisconnect();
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
        if (this.handlers.onGameState) this.handlers.onGameState(hydrateStateFromWire(msg.state));
      }
    }

    // --- SERVERLESS MULTIPLAYER (MQTT-over-WSS H/E Primary for ALL networks + PeerJS Fallback) ---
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
          connected: m.isBot ? true : (m.id === this.youId || (m.conn ? !!m.conn.open : m.connected !== false))
        }))
      };
    }

    sendToMember(member, obj) {
      const r = this.p2pRoom;
      if (!r || !member || member.isBot || member.id === this.youId) return;
      if (member.conn && member.conn.open) {
        member.conn.send(obj);
      } else if (this.mqtt) {
        this.mqtt.publish(`skrew/v1/${r.code}/p/${member.id}`, obj);
      }
    }

    broadcastP2pRoom(skipReschedule = false) {
      const r = this.p2pRoom;
      if (!r) return;
      const summary = this.sanitizeP2pRoom();
      this.room = summary;
      if (this.handlers.onRoomUpdate) this.handlers.onRoomUpdate(summary, this.youId);

      r.members.forEach((m) => {
        if (!m.isBot && m.id !== this.youId) {
          this.sendToMember(m, { type: 'ROOM_UPDATE', room: summary, youId: m.id });
        }
      });

      if (r.gameState) {
        const hostState = Engine.sanitizeForPlayer(r.gameState, this.youId);
        if (this.handlers.onGameState) this.handlers.onGameState(hostState);
        r.members.forEach((m) => {
          if (!m.isBot && m.id !== this.youId) {
            const wireState = compactStateForWire(Engine.sanitizeForPlayer(r.gameState, m.id));
            this.sendToMember(m, { type: 'GAME_STATE', state: wireState });
          }
        });
        if (!skipReschedule) {
          this.scheduleStateTimers(r.gameState, (skip) => this.broadcastP2pRoom(!!skip), true);
        }
      }
    }

    createP2pRoom(opts, attemptChannel = 'H') {
      if (attemptChannel === 'P' && typeof globalScope.Peer !== 'function') {
        if (this.handlers.onError) {
          this.handlers.onError('تعذر فتح غرفة الإنترنت، تأكد من الشبكة وأعد المحاولة.');
        }
        return;
      }
      this.destroy();
      this.mode = 'p2p-host';
      this.youId = getSavedPlayerId();

      const code = generateRoomCode(attemptChannel);
      const name = String(opts.playerName || 'المضيف').trim().slice(0, 18) || 'المضيف';
      this.p2pRoom = {
        code,
        channel: attemptChannel,
        hostId: this.youId,
        members: [{ id: this.youId, name, isBot: false, conn: null, connected: true }],
        settings: {
          includeRamadan: opts.includeRamadan !== false,
          enableDrinks: opts.enableDrinks !== false,
          venue: opts.venue || 'ahwa',
          totalRounds: Number(opts.totalRounds) === 3 ? 3 : 5,
          botCount: Math.max(0, Math.min(5, Number(opts.botCount) || 0)),
          lastRoundMode: ['normal', 'double', 'quad', 'blind_double', 'blind_quad'].includes(opts.lastRoundMode) ? opts.lastRoundMode : 'blind_double',
          enableKoozDouble: opts.enableKoozDouble !== false,
          mesaharatyMode: opts.mesaharatyMode === 'hard' ? 'hard' : 'free',
          mesaharatyPlacement: opts.mesaharatyPlacement === 'random' ? 'random' : 'late60',
          thiefMode: opts.thiefMode === 'active' ? 'active' : 'disabled',
          allowThiefCancelMesaharaty: opts.allowThiefCancelMesaharaty === true,
          thiefCancelWindowMs: opts.thiefCancelWindowMs === 0 ? 0 : (Number(opts.thiefCancelWindowMs) || 10000),
          cannonDuration: opts.cannonDuration === '5s' ? '5s' : 'permanent',
          tieRule: opts.tieRule === 'strict' ? 'strict' : 'friendly',
          protectSkrewCaller: opts.protectSkrewCaller !== false,
          basraMode: opts.basraMode === 'anytime' ? 'anytime' : 'active_turn',
          turnDurationMs: [15000, 20000, 30000].includes(Number(opts.turnDurationMs)) ? Number(opts.turnDurationMs) : 30000
        },
        gameState: null
      };

      const fallbackNext = () => {
        if (this.mode !== 'p2p-host') return;
        if (attemptChannel === 'H') this.createP2pRoom(opts, 'E');
        else if (attemptChannel === 'E') this.createP2pRoom(opts, 'P');
        else if (this.handlers.onError) {
          this.handlers.onError('تعذر فتح غرفة الإنترنت، تأكد من الشبكة وأعد المحاولة.');
        }
      };

      if (attemptChannel === 'P') {
        const peer = new globalScope.Peer(`skrew-room-${code}`, { config: { iceServers: ICE_SERVERS } });
        this.peer = peer;
        let settled = false;
        const bootTimer = setTimeout(() => {
          if (!settled) { settled = true; fallbackNext(); }
        }, 5500);

        peer.on('open', () => {
          if (settled) return;
          settled = true;
          clearTimeout(bootTimer);
          if (this.mode === 'p2p-host') this.broadcastP2pRoom();
        });

        peer.on('connection', (conn) => {
          conn.on('data', (msg) => this.handleP2pHostMessage(conn, msg));
          conn.on('close', () => {
            if (!this.p2pRoom) return;
            const m = this.p2pRoom.members.find((x) => x.conn === conn);
            if (m) { m.conn = null; m.connected = false; }
            this.broadcastP2pRoom(true);
          });
        });

        peer.on('error', (err) => {
          if (!settled) {
            clearTimeout(bootTimer);
            settled = true;
            if (err && err.type === 'unavailable-id') {
              this.createP2pRoom(opts, 'P');
            } else {
              fallbackNext();
            }
          }
        });
      } else {
        const brokerUrl = MQTT_BROKERS[attemptChannel] || MQTT_BROKERS.H;
        const mqtt = new MiniMqttClient(brokerUrl, `skh_${this.youId}_${Math.random().toString(36).slice(2, 6)}`);
        this.mqtt = mqtt;
        let settled = false;
        const bootTimer = setTimeout(() => {
          if (!settled) { settled = true; fallbackNext(); }
        }, 4500);

        mqtt.onConnect = () => mqtt.subscribe([`skrew/v1/${code}/host`]);
        mqtt.onSubAck = () => {
          if (settled) return;
          settled = true;
          clearTimeout(bootTimer);
          if (this.mode === 'p2p-host') this.broadcastP2pRoom();
        };
        mqtt.onMessage = (_t, raw) => {
          let msg;
          try { msg = JSON.parse(raw); } catch (_) { return; }
          this.handleP2pHostMessage(null, msg);
        };
        mqtt.onError = () => {
          if (!settled) { clearTimeout(bootTimer); settled = true; fallbackNext(); }
        };
        mqtt.onClose = () => {
          if (!settled) { clearTimeout(bootTimer); settled = true; fallbackNext(); }
        };
        mqtt.connect();
      }
    }

    handleP2pHostMessage(conn, msg) {
      const r = this.p2pRoom;
      if (!r || !msg || !msg.type) return;
      const pid = String(msg.playerId || '');

      const replyErr = (targetId, errMsg) => {
        if (conn && conn.open) conn.send({ type: 'ERROR', message: errMsg });
        else if (this.mqtt && targetId) this.mqtt.publish(`skrew/v1/${r.code}/p/${targetId}`, { type: 'ERROR', message: errMsg });
      };

      if (msg.type === 'JOIN_ROOM') {
        const playerId = pid || `u_${Math.random().toString(36).slice(2, 8)}`;
        const playerName = String(msg.playerName || 'لاعب').trim().slice(0, 18) || 'لاعب';
        const existing = r.members.find((m) => m.id === playerId);
        if (r.gameState && !existing) {
          replyErr(playerId, 'المباراة بدأت بالفعل.');
          return;
        }
        if (existing) {
          existing.conn = conn;
          existing.connected = true;
          existing.name = playerName;
        } else {
          if (r.members.length >= 6) {
            replyErr(playerId, 'الغرفة ممتلئة (6 لاعبين).');
            return;
          }
          r.members.push({ id: playerId, name: playerName, isBot: false, conn, connected: true });
        }
        this.broadcastP2pRoom(true);
        return;
      }

      if (msg.type === 'LEAVE_ROOM') {
        if (!r.gameState) {
          r.members = r.members.filter((m) => (conn ? m.conn !== conn : m.id !== pid) || m.id === this.youId);
        } else {
          const m = r.members.find((x) => (conn ? x.conn === conn : x.id === pid));
          if (m) m.connected = false;
        }
        this.broadcastP2pRoom(true);
        return;
      }

      if (msg.type === 'GAME_ACTION') {
        if (!r.gameState) return;
        const sender = r.members.find((m) => (conn ? m.conn === conn : m.id === pid));
        if (!sender) return;
        const res = Engine.applyAction(r.gameState, sender.id, msg.action);
        if (!res.ok) {
          replyErr(sender.id, res.error);
          return;
        }
        this.broadcastP2pRoom();
      }
    }

    joinP2pRoom(opts) {
      this.destroy();
      this.mode = 'p2p-guest';
      this.youId = getSavedPlayerId();

      const code = String(opts.roomCode || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
      const playerName = String(opts.playerName || 'لاعب').trim().slice(0, 18) || 'لاعب';
      const channel = code[0];

      if (channel === 'H' || channel === 'E') {
        const brokerUrl = MQTT_BROKERS[channel];
        const mqtt = new MiniMqttClient(brokerUrl, `skg_${this.youId}_${Math.random().toString(36).slice(2, 6)}`);
        this.mqtt = mqtt;
        let joined = false;
        let attempts = 0;

        const sendJoin = () => {
          if (!this.mqtt || this.mode !== 'p2p-guest') return;
          mqtt.publish(`skrew/v1/${code}/host`, { type: 'JOIN_ROOM', playerId: this.youId, playerName });
        };

        mqtt.onConnect = () => mqtt.subscribe([`skrew/v1/${code}/p/${this.youId}`]);
        mqtt.onSubAck = () => {
          sendJoin();
          this._joinRetryTimer = setInterval(() => {
            if (joined || this.mode !== 'p2p-guest') {
              clearInterval(this._joinRetryTimer);
              this._joinRetryTimer = null;
              return;
            }
            attempts += 1;
            if (attempts >= 6) {
              clearInterval(this._joinRetryTimer);
              this._joinRetryTimer = null;
              if (this.handlers.onError) this.handlers.onError('الغرفة غير موجودة أو أغلق المضيف الاتصال.');
              return;
            }
            sendJoin();
          }, 1100);
        };
        mqtt.onMessage = (_t, raw) => {
          let msg;
          try { msg = JSON.parse(raw); } catch (_) { return; }
          if (!joined && (msg.type === 'ROOM_UPDATE' || msg.type === 'GAME_STATE')) {
            joined = true;
            if (this._joinRetryTimer) { clearInterval(this._joinRetryTimer); this._joinRetryTimer = null; }
          }
          this.handleIncomingNetworkMsg(msg);
        };
        mqtt.onError = () => {
          if (!joined && this.handlers.onError) this.handlers.onError('تعذر الوصول لغرفة الأونلاين.');
        };
        mqtt.connect();
        return;
      }

      if (typeof globalScope.Peer !== 'function') {
        if (this.handlers.onError) this.handlers.onError('مكتبة الاتصال المباشر غير محمّلة.');
        return;
      }

      const peer = new globalScope.Peer(undefined, { config: { iceServers: ICE_SERVERS } });
      this.peer = peer;
      let joined = false;

      const failTimer = setTimeout(() => {
        if (!joined && this.mode === 'p2p-guest' && this.handlers.onError) {
          this.handlers.onError('انتهت مهلة الدخول للغرفة — تأكد من الكود أو أن المضيف داخل اللوبي.');
        }
      }, 12000);

      peer.on('open', () => {
        const conn = peer.connect(`skrew-room-${code}`, { reliable: true, serialization: 'json' });
        this.p2pConn = conn;
        conn.on('open', () => {
          const sendJoin = () => {
            if (conn.open) conn.send({ type: 'JOIN_ROOM', playerId: this.youId, playerName });
          };
          sendJoin();
          this._joinRetryTimer = setInterval(() => {
            if (joined || this.mode !== 'p2p-guest') {
              clearInterval(this._joinRetryTimer);
              this._joinRetryTimer = null;
              return;
            }
            sendJoin();
          }, 1100);
        });
        conn.on('data', (msg) => {
          if (!joined && (msg.type === 'ROOM_UPDATE' || msg.type === 'GAME_STATE')) {
            joined = true;
            clearTimeout(failTimer);
            if (this._joinRetryTimer) { clearInterval(this._joinRetryTimer); this._joinRetryTimer = null; }
          }
          if (msg.type === 'ERROR' && !joined) clearTimeout(failTimer);
          this.handleIncomingNetworkMsg(msg);
        });
        conn.on('close', () => {
          clearTimeout(failTimer);
          if (this.mode === 'p2p-guest' && joined && this.handlers.onDisconnect) this.handlers.onDisconnect();
        });
        conn.on('error', () => {
          clearTimeout(failTimer);
          if (this.handlers.onError) this.handlers.onError('تعذر الوصول لغرفة المضيف.');
        });
      });

      peer.on('error', () => {
        clearTimeout(failTimer);
        if (!joined && this.handlers.onError) {
          this.handlers.onError('الغرفة غير موجودة أو أغلق المضيف الاتصال.');
        }
      });
    }

    async createRoom(opts) {
      const useWs = await this.shouldUseWebSocket(opts.serverUrl);
      if (!useWs) {
        // Use MQTT-over-WSS (HiveMQ -> EMQX) as primary so players on DIFFERENT networks/4G/5G connect reliably without TURN failures
        this.createP2pRoom(opts, 'H');
        return;
      }
      this.connectOnline(opts.serverUrl, () => {
        this.ws.send(JSON.stringify({
          ...opts,
          type: 'CREATE_ROOM',
          playerId: this.youId,
          playerName: opts.playerName,
          venue: opts.venue || 'ahwa'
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
        Object.assign(this.p2pRoom.settings, settings);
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
        const humans = this.p2pRoom.members.filter((m) => !m.isBot && (m.id === this.youId || (m.conn ? m.conn.open : m.connected !== false)));
        const botNames = ['كريم', 'طارق', 'بندق', 'زغلول', 'رمضان'];
        const totalBots = Math.min(6 - humans.length, this.p2pRoom.settings.botCount);
        const bots = [];
        for (let i = 0; i < totalBots; i++) {
          bots.push({ id: `bot_${i + 1}`, name: botNames[i], isBot: true, conn: null, connected: true });
        }
        const allPlayers = humans.concat(bots);
        if (allPlayers.length < 2) {
          if (this.handlers.onError) this.handlers.onError('تحتاج لاعبين على الأقل');
          return;
        }
        this.p2pRoom.members = allPlayers;
        this.p2pRoom.gameState = Engine.createGame({
          ...this.p2pRoom.settings,
          players: allPlayers.map((p) => ({ id: p.id, name: p.name, isBot: p.isBot })),
          isOffline: false
        });
        this.broadcastP2pRoom();
        return;
      }
      if (this.mode === 'online' && this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'START_GAME' }));
      }
    }

    leaveP2pRoom() {
      if (this.mode === 'p2p-guest' && this.p2pRoom !== undefined) {
        if (this.p2pConn && this.p2pConn.open) {
          this.p2pConn.send({ type: 'LEAVE_ROOM', playerId: this.youId });
        } else if (this.mqtt && this.room) {
          this.mqtt.publish(`skrew/v1/${this.room.code}/host`, { type: 'LEAVE_ROOM', playerId: this.youId });
        }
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

      if (this.mode === 'p2p-guest') {
        if (this.p2pConn && this.p2pConn.open) {
          this.p2pConn.send({ type: 'GAME_ACTION', playerId: this.youId, action });
          return;
        }
        if (this.mqtt && this.room) {
          this.mqtt.publish(`skrew/v1/${this.room.code}/host`, { type: 'GAME_ACTION', playerId: this.youId, action });
          return;
        }
      }

      if (this.mode === 'online' && this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'GAME_ACTION', action }));
      }
    }
  }

  globalScope.SkrewClient = SkrewClient;
})(window);
