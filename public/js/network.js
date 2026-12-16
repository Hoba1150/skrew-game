(function (globalScope) {
  'use strict';

  const Engine = globalScope.SkrewEngine;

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

  class SkrewClient {
    constructor(handlers) {
      this.handlers = handlers || {};
      this.mode = null; // 'offline' | 'online'
      this.youId = getSavedPlayerId();
      this.localState = null;
      this.localTimers = [];
      this.ws = null;
      this.room = null;
      this.serverUrl = '';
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
      this.scheduleOfflineTimers();
    }

    scheduleOfflineTimers() {
      this.clearLocalTimers();
      const st = this.localState;
      if (!st) return;

      // Global Pause -> freeze turn/peek/bot timers and watch 120s bank expiry
      if (st.pauseState) {
        const left = Math.max(100, st.pauseState.expiresAt - Date.now());
        const pt = setTimeout(() => {
          if (this.localState && this.localState.pauseState) {
            Engine.handlePauseTimeout(this.localState);
            this.emitLocalState();
          }
        }, left);
        this.localTimers.push(pt);
        return;
      }

      if (st.phase === 'MULTIPLIER_VOTE' && st.multiplierVote) {
        const left = Math.max(150, st.multiplierVote.expiresAt - Date.now());
        const vt = setTimeout(() => {
          if (this.localState && this.localState.phase === 'MULTIPLIER_VOTE') {
            Engine.resolveMultiplierVote(this.localState);
            this.emitLocalState();
          }
        }, left);
        this.localTimers.push(vt);
        return;
      }

      if (st.phase === 'INITIAL_PEEK') {
        const human = st.players.find((p) => p.id === this.youId);
        if (human && !human.peekReady && human.peekExpiresAt) {
          const left = Math.max(50, human.peekExpiresAt - Date.now());
          const t = setTimeout(() => {
            if (this.localState && this.localState.phase === 'INITIAL_PEEK') {
              Engine.applyAction(this.localState, this.youId, { type: 'CONFIRM_PEEK' });
              this.emitLocalState();
            }
          }, left);
          this.localTimers.push(t);
        }
        return;
      }

      if (st.tablePeek && st.tablePeek.viewerId === this.youId && st.phase !== 'ACTION_PENDING') {
        const left = Math.max(200, st.tablePeek.expiresAt - Date.now());
        const peekTimer = setTimeout(() => {
          if (this.localState && this.localState.tablePeek) {
            this.localState.tablePeek = null;
            if (this.handlers.onGameState) {
              this.handlers.onGameState(Engine.sanitizeForPlayer(this.localState, this.youId));
            }
          }
        }, left);
        this.localTimers.push(peekTimer);
      }

      if (st.phase === 'ROUND_END' || st.phase === 'MATCH_END') return;

      if (st.phase === 'MESAHARATY_CHALLENGE' && st.mesaharatyWindow) {
        const left = Math.max(150, st.mesaharatyWindow.expiresAt - Date.now());
        const mt = setTimeout(() => {
          if (this.localState && this.localState.phase === 'MESAHARATY_CHALLENGE') {
            Engine.resolveMesaharatyTimeout(this.localState);
            this.emitLocalState();
          }
        }, left);
        this.localTimers.push(mt);

        const thiefBot = st.players.find((b) => b.isBot && Engine.computeBotAction(st, b.id)?.type === 'COUNTER_MESAHARATY_THIEF');
        if (thiefBot) {
          const bt = setTimeout(() => {
            if (!this.localState || this.localState.phase !== 'MESAHARATY_CHALLENGE') return;
            const act = Engine.computeBotAction(this.localState, thiefBot.id);
            if (act && act.type === 'COUNTER_MESAHARATY_THIEF') {
              Engine.applyAction(this.localState, thiefBot.id, act);
              this.emitLocalState();
            }
          }, humanDelay(2400, 3600));
          this.localTimers.push(bt);
        }
        return;
      }

      if (st.turnExpiresAt) {
        const left = Math.max(100, st.turnExpiresAt - Date.now());
        const turnT = setTimeout(() => {
          if (this.localState && !this.localState.pauseState) {
            Engine.handleTurnTimeout(this.localState);
            this.emitLocalState();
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
            if (!this.localState) return;
            const nextAct = Engine.computeBotAction(this.localState, active.id);
            if (nextAct) {
              Engine.applyAction(this.localState, active.id, nextAct);
              this.emitLocalState();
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
          if (!this.localState) return;
          const act = Engine.computeBotAction(this.localState, active.id);
          if (act) {
            Engine.applyAction(this.localState, active.id, act);
            this.emitLocalState();
          }
        }, delay);
        this.localTimers.push(t);
      }
    }

    // --- ONLINE MODE ---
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
        if (msg.type === 'ERROR') {
          if (this.handlers.onError) this.handlers.onError(msg.message);
        } else if (msg.type === 'ROOM_UPDATE') {
          this.room = msg.room;
          if (msg.youId) this.youId = msg.youId;
          if (this.handlers.onRoomUpdate) this.handlers.onRoomUpdate(msg.room, this.youId);
        } else if (msg.type === 'GAME_STATE') {
          if (this.handlers.onGameState) this.handlers.onGameState(msg.state);
        }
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

    createRoom(opts) {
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

    joinRoom(opts) {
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
      if (this.mode === 'online' && this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'UPDATE_SETTINGS', ...settings }));
      }
    }

    startOnlineGame() {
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

      if (this.mode === 'online' && this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'GAME_ACTION', action }));
      }
    }
  }

  globalScope.SkrewClient = SkrewClient;
})(window);
