(function () {
  'use strict';

  const Cards = window.SkrewCards;
  const SFX = window.SkrewAudio;
  const Scene3D = window.SkrewTableScene3D;
  const $ = (id) => document.getElementById(id);

  let currentState = null;
  let currentRoom = null;
  let youId = null;
  let selectedOfflineVenue = 'ahwa';
  let basraSelecting = false;
  let actionPickState = {
    ownIndex: null,
    ownIndices: [],
    targetPlayerId: null,
    targetIndex: null,
    peekAllMap: {},
    khoshafOptionIndex: null
  };
  let deferredInstallPrompt = null;
  let lastLogText = '';
  let lastPlayedFxSeq = 0;
  let timerInterval = null;
  let lastTickSecond = -1;
  let scene = null;
  let seatBadgeEls = new Map();
  const thumbDataUrlCache = new Map();

  function getCardThumbUrl(card) {
    const key = card ? card.key : 'back';
    return `/assets/cards/${encodeURIComponent(key)}.png`;
  }

  function initHeroFan() {
    const container = $('hero-fan');
    if (!container) return;
    const fanCards = [
      { card: Cards.CARD_CATALOG.ramadan_mesaharaty, x: -72, y: 12, rot: -22, z: 1 },
      { card: Cards.CARD_CATALOG.el_haramy, x: -36, y: 2, rot: -11, z: 2 },
      { card: null, x: 0, y: -4, rot: 0, z: 3 },
      { card: Cards.CARD_CATALOG.minus_1, x: 36, y: 2, rot: 11, z: 4 },
      { card: Cards.CARD_CATALOG.red_skrew, x: 72, y: 12, rot: 22, z: 5 }
    ];
    container.innerHTML = '';
    fanCards.forEach((item) => {
      const div = document.createElement('div');
      div.className = 'fan-card';
      div.style.zIndex = String(item.z);
      div.style.transform = `translate(-50%, -50%) translate(${item.x}px, ${item.y}px) rotate(${item.rot}deg)`;
      const img = document.createElement('img');
      img.src = getCardThumbUrl(item.card);
      img.alt = item.card ? item.card.title : 'سكرو';
      div.appendChild(img);
      container.appendChild(div);
    });
  }
  initHeroFan();

  // Venue picker on home screen
  document.querySelectorAll('#off-venue-picker .venue-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#off-venue-picker .venue-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      selectedOfflineVenue = btn.dataset.venue || 'ahwa';
      SFX.flip();
    });
  });

  const client = new window.SkrewClient({
    onError(msg) {
      showToast(msg);
      SFX.penalty();
    },
    onDisconnect() {
      showToast('انقطع الاتصال بالسيرفر');
    },
    onRoomUpdate(room, id) {
      currentRoom = room;
      youId = id;
      if (!room.started) {
        SFX.stopVenue();
        showScreen('lobby-screen');
        renderLobby();
      }
    },
    onGameState(state) {
      youId = client.youId;
      const prevPhase = currentState ? currentState.phase : null;
      currentState = state;
      resetActionSelectionsIfNeeded(prevPhase, state);
      showScreen('game-screen');
      ensureScene3D();
      SFX.setVenue(state.settings.venue || 'ahwa');
      syncSceneAndHud();
      updateTimerDisplay();
      playStateAudio(prevPhase, state);
    }
  });

  const urlParams = new URLSearchParams(window.location.search);
  const inviteRoom = urlParams.get('room');
  if (inviteRoom) {
    $('join-code').value = inviteRoom.trim().toUpperCase();
  }

  const GFX_STORAGE_KEY = 'skrew_gfx_quality';
  let currentGfxQuality = localStorage.getItem(GFX_STORAGE_KEY) || 'high';
  if (!['low', 'normal', 'high', 'ultra'].includes(currentGfxQuality)) currentGfxQuality = 'high';

  function applyGfxQuality(level, notify = false) {
    currentGfxQuality = ['low', 'normal', 'high', 'ultra'].includes(level) ? level : 'high';
    localStorage.setItem(GFX_STORAGE_KEY, currentGfxQuality);
    if ($('home-gfx-quality')) $('home-gfx-quality').value = currentGfxQuality;
    document.querySelectorAll('#home-gfx-pills .gfx-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.quality === currentGfxQuality);
    });
    if (scene && typeof scene.setQuality === 'function') {
      scene.setQuality(currentGfxQuality);
    }
    if (notify) {
      const labels = { low: 'ضعيف', normal: 'عادي', high: 'قوي', ultra: 'خارق' };
      showToast(`🎨 جودة الجرافيك: ${labels[currentGfxQuality]} (دقة الكروت ثابتة عالية)`);
    }
  }
  if ($('home-gfx-quality')) {
    $('home-gfx-quality').value = currentGfxQuality;
    $('home-gfx-quality').addEventListener('change', (e) => applyGfxQuality(e.target.value, true));
  }
  document.querySelectorAll('#home-gfx-pills .gfx-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.quality === currentGfxQuality);
    btn.addEventListener('click', () => {
      SFX.flip();
      applyGfxQuality(btn.dataset.quality, true);
    });
  });

  function ensureScene3D() {
    if (scene) return;
    scene = new Scene3D($('table-canvas'), {
      onHoverSelectable() {
        SFX.hover();
      },
      onHit(hit) {
        handleSceneHit(hit);
      },
      onCallout(worldPos, text, isDanger) {
        if (!scene) return;
        const sp = scene.projectToScreen(worldPos);
        if (sp) spawnFloatingCallout(sp.x, sp.y, text, isDanger);
      },
      onFrame() {
        updateOverlayPositions();
      }
    });
    if (typeof scene.setQuality === 'function') {
      scene.setQuality(currentGfxQuality);
    }
  }

  function spawnFloatingCallout(x, y, text, isDanger) {
    const el = document.createElement('div');
    el.className = 'float-callout' + (isDanger ? ' danger' : '');
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    $('fx-callouts').appendChild(el);
    setTimeout(() => el.remove(), 1320);
  }

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  function showScreen(id) {
    ['home-screen', 'lobby-screen', 'game-screen'].forEach((sid) => {
      $(sid).classList.toggle('hidden', sid !== id);
    });
    if (id === 'game-screen') {
      if (!timerInterval) {
        timerInterval = setInterval(updateTimerDisplay, 150);
      }
    } else if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
      lastTickSecond = -1;
    }
  }

  function updateTimerDisplay() {
    const pill = $('top-timer');
    const txt = $('timer-text');
    const ring = $('timer-ring-fg');
    if (!currentState || !pill || !txt || !ring) return;

    const st = currentState;
    const you = st.players.find((p) => p.id === youId);
    const CIRC = 56.55;

    // Live Pause Overlay Countdown
    if (st.pauseState) {
      const leftMs = Math.max(0, st.pauseState.expiresAt - Date.now());
      const secs = Math.ceil(leftMs / 1000);
      $('pause-countdown').textContent = `${secs}ث`;
      pill.classList.add('hidden');
      return;
    }

    // Live Vote Modal Countdown
    if (st.phase === 'MULTIPLIER_VOTE' && st.multiplierVote) {
      const voteTimerEl = $('vote-timer-secs');
      if (voteTimerEl) {
        const secs = Math.max(0, Math.ceil((st.multiplierVote.expiresAt - Date.now()) / 1000));
        voteTimerEl.textContent = `${secs}ث`;
      }
    }

    let expiresAt = null;
    let totalMs = 30000;
    let prefix = '';

    if (st.phase === 'INITIAL_PEEK' && you && !you.peekReady && you.peekExpiresAt) {
      expiresAt = you.peekExpiresAt;
      totalMs = st.settings.peekDurationMs || 5000;
      prefix = '👁️ ';
    } else if (st.phase === 'MESAHARATY_CHALLENGE' && st.mesaharatyWindow) {
      expiresAt = st.mesaharatyWindow.expiresAt;
      totalMs = st.settings.mesaharatyDurationMs || 10000;
      prefix = '🥁 ';
    } else if (st.turnExpiresAt && ['TURN_START', 'DRAWN_DECISION', 'DRAWN_SWAP_REVEAL', 'ACTION_PENDING'].includes(st.phase)) {
      expiresAt = st.turnExpiresAt;
      totalMs = st.settings.turnDurationMs || 30000;
    }

    if (!expiresAt) {
      pill.classList.add('hidden');
      return;
    }

    const leftMs = Math.max(0, expiresAt - Date.now());
    const secs = Math.ceil(leftMs / 1000);
    const ratio = Math.min(1, Math.max(0, leftMs / totalMs));

    pill.classList.remove('hidden', 'warn', 'urgent');
    if (secs <= 4) {
      pill.classList.add('urgent');
      if (secs !== lastTickSecond && secs > 0 && st.activePlayerId === youId) {
        lastTickSecond = secs;
        SFX.tick();
      }
    } else {
      lastTickSecond = -1;
      if (secs <= 8 && totalMs > 6000) pill.classList.add('warn');
    }

    txt.textContent = `${prefix}${secs}ث`;
    ring.style.strokeDashoffset = String((CIRC * (1 - ratio)).toFixed(2));

    if (st.phase === 'INITIAL_PEEK' && you && !you.peekReady && you.peekExpiresAt) {
      const hintEl = $('dock-hint');
      hintEl.textContent = `احفظ الكارتين (${secs}ث)`;
      hintEl.classList.remove('hidden');
      if (secs <= 3 && !hintEl.dataset.warned) {
        hintEl.dataset.warned = '1';
        SFX.tick();
      }
      if (secs > 3) {
        delete hintEl.dataset.warned;
      }
    }
  }

  function triggerScreenFlash(kind) {
    const el = $('fx-flash');
    if (!el) return;
    el.className = 'fx-flash ' + kind;
    void el.offsetWidth;
    el.classList.add('active');
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.className = 'fx-flash'; }, 680);
  }

  function resetActionSelectionsIfNeeded(prevPhase, state) {
    if (!state.basraWindow || state.basraWindow.resolved) {
      basraSelecting = false;
    }
    if (prevPhase !== state.phase || state.phase !== 'ACTION_PENDING') {
      actionPickState = {
        ownIndex: null,
        ownIndices: [],
        targetPlayerId: null,
        targetIndex: null,
        peekAllMap: {},
        khoshafOptionIndex: null
      };
    }
  }

  function playStateAudio(prevPhase, state) {
    if (state.lastFx && state.lastFx.seq !== lastPlayedFxSeq) {
      lastPlayedFxSeq = state.lastFx.seq;
      const fx = state.lastFx;
      if (fx.type === 'DEAL') {
        for (let i = 0; i < Math.min(8, state.players.length * 2); i++) {
          setTimeout(() => SFX.deal(), i * 70);
        }
      } else if (fx.type === 'PENALTY') {
        SFX.danger();
        triggerScreenFlash('danger');
      } else if (fx.type === 'BASRA_HIT') {
        triggerScreenFlash('gold');
      } else if (fx.type === 'CALL_SKREW') {
        triggerScreenFlash(fx.forced ? 'gold' : 'danger');
      } else if (fx.type === 'CANNON') {
        triggerScreenFlash('danger');
      } else if (fx.type === 'SERVE_DRINK') {
        SFX.serveDrink();
      } else if (fx.type === 'SIP_DRINK') {
        SFX.sipDrink();
      } else if (fx.type === 'SERVE_SMOKE') {
        SFX.serveSmoke();
      } else if (fx.type === 'PUFF_SHISHA') {
        SFX.shishaPuff();
      } else if (fx.type === 'PUFF_CIG') {
        SFX.cigPuff();
      } else if (fx.type === 'MESAHARATY_START') {
        SFX.mesaharaty();
        triggerScreenFlash('gold');
        showToast(fx.instant ? '🥁 المسحراتي! سكرو إجباري على الكل بدون تدبيل!' : '🥁 المسحراتي نزل! مهلة للبحث عن (الحرامي)');
      } else if (fx.type === 'MESAHARATY_CANCELLED') {
        SFX.basra();
        triggerScreenFlash('emerald');
        showToast(state.lastEvent || '🕵️ الحرامي أوقف السكرو الإجباري!');
      }
    }
    if (state.lastEvent && state.lastEvent !== lastLogText) {
      lastLogText = state.lastEvent;
      if (state.lastEvent.includes('بصرة!')) SFX.basra();
      else if (state.lastEvent.includes('⚠️')) {
        showToast(state.lastEvent);
      } else if (state.lastEvent.includes('سكرو') && (state.phase === 'TURN_START' || state.skrewCallerId)) {
        SFX.skrew();
        if (state.skrewCallerId) showToast(state.lastEvent);
      } else if (state.lastEvent.includes('المدفع')) {
        SFX.skrew();
        showToast(state.lastEvent);
      } else if (state.lastEvent.includes('سحب')) {
        SFX.draw();
      }
    }
    if (prevPhase !== 'MATCH_END' && state.phase === 'MATCH_END') {
      SFX.win();
    }
  }

  // --- PWA Registration ---
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    $('btn-install-pwa').classList.remove('hidden');
  });
  $('btn-install-pwa').addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    $('btn-install-pwa').classList.add('hidden');
  });

  // --- Home & Lobby Handlers (Unified compact rules settings for Offline & Online) ---
  function readRulesSettings(prefix) {
    const thiefOpt = $(`${prefix}-thief-option`)?.value || 'disabled';
    return {
      totalRounds: Number($(`${prefix}-rounds`)?.value) || 5,
      lastRoundMode: $(`${prefix}-last-round`)?.value || 'blind_double',
      mesaharatyMode: $(`${prefix}-mesaharaty-mode`)?.value || 'free',
      thiefMode: thiefOpt === 'active' ? 'active' : 'disabled',
      allowThiefCancelMesaharaty: thiefOpt === 'cancel',
      basraMode: $(`${prefix}-basra-mode`)?.value || 'active_turn',
      enableKoozDouble: $(`${prefix}-kooz-double`) ? $(`${prefix}-kooz-double`).checked : true,
      protectSkrewCaller: $(`${prefix}-protect-skrew`) ? $(`${prefix}-protect-skrew`).checked : true
    };
  }

  function readOfflineSettings() {
    return {
      playerName: $('off-name').value.trim() || 'أنت',
      botCount: Number($('off-bots').value),
      botDifficulty: $('off-diff').value,
      venue: selectedOfflineVenue,
      includeRamadan: $('off-ramadan').checked,
      enableDrinks: $('off-drinks').checked,
      ...readRulesSettings('off')
    };
  }

  $('btn-start-offline').addEventListener('click', () => {
    SFX.flip();
    client.startOffline(readOfflineSettings());
  });

  $('btn-create-room').addEventListener('click', () => {
    showToast('جاري إنشاء الغرفة...');
    client.createRoom({
      serverUrl: $('on-server-url').value,
      playerName: $('on-name').value.trim() || 'المضيف',
      includeRamadan: true,
      enableDrinks: true,
      venue: selectedOfflineVenue,
      botCount: 0
    });
  });

  $('btn-join-room').addEventListener('click', () => {
    const code = $('join-code').value.trim().toUpperCase();
    if (!code) {
      showToast('أدخل كود الغرفة');
      return;
    }
    showToast('جاري الدخول للغرفة...');
    client.joinRoom({
      serverUrl: $('on-server-url').value,
      roomCode: code,
      playerName: $('on-name').value.trim() || 'لاعب'
    });
  });

  $('btn-copy-code').addEventListener('click', () => {
    if (!currentRoom) return;
    const code = currentRoom.code;
    navigator.clipboard?.writeText(code).catch(() => {});
    if (navigator.vibrate) navigator.vibrate(50);
    showToast(`✅ تم نسخ الكود: ${code}`);
  });

  $('btn-copy-invite').addEventListener('click', () => {
    if (!currentRoom) return;
    const isLocalHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
    const base = (!isLocalHost || !currentRoom.publicUrl) ? window.location.origin : currentRoom.publicUrl;
    const url = `${base}/?room=${currentRoom.code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    if (navigator.vibrate) navigator.vibrate([50, 30, 50]);
    showToast(`🔗 تم نسخ رابط الدعوة!`);
  });

  $('btn-start-tunnel').addEventListener('click', async () => {
    const btn = $('btn-start-tunnel');
    btn.disabled = true;
    btn.textContent = 'جاري إنشاء الرابط...';
    try {
      const resp = await fetch('/api/tunnel/start', { method: 'POST' });
      const data = await resp.json();
      if (data.status === 'ready' && data.url) {
        const inviteUrl = `${data.url}/?room=${currentRoom ? currentRoom.code : ''}`;
        $('tunnel-url').textContent = inviteUrl;
        $('tunnel-link-wrap').classList.remove('hidden');
        showToast('تم إنشاء رابط الإنترنت العام!');
      } else {
        showToast(data.error || 'تعذر إنشاء الرابط العام');
      }
    } catch (_) {
      showToast('خدمة الرابط العام متاحة على السيرفر المحلي فقط');
    } finally {
      btn.disabled = false;
      btn.textContent = '🌐 إنشاء رابط عام';
    }
  });

  $('btn-copy-link').addEventListener('click', () => {
    const txt = $('tunnel-url').textContent;
    if (!txt) return;
    navigator.clipboard?.writeText(txt).catch(() => {});
    showToast('تم نسخ رابط الدعوة!');
  });

  function syncHostSettings() {
    if (!currentRoom || currentRoom.hostId !== youId) return;
    client.updateRoomSettings({
      botCount: Number($('on-bots').value),
      venue: $('on-venue').value,
      includeRamadan: $('on-ramadan').checked,
      enableDrinks: $('on-drinks').checked,
      ...readRulesSettings('on')
    });
  }
  ['on-bots', 'on-venue', 'on-ramadan', 'on-drinks', 'on-rounds', 'on-last-round', 'on-mesaharaty-mode', 'on-thief-option', 'on-basra-mode', 'on-kooz-double', 'on-protect-skrew'].forEach((id) => {
    const el = $(id);
    if (el) el.addEventListener('change', syncHostSettings);
  });

  $('btn-start-online').addEventListener('click', () => {
    client.startOnlineGame();
  });

  $('btn-leave-lobby').addEventListener('click', () => {
    client.leaveP2pRoom();
    client.destroy();
    currentRoom = null;
    SFX.stopVenue();
    showScreen('home-screen');
  });

  $('btn-exit-game').addEventListener('click', () => {
    client.destroy();
    currentState = null;
    currentRoom = null;
    SFX.stopVenue();
    closeModal();
    showScreen('home-screen');
  });

  $('btn-pause-game').addEventListener('click', () => {
    SFX.flip();
    client.sendAction({ type: 'PAUSE_GAME' });
  });

  $('btn-resume-game').addEventListener('click', () => {
    SFX.flip();
    client.sendAction({ type: 'RESUME_GAME' });
  });

  $('btn-camera-toggle').addEventListener('click', () => {
    if (!scene) return;
    const mode = scene.toggleCameraAngle();
    const label = mode === 'closeup'
      ? '🎥 زوم قريب على الكروت'
      : (mode === 'room' ? '🎥 منظور المكان الكامل 3D' : '🎥 منظور علوي');
    showToast(label);
  });

  $('btn-zoom-in').addEventListener('click', () => {
    if (!scene) return;
    scene.zoomScale = Math.max(0.68, scene.zoomScale - 0.12);
  });

  $('btn-zoom-out').addEventListener('click', () => {
    if (!scene) return;
    scene.zoomScale = Math.min(1.45, scene.zoomScale + 0.12);
  });

  const syncMuteIcon = () => {
    const icon = SFX.isMuted() ? '🔇' : '🔊';
    $('btn-toggle-mute').textContent = icon;
    if ($('btn-home-mute')) $('btn-home-mute').textContent = icon;
  };

  $('btn-toggle-mute').addEventListener('click', () => {
    SFX.toggleMute();
    syncMuteIcon();
  });
  if ($('btn-home-mute')) {
    $('btn-home-mute').addEventListener('click', () => {
      SFX.toggleMute();
      syncMuteIcon();
    });
  }
  syncMuteIcon();

  $('btn-open-rules').addEventListener('click', openRulesModal);
  $('btn-game-rules').addEventListener('click', openRulesModal);
  $('btn-drink-menu').addEventListener('click', openDrinkMenuModal);
  $('btn-sip-drink').addEventListener('click', () => {
    if (!currentState) return;
    client.sendAction({ type: 'SIP_DRINK' });
  });
  $('btn-smoke-menu').addEventListener('click', openSmokeMenuModal);
  $('btn-puff-smoke').addEventListener('click', () => {
    if (!currentState || currentState.settings?.venue !== 'ahwa') return;
    client.sendAction({ type: 'PUFF_SMOKE' });
  });

  function renderLobby() {
    if (!currentRoom) return;
    $('lobby-code').textContent = currentRoom.code;
    const isLocalHost = ['localhost', '127.0.0.1'].includes(window.location.hostname) && !$('on-server-url').value.trim();
    $('tunnel-box').classList.toggle('hidden', !isLocalHost);
    if (currentRoom.publicUrl) {
      $('tunnel-url').textContent = `${currentRoom.publicUrl}/?room=${currentRoom.code}`;
      $('tunnel-link-wrap').classList.remove('hidden');
    }

    const list = $('lobby-members');
    list.innerHTML = '';
    currentRoom.members.forEach((m) => {
      const row = document.createElement('div');
      row.className = 'member-item';
      const role = m.id === currentRoom.hostId ? '👑' : '👤';
      const status = m.connected ? '🟢' : '🔴';
      row.innerHTML = `<span>${role} ${escapeHtml(m.name)}</span><span>${status}</span>`;
      list.appendChild(row);
    });

    const isHost = currentRoom.hostId === youId;
    $('host-controls').classList.toggle('hidden', !isHost);
    $('guest-wait').classList.toggle('hidden', isHost);
    if (isHost) {
      const s = currentRoom.settings || {};
      $('on-bots').value = String(s.botCount || 0);
      $('on-venue').value = s.venue || 'ahwa';
      $('on-ramadan').checked = s.includeRamadan !== false;
      $('on-drinks').checked = s.enableDrinks !== false;
      if ($('on-rounds')) $('on-rounds').value = String(s.totalRounds || 5);
      if ($('on-last-round')) $('on-last-round').value = s.lastRoundMode || 'blind_double';
      if ($('on-mesaharaty-mode')) $('on-mesaharaty-mode').value = s.mesaharatyMode || 'free';
      if ($('on-thief-option')) {
        $('on-thief-option').value = s.allowThiefCancelMesaharaty ? 'cancel' : (s.thiefMode === 'active' ? 'active' : 'disabled');
      }
      if ($('on-basra-mode')) $('on-basra-mode').value = s.basraMode || 'active_turn';
      if ($('on-kooz-double')) $('on-kooz-double').checked = s.enableKoozDouble !== false;
      if ($('on-protect-skrew')) $('on-protect-skrew').checked = s.protectSkrewCaller !== false;
    }

    // Copy room code on click (mobile friendly)
    $('lobby-code').onclick = () => {
      const code = currentRoom.code;
      navigator.clipboard?.writeText(code).catch(() => {});
      if (navigator.vibrate) navigator.vibrate(50);
      showToast(`✅ تم نسخ كود الغرفة: ${code}`);
    };
    $('lobby-code').style.cursor = 'pointer';
    $('lobby-code').title = 'اضغط للنسخ';
  }

  // --- Dock Buttons ---
  function isActiveGameplayPhase() {
    return currentState && ['TURN_START', 'DRAWN_DECISION', 'DRAWN_SWAP_REVEAL', 'ACTION_PENDING'].includes(currentState.phase);
  }

  function isMyTurnInPhase(phase) {
    return currentState && currentState.activePlayerId === youId && currentState.phase === phase;
  }

  $('btn-confirm-swap-drop').addEventListener('click', () => {
    if (!isMyTurnInPhase('DRAWN_SWAP_REVEAL')) return;
    SFX.flip();
    client.sendAction({ type: 'CONFIRM_SWAP_DROP' });
  });

  $('btn-discard-drawn').addEventListener('click', () => {
    if (!isMyTurnInPhase('DRAWN_DECISION')) return;
    SFX.flip();
    client.sendAction({ type: 'DISCARD_DRAWN' });
  });

  $('btn-call-skrew').addEventListener('click', () => {
    if (!isActiveGameplayPhase()) return;
    if (!confirm('🔥 تأكيد إعلان السكرو؟\n\nإذا خسرت: نقاطك تتضاعف ×2!\nإذا كسبت: نقاطك = 0')) return;
    SFX.flip();
    client.sendAction({ type: 'CALL_SKREW' });
  });

  $('btn-peek-ready').addEventListener('click', () => {
    SFX.flip();
    client.sendAction({ type: 'CONFIRM_PEEK' });
  });

  $('btn-basra').addEventListener('click', () => {
    const anytime = currentState?.settings?.basraMode === 'anytime';
    const canTryBasra = currentState && currentState.basraWindow && !currentState.basraWindow.resolved
      && (anytime ? currentState.basraWindow.discardedBy !== youId : isMyTurnInPhase('TURN_START'));
    if (!canTryBasra) return;
    basraSelecting = !basraSelecting;
    syncSceneAndHud();
  });

  $('btn-pass-basra').addEventListener('click', () => {
    basraSelecting = false;
    client.sendAction({ type: 'PASS_BASRA' });
  });

  $('btn-inline-yes').addEventListener('click', () => {
    const pa = currentState?.pendingAction;
    if (pa && pa.playerId === youId && pa.type === 'PEEK_AND_SWAP' && pa.step === 'CONFIRM') {
      SFX.flip();
      client.sendAction({ type: 'ACTION_CONFIRM', doSwap: true });
    }
  });

  $('btn-inline-no').addEventListener('click', () => {
    const pa = currentState?.pendingAction;
    if (pa && pa.playerId === youId && pa.step === 'CONFIRM' && (pa.type === 'PEEK_AND_SWAP' || pa.type === 'THIEF_STEAL')) {
      SFX.flip();
      client.sendAction({ type: 'ACTION_CONFIRM', doSwap: false });
    }
  });

  // --- 3D Hit Handling ---
  function handleSceneHit(hit) {
    if (!currentState || currentState.pauseState) return;

    if (hit.kind === 'CONFIRM_SWAP_DROP') {
      if (isMyTurnInPhase('DRAWN_SWAP_REVEAL')) {
        SFX.flip();
        client.sendAction({ type: 'CONFIRM_SWAP_DROP' });
      }
      return;
    }

    if (hit.kind === 'DECK') {
      if (!isActiveGameplayPhase()) return;
      if (isMyTurnInPhase('DRAWN_DECISION')) {
        if (currentState.drawnFrom === 'discard') {
          SFX.flip();
          client.sendAction({ type: 'DISCARD_DRAWN' });
        }
        return;
      }
      if (isMyTurnInPhase('TURN_START')) SFX.draw();
      client.sendAction({ type: 'DRAW_DECK' });
      return;
    }

    if (hit.kind === 'DISCARD') {
      if (!isActiveGameplayPhase()) return;
      if (isMyTurnInPhase('DRAWN_SWAP_REVEAL')) {
        SFX.flip();
        client.sendAction({ type: 'CONFIRM_SWAP_DROP' });
        return;
      }
      if (isMyTurnInPhase('DRAWN_DECISION')) {
        SFX.flip();
        client.sendAction({ type: 'DISCARD_DRAWN' });
        return;
      }
      if (isMyTurnInPhase('TURN_START')) SFX.flip();
      client.sendAction({ type: 'DRAW_DISCARD' });
      return;
    }

    if (hit.kind === 'DRAWN_CARD') {
      if (isMyTurnInPhase('DRAWN_DECISION')) {
        SFX.flip();
        client.sendAction({ type: 'DISCARD_DRAWN' });
      }
      return;
    }

    if (hit.kind === 'PICK_INITIAL') {
      SFX.flip();
      client.sendAction({ type: 'PICK_INITIAL_CARD', cardIndex: hit.cardIndex });
      return;
    }

    if (hit.kind === 'BASRA_PICK') {
      basraSelecting = false;
      client.sendAction({ type: 'ATTEMPT_BASRA', cardIndex: hit.cardIndex });
      return;
    }

    if (hit.kind === 'SWAP_HAND') {
      SFX.flip();
      client.sendAction({ type: 'SWAP_HAND_CARD', cardIndex: hit.cardIndex });
      return;
    }

    if (hit.kind === 'ACTION_SELF') {
      onSelfCardActionClick(hit.cardIndex);
      return;
    }

    if (hit.kind === 'ACTION_OPP') {
      onOpponentCardClick(hit.playerId, hit.cardIndex);
      return;
    }

    if (hit.kind === 'THIEF_SWAP_OWN') {
      SFX.flip();
      client.sendAction({ type: 'ACTION_CONFIRM', doSwap: true, ownIndex: hit.cardIndex });
      return;
    }

    if (hit.kind === 'SIP_DRINK') {
      client.sendAction({ type: 'SIP_DRINK' });
      return;
    }

    if (hit.kind === 'PUFF_SMOKE') {
      if (currentState.settings?.venue === 'ahwa') {
        client.sendAction({ type: 'PUFF_SMOKE' });
      }
      return;
    }

    if (hit.kind === 'COUNTER_MESAHARATY') {
      client.sendAction({ type: 'COUNTER_MESAHARATY_THIEF', cardIndex: hit.cardIndex });
      return;
    }
  }

  function isSelfCardSelectable(pa) {
    if (!pa || pa.step !== 'SELECT') return false;
    if (pa.type === 'PEEK_ALL' && pa.mode === 'OWN_2') return true;
    return ['PEEK_OWN', 'BLIND_SWAP', 'GIVE_CARD', 'PEEK_AND_SWAP', 'FREE_BASRA'].includes(pa.type);
  }

  function isOpponentCardSelectable(pa) {
    if (!pa || pa.step !== 'SELECT') return false;
    if (pa.type === 'PEEK_ALL') return pa.mode === 'ALL_OPP';
    return ['PEEK_OTHER', 'BLIND_SWAP', 'PEEK_AND_SWAP', 'THIEF_STEAL'].includes(pa.type);
  }

  function syncSceneAndHud() {
    const st = currentState;
    if (!st) return;

    const totalRounds = st.totalRounds || 5;
    $('top-round').textContent = `جولة ${st.round} / ${totalRounds}`;

    const rBadge = $('top-round-badge');
    const badgeParts = [];
    if (st.roundMultiplier > 1) badgeParts.push(`×${st.roundMultiplier}`);
    if (st.isTieBreaker) badgeParts.push('جولة فاصلة');
    if (st.round === 4 && totalRounds === 5) badgeParts.push('بدون إيقاف');
    if (st.round === totalRounds && (st.settings?.lastRoundMode === 'blind_double' || st.settings?.lastRoundMode === 'blind_quad') && !st.isTieBreaker) badgeParts.push('عمياني');
    if (st.settings?.mesaharatyMode === 'hard') badgeParts.push('مسحراتي إجباري');
    if (badgeParts.length > 0) {
      rBadge.textContent = badgeParts.join(' • ');
      rBadge.classList.remove('hidden');
    } else {
      rBadge.classList.add('hidden');
    }

    if (currentRoom) {
      $('top-room-pill').textContent = currentRoom.code;
      $('top-room-pill').classList.remove('hidden');
    } else {
      $('top-room-pill').classList.add('hidden');
    }

    const you = st.players.find((p) => p.id === youId) || st.players[0];

    // Drink HUD bar visibility & state
    const drinksEnabled = st.settings?.enableDrinks !== false;
    const drinksBar = $('hud-drinks-bar');
    if (drinksBar) drinksBar.classList.toggle('hidden', !drinksEnabled);

    const drinkMenuBtn = $('btn-drink-menu');
    const sipBtn = $('btn-sip-drink');
    if (drinkMenuBtn && drinksEnabled) {
      drinkMenuBtn.textContent = `☕ ${you.drinkName || 'مشروبي'}`;
    }
    if (sipBtn && drinksEnabled) {
      const sips = typeof you.drinkSips === 'number' ? you.drinkSips : 5;
      sipBtn.textContent = sips > 0 ? `🥤 اشرب (${sips})` : '🥤 اطلب ثاني';
    }

    // Ahwa-only Shisha & Cigarettes HUD buttons
    const isAhwa = drinksEnabled && st.settings?.venue === 'ahwa';
    const smokeMenuBtn = $('btn-smoke-menu');
    const puffBtn = $('btn-puff-smoke');
    if (smokeMenuBtn && puffBtn) {
      smokeMenuBtn.classList.toggle('hidden', !isAhwa);
      puffBtn.classList.toggle('hidden', !isAhwa);
      if (isAhwa) {
        const isCig = you.smokeKind === 'cigarette';
        smokeMenuBtn.textContent = isCig ? `🚬 ${you.smokeName || 'سجاير'}` : `💨 ${you.smokeName || 'شيشة'}`;
        puffBtn.textContent = isCig ? '🚬 اشرب سيجارة' : '💨 اشرب شيشة';
      }
    }

    // Pause Button State (120s bank per player; Online-only & blocked in Round 4)
    const pauseBtn = $('btn-pause-game');
    const isOfflineMode = !!st.settings?.isOffline;
    pauseBtn.classList.toggle('hidden', isOfflineMode);
    if (!isOfflineMode) {
      const bankSecs = Math.ceil((you.pauseRemainingMs || 0) / 1000);
      const canPause = st.pauseAllowed && !you.pauseExhausted && bankSecs > 0 && !st.pauseState
        && ['INITIAL_PEEK', 'TURN_START', 'DRAWN_DECISION', 'DRAWN_SWAP_REVEAL', 'ACTION_PENDING'].includes(st.phase);
      pauseBtn.disabled = !canPause;
      if (!st.pauseAllowed) {
        pauseBtn.textContent = '🚫 بدون إيقاف';
      } else if (you.pauseExhausted || bankSecs <= 0) {
        pauseBtn.textContent = '⏸ انتهى (0ث)';
      } else {
        pauseBtn.textContent = `⏸ إيقاف (${bankSecs}ث)`;
      }
    }

    // Global Pause Overlay
    const pauseOverlay = $('pause-overlay');
    if (st.pauseState) {
      pauseOverlay.classList.remove('hidden');
      $('pause-title').textContent = `اللعبة متوقفة مؤقتاً — ${st.pauseState.byPlayerName}`;
      $('btn-resume-game').classList.toggle('hidden', st.pauseState.byPlayerId !== you.id);
    } else {
      pauseOverlay.classList.add('hidden');
    }

    const hasLiftedCards = !!(
      st.tablePeek
      || (st.phase === 'INITIAL_PEEK' && (you.initialPeekCount || 0) > 0 && !you.peekReady)
      || (st.drawnCard && (st.phase === 'DRAWN_DECISION' || st.phase === 'DRAWN_SWAP_REVEAL'))
    );
    $('deck-badge').textContent = String(st.deckCount);
    $('deck-badge').classList.toggle('hidden', st.deckCount <= 0 || hasLiftedCards);

    const pa = st.pendingAction && st.pendingAction.playerId === you.id ? st.pendingAction : null;
    const isAnytimeBasra = st.settings?.basraMode === 'anytime';
    const basraOpen = !!(st.basraWindow && !st.basraWindow.resolved && (isAnytimeBasra
      ? (st.basraWindow.discardedBy !== you.id && !['INITIAL_PEEK', 'MULTIPLIER_VOTE', 'MESAHARATY_CHALLENGE', 'ROUND_END', 'MATCH_END'].includes(st.phase))
      : isMyTurnInPhase('TURN_START')));
    const thiefConfirming = !!(pa && pa.type === 'THIEF_STEAL' && pa.step === 'CONFIRM');
    const peekSwapConfirming = !!(pa && pa.type === 'PEEK_AND_SWAP' && pa.step === 'CONFIRM');
    const isProtectedCaller = (pid) => !!(st.settings?.protectSkrewCaller && !st.forcedSkrew && st.skrewCallerId === pid);
    const mustActivateDrawnMesaharaty = st.settings?.mesaharatyMode === 'hard' && st.drawnFrom === 'deck' && st.drawnCard?.key === 'ramadan_mesaharaty';

    scene.syncState(st, you.id, {
      deckClickable: isMyTurnInPhase('TURN_START'),
      discardClickable: isMyTurnInPhase('TURN_START') && !!st.topDiscard,
      getCardInteraction(p, c, cIdx, isSelf) {
        if (!c) return null;
        if (isSelf) {
          if (st.phase === 'MESAHARATY_CHALLENGE') {
            const isThief = !c.hidden && c.key === 'el_haramy';
            return { highlight: isThief ? 2 : 0, selectable: true, hitAction: { kind: 'COUNTER_MESAHARATY', cardIndex: cIdx } };
          }
          if (basraSelecting && basraOpen) {
            return { highlight: 3, selectable: true, hitAction: { kind: 'BASRA_PICK', cardIndex: cIdx } };
          }
          if (st.phase === 'INITIAL_PEEK' && !p.peekReady && c.hidden && (p.initialPeekCount || 0) < 2) {
            return { highlight: 1, selectable: true, hitAction: { kind: 'PICK_INITIAL', cardIndex: cIdx } };
          }
          if (isMyTurnInPhase('DRAWN_DECISION')) {
            if (mustActivateDrawnMesaharaty) return null;
            return { highlight: 1, selectable: true, hitAction: { kind: 'SWAP_HAND', cardIndex: cIdx } };
          }
          if (thiefConfirming) {
            return { highlight: 1, selectable: true, hitAction: { kind: 'THIEF_SWAP_OWN', cardIndex: cIdx } };
          }
          if (isSelfCardSelectable(pa)) {
            const picked = actionPickState.ownIndex === cIdx || (pa.type === 'PEEK_ALL' && actionPickState.ownIndices.includes(cIdx));
            return { highlight: picked ? 2 : 1, selectable: true, hitAction: { kind: 'ACTION_SELF', cardIndex: cIdx } };
          }
          return null;
        }

        if (isOpponentCardSelectable(pa)) {
          if (isProtectedCaller(p.id) && pa.type !== 'PEEK_OTHER' && pa.type !== 'PEEK_ALL') return null;
          const picked = (pa.type === 'PEEK_ALL' && actionPickState.peekAllMap[p.id] === cIdx)
            || (actionPickState.targetPlayerId === p.id && actionPickState.targetIndex === cIdx);
          return { highlight: picked ? 2 : 1, selectable: true, hitAction: { kind: 'ACTION_OPP', playerId: p.id, cardIndex: cIdx } };
        }
        return null;
      }
    });

    const overlays = $('seat-overlays');
    overlays.innerHTML = '';
    seatBadgeEls.clear();
    st.players.forEach((p) => {
      const isSelf = p.id === you.id;
      const isActive = st.activePlayerId === p.id && !['INITIAL_PEEK', 'MULTIPLIER_VOTE', 'ROUND_END', 'MATCH_END'].includes(st.phase);
      const canTargetPlayer = !isSelf && !isProtectedCaller(p.id) && pa && pa.step === 'SELECT' && (pa.type === 'REVEAL_PLAYER' || (pa.type === 'GIVE_CARD' && actionPickState.ownIndex !== null));

      const badge = document.createElement('div');
      badge.className = 'seat-badge'
        + (isActive ? ' active-turn' : '')
        + (canTargetPlayer ? ' targetable' : '');

      const initial = escapeHtml((p.name || 'ل').trim()[0]);
      const thinkingHtml = isActive && p.isBot ? '<span class="thinking-dots"><span></span><span></span><span></span></span>' : '';
      const skrewTag = st.skrewCallerId === p.id ? `<span class="skrew-chip">${isProtectedCaller(p.id) ? '🛡️ سكرو' : 'سكرو'}</span>` : '';
      // Never expose other players' point counts; only show viewer's own cumulative score
      const scoreHtml = isSelf && typeof p.totalScore === 'number'
        ? `<span class="seat-score">${p.totalScore}</span>`
        : '';
      badge.innerHTML = `
        <span class="seat-avatar">${initial}</span>
        <span>${escapeHtml(p.name)}</span>
        ${scoreHtml}
        ${thinkingHtml}
        ${skrewTag}
      `;

      if (canTargetPlayer) {
        badge.addEventListener('click', () => onOpponentPanelClick(p.id));
      }

      overlays.appendChild(badge);
      seatBadgeEls.set(p.id, badge);
    });
    updateOverlayPositions();

    const hint = getMinimalHint(st, you, pa);
    const hintEl = $('dock-hint');
    hintEl.textContent = hint;
    hintEl.classList.toggle('hidden', !hint);

    const showPeekReady = st.phase === 'INITIAL_PEEK' && !you.peekReady && (you.initialPeekCount || 0) === 2;
    $('btn-peek-ready').classList.toggle('hidden', !showPeekReady);

    const showSwapDrop = isMyTurnInPhase('DRAWN_SWAP_REVEAL');
    $('btn-confirm-swap-drop').classList.toggle('hidden', !showSwapDrop);

    const showDiscardBtn = isMyTurnInPhase('DRAWN_DECISION') && st.drawnFrom !== 'discard';
    $('btn-discard-drawn').classList.toggle('hidden', !showDiscardBtn);
    if (showDiscardBtn) {
      $('btn-discard-drawn').textContent = mustActivateDrawnMesaharaty ? '🥁 فعّل المسحراتي فوراً!' : '🗑️ ارمي ع الأرض';
    }

    const canSkrew = isMyTurnInPhase('TURN_START') && st.settings?.mesaharatyMode !== 'hard' && st.skrewCallerId === null && st.turnCount >= st.players.length;
    const skrewBtn = $('btn-call-skrew');
    skrewBtn.classList.toggle('hidden', !canSkrew);
    if (canSkrew && !skrewBtn.dataset.pulseAdded) {
      skrewBtn.dataset.pulseAdded = '1';
      skrewBtn.style.animation = 'pulse-glow 1s infinite';
      const style = document.createElement('style');
      style.textContent = `@keyframes pulse-glow { 0%,100% { box-shadow: 0 0 0 0 rgba(220,38,38,0.7); } 50% { box-shadow: 0 0 0 10px rgba(220,38,38,0); } }`;
      document.head.appendChild(style);
    }

    $('btn-basra').classList.toggle('hidden', !basraOpen);
    $('btn-pass-basra').classList.toggle('hidden', !basraOpen);
    if (basraOpen) {
      $('btn-basra').textContent = basraSelecting ? 'إلغاء' : '💥 بصرة!';
    }

    $('btn-inline-yes').classList.toggle('hidden', !peekSwapConfirming);
    $('btn-inline-no').classList.toggle('hidden', !(peekSwapConfirming || thiefConfirming));
    if (thiefConfirming) {
      $('btn-inline-no').textContent = 'سيبها مكانها';
    } else if (peekSwapConfirming) {
      $('btn-inline-no').textContent = 'سيبهم';
    }

    renderActiveModals(st, you, pa);
  }

  function updateOverlayPositions() {
    if (!scene || !currentState) return;
    for (const [, el] of seatBadgeEls) {
      // Only mutate DOM style when position shifted by >= 0.6px to avoid per-frame layout thrash
    }
    for (const [pid, el] of seatBadgeEls) {
      const pos = scene.getSeatScreenPos(pid);
      if (pos) {
        const rx = Math.round(pos.x * 10) / 10;
        const ry = Math.round(pos.y * 10) / 10;
        if (Math.abs((el._lx ?? -999) - rx) >= 0.6 || Math.abs((el._ly ?? -999) - ry) >= 0.6) {
          el._lx = rx;
          el._ly = ry;
          el.style.left = `${rx}px`;
          el.style.top = `${ry}px`;
        }
        if (el.classList.contains('hidden')) el.classList.remove('hidden');
      }
    }
    const deckBadge = $('deck-badge');
    if (deckBadge && currentState.deckCount > 0) {
      const dp = scene.getDeckScreenPos();
      if (dp) {
        const rx = Math.round(dp.x * 10) / 10;
        const ry = Math.round(dp.y * 10) / 10;
        if (Math.abs((deckBadge._lx ?? -999) - rx) >= 0.6 || Math.abs((deckBadge._ly ?? -999) - ry) >= 0.6) {
          deckBadge._lx = rx;
          deckBadge._ly = ry;
          deckBadge.style.left = `${rx}px`;
          deckBadge.style.top = `${ry}px`;
        }
      }
    }
  }

  function getMinimalHint(st, you, pa) {
    if (st.phase === 'MESAHARATY_CHALLENGE') {
      const hasThief = you.cards.some((c) => c && !c.hidden && c.key === 'el_haramy');
      return hasThief
        ? '🕵️ معاك (الحرامي)! اضغط عليه الآن لإلغاء السكرو الإجباري'
        : '🥁 المسحراتي! 10 ثواني للبحث عن (الحرامي) في ورقك';
    }
    if (basraSelecting) return 'اختر ورقتك المطابقة';
    if (st.phase === 'INITIAL_PEEK' && !you.peekReady) {
      const count = you.initialPeekCount || 0;
      if (count < 2) return `اختر ${2 - count} كارت للرؤية`;
      if (you.peekExpiresAt) {
        const secs = Math.max(0, Math.ceil((you.peekExpiresAt - Date.now()) / 1000));
        return `احفظ الكارتين (${secs}ث)`;
      }
      return '';
    }
    if (st.activePlayerId !== you.id) return '';
    if (st.phase === 'DRAWN_SWAP_REVEAL') {
      return 'شوفت ورقتك! إجباري تنزّلها على الأرض لإتمام التبديل';
    }
    if (st.phase === 'DRAWN_DECISION') {
      return st.drawnFrom === 'discard' ? 'اختر ورقة من ورقك لتبديلها' : 'بدّل بورقة من عندك أو ارمِ';
    }
    if (pa && pa.step === 'SELECT') {
      switch (pa.type) {
        case 'PEEK_OWN': return 'بص في ورقتك';
        case 'PEEK_OTHER': return 'اختر ورقة خصم';
        case 'BLIND_SWAP': return 'اختر ورقة منك وورقة خصم';
        case 'GIVE_CARD': return actionPickState.ownIndex === null ? 'اختر ورقة من عندك' : 'اضغط على الخصم';
        case 'PEEK_AND_SWAP': return 'اختر ورقة منك وورقة خصم';
        case 'THIEF_STEAL': return 'اختر ورقة خصم';
        case 'PEEK_ALL': return `كعب داير (${Object.keys(actionPickState.peekAllMap).length}/${st.players.length - 1})`;
        case 'FREE_BASRA': return 'اختر ورقة لرميها';
        case 'REVEAL_PLAYER': return 'المدفع: اضغط على اسم الخصم';
        default: return '';
      }
    }
    if (pa && pa.step === 'CONFIRM') {
      if (pa.type === 'PEEK_AND_SWAP') return 'شوف وبدّل: تبدّلهم؟';
      if (pa.type === 'THIEF_STEAL') return 'الحرامي: اضغط على ورقتك لتسرق وتبدّل';
    }
    return '';
  }

  // --- Action Click Handlers ---
  function onSelfCardActionClick(idx) {
    const pa = currentState.pendingAction;
    if (!pa) return;
    SFX.flip();

    if (pa.type === 'PEEK_ALL' && pa.mode === 'OWN_2') {
      if (!actionPickState.ownIndices.includes(idx)) {
        actionPickState.ownIndices.push(idx);
      }
      const youP = currentState.players.find((p) => p.id === youId);
      const need = Math.min(2, youP ? youP.cards.filter(Boolean).length : 2);
      if (actionPickState.ownIndices.length >= need) {
        client.sendAction({ type: 'ACTION_SELECT', ownIndices: actionPickState.ownIndices.slice(0, need) });
      } else {
        syncSceneAndHud();
      }
      return;
    }
    if (pa.type === 'PEEK_OWN') {
      client.sendAction({ type: 'ACTION_SELECT', cardIndex: idx });
      return;
    }
    if (pa.type === 'FREE_BASRA') {
      client.sendAction({ type: 'ACTION_SELECT', ownIndex: idx });
      return;
    }
    if (pa.type === 'GIVE_CARD') {
      actionPickState.ownIndex = idx;
      syncSceneAndHud();
      return;
    }
    if (pa.type === 'BLIND_SWAP' || pa.type === 'PEEK_AND_SWAP') {
      actionPickState.ownIndex = idx;
      if (actionPickState.targetPlayerId !== null && actionPickState.targetIndex !== null) {
        client.sendAction({
          type: 'ACTION_SELECT',
          ownIndex: actionPickState.ownIndex,
          targetPlayerId: actionPickState.targetPlayerId,
          targetIndex: actionPickState.targetIndex
        });
      } else {
        syncSceneAndHud();
      }
    }
  }

  function onOpponentPanelClick(oppId) {
    const pa = currentState.pendingAction;
    if (!pa) return;
    SFX.flip();
    if (pa.type === 'REVEAL_PLAYER') {
      client.sendAction({ type: 'ACTION_SELECT', targetPlayerId: oppId });
      return;
    }
    if (pa.type === 'GIVE_CARD' && actionPickState.ownIndex !== null) {
      client.sendAction({
        type: 'ACTION_SELECT',
        ownIndex: actionPickState.ownIndex,
        targetPlayerId: oppId
      });
    }
  }

  function onOpponentCardClick(oppId, cardIdx) {
    const pa = currentState.pendingAction;
    if (!pa) return;
    SFX.flip();

    if (pa.type === 'PEEK_OTHER') {
      client.sendAction({ type: 'ACTION_SELECT', targetPlayerId: oppId, cardIndex: cardIdx });
      return;
    }
    if (pa.type === 'THIEF_STEAL') {
      client.sendAction({ type: 'ACTION_SELECT', targetPlayerId: oppId, targetIndex: cardIdx });
      return;
    }
    if (pa.type === 'PEEK_ALL') {
      actionPickState.peekAllMap[oppId] = cardIdx;
      const needed = currentState.players.length - 1;
      if (Object.keys(actionPickState.peekAllMap).length >= needed) {
        client.sendAction({ type: 'ACTION_SELECT', selections: actionPickState.peekAllMap });
      } else {
        syncSceneAndHud();
      }
      return;
    }
    if (pa.type === 'BLIND_SWAP' || pa.type === 'PEEK_AND_SWAP') {
      actionPickState.targetPlayerId = oppId;
      actionPickState.targetIndex = cardIdx;
      if (actionPickState.ownIndex !== null) {
        client.sendAction({
          type: 'ACTION_SELECT',
          ownIndex: actionPickState.ownIndex,
          targetPlayerId: oppId,
          targetIndex: cardIdx
        });
      } else {
        syncSceneAndHud();
      }
    }
  }

  // --- Modals ---
  function openModal(html) {
    delete $('modal-card').dataset.isRules;
    delete $('modal-card').dataset.isDrinkMenu;
    $('modal-card').innerHTML = html;
    $('modal-backdrop').classList.remove('hidden');
  }

  function closeModal() {
    delete $('modal-card').dataset.isRules;
    delete $('modal-card').dataset.isDrinkMenu;
    $('modal-backdrop').classList.add('hidden');
    $('modal-card').innerHTML = '';
  }

  function renderActiveModals(st, you, pa) {
    // 1. Random Multiplier Round Vote Modal
    if (st.phase === 'MULTIPLIER_VOTE' && st.multiplierVote) {
      const votes = st.multiplierVote.votes || {};
      const myVote = votes[you.id];
      const count2 = Object.values(votes).filter((v) => v === 2).length;
      const count4 = Object.values(votes).filter((v) => v === 4).length;
      const secs = Math.max(0, Math.ceil((st.multiplierVote.expiresAt - Date.now()) / 1000));
      openModal(`
        <h3>🎲 جولة ${st.round} المضاعفة — تصويت!</h3>
        <div style="text-align:center; font-size:0.9rem; color:#fcebc2; line-height:1.5;">
          صوّت هل تكون نقاط هذه الجولة مضروبة في <strong>×2</strong> أو <strong>×4</strong>!<br/>
          <span style="color:var(--gold-bright);">ملاحظة: أقل لاعب في الجولة يتحسب له 0 نقطة ولا يُضرب له شيء.</span>
        </div>
        <div style="text-align:center; font-weight:800; color:var(--gold-bright);">الوقت المتبقي: <span id="vote-timer-secs">${secs}ث</span></div>
        <div class="vote-row">
          <button id="m-vote-2" class="btn btn-maroon vote-btn">${myVote === 2 ? '✓ ' : ''}×2 (${count2})</button>
          <button id="m-vote-4" class="btn btn-gold vote-btn">${myVote === 4 ? '✓ ' : ''}×4 (${count4})</button>
        </div>
      `);
      $('m-vote-2').onclick = () => {
        SFX.flip();
        client.sendAction({ type: 'CAST_MULTIPLIER_VOTE', value: 2 });
      };
      $('m-vote-4').onclick = () => {
        SFX.flip();
        client.sendAction({ type: 'CAST_MULTIPLIER_VOTE', value: 4 });
      };
      return;
    }

    if (pa && pa.type === 'PEEK_ALL' && pa.step === 'MODE') {
      openModal(`
        <h3>🎡 كعب داير — اختر الطريقة</h3>
        <div class="choice-grid">
          <button id="m-kaab-own" class="btn btn-gold">👁️ بص في كارتين من ورقك</button>
          <button id="m-kaab-all" class="btn btn-maroon">🕵️ بص في كارت من كل لاعب</button>
        </div>
      `);
      $('m-kaab-own').onclick = () => {
        SFX.flip();
        closeModal();
        client.sendAction({ type: 'ACTION_SELECT', mode: 'OWN_2' });
      };
      $('m-kaab-all').onclick = () => {
        SFX.flip();
        closeModal();
        client.sendAction({ type: 'ACTION_SELECT', mode: 'ALL_OPP' });
      };
      return;
    }

    if (pa && pa.type === 'WILD_ACTION') {
      const WILD_LABELS = {
        PEEK_OWN: '👁️ بص في ورقتك',
        PEEK_OTHER: '🕵️ بص في ورقة غيرك',
        BLIND_SWAP: '🔄 خد وهات',
        GIVE_CARD: '🎁 خد بس',
        PEEK_AND_SWAP: '👀 شوف وبدل',
        PEEK_ALL: '🎡 كعب داير',
        FREE_BASRA: '⚡ بصرة مجانية',
        THIEF_STEAL: '🥷 الحرامي',
        REVEAL_PLAYER: '💣 المدفع (كشف لاعب)',
        DRAW_4_PICK_1: '🥣 الخشاف (اسحب ٤)',
        FORCED_SKREW: '🥁 المسحراتي (سكرو إجباري)'
      };
      const allowed = Array.isArray(pa.availableAbilities) ? pa.availableAbilities : [];
      const choices = allowed.map((ab) => [ab, WILD_LABELS[ab] || ab]);
      openModal(`
        <h3>🃏 على كيفك (من كروت الأكشن اللي على الأرض)</h3>
        <div class="choice-grid">
          ${choices.map(([ab, label]) => `<button class="btn btn-maroon wild-btn" data-ab="${ab}">${label}</button>`).join('')}
        </div>
      `);
      document.querySelectorAll('.wild-btn').forEach((btn) => {
        btn.onclick = () => {
          SFX.flip();
          closeModal();
          client.sendAction({ type: 'ACTION_SELECT', ability: btn.dataset.ab });
        };
      });
      return;
    }

    if (pa && pa.type === 'DRAW_4_PICK_1' && pa.options) {
      const optsHtml = pa.options.map((c, idx) => `
        <div class="modal-card-thumb khoshaf-opt ${actionPickState.khoshafOptionIndex === idx ? 'selected' : ''}" data-idx="${idx}">
          <img src="${getCardThumbUrl(c)}" alt="${escapeHtml(c.title)}" />
        </div>
      `).join('');

      const ownSlotsHtml = actionPickState.khoshafOptionIndex !== null
        ? `<div class="choice-grid">
             ${you.cards.map((c, idx) => (c ? `<button class="btn btn-gold btn-sm khoshaf-own" data-idx="${idx}">بدّل بورقتي #${idx + 1}</button>` : '')).join('')}
           </div>`
        : '';

      openModal(`
        <h3>🥣 الخشاف — اختار 1</h3>
        <div class="peek-showcase">${optsHtml}</div>
        ${ownSlotsHtml}
        <button id="m-khoshaf-skip" class="btn btn-ghost btn-full">رجّع الكروت</button>
      `);

      document.querySelectorAll('.khoshaf-opt').forEach((el) => {
        el.onclick = () => {
          SFX.flip();
          actionPickState.khoshafOptionIndex = Number(el.dataset.idx);
          renderActiveModals(st, you, pa);
        };
      });
      document.querySelectorAll('.khoshaf-own').forEach((b) => {
        b.onclick = () => {
          const optIdx = actionPickState.khoshafOptionIndex;
          closeModal();
          client.sendAction({ type: 'ACTION_SELECT', optionIndex: optIdx, ownIndex: Number(b.dataset.idx) });
        };
      });
      $('m-khoshaf-skip').onclick = () => {
        closeModal();
        client.sendAction({ type: 'ACTION_SELECT', discardAll: true });
      };
      return;
    }

    if (st.phase === 'ROUND_END' || st.phase === 'MATCH_END') {
      const isMatchEnd = st.phase === 'MATCH_END';
      const ordered = st.players.slice().sort((a, b) => (a.totalScore ?? 999) - (b.totalScore ?? 999));
      const rows = ordered.map((p) => {
        const callerTag = st.skrewCallerId === p.id ? ' 🔥' : '';
        const winRoundTag = p.isRoundWinner ? ' 🏆' : '';
        const strip = p.cards.filter(Boolean).map((c) => `<img src="${getCardThumbUrl(c)}" alt="${escapeHtml(c.title)}" />`).join('');
        return `<tr>
          <td>${escapeHtml(p.name)}${callerTag}${winRoundTag}</td>
          <td><div class="mini-hand-strip">${strip}</div></td>
          <td>${p.lastRoundRaw ?? '-'}</td>
          <td>${p.lastRoundApplied ?? '-'}</td>
          <td><strong>${p.totalScore ?? '-'}</strong></td>
        </tr>`;
      }).join('');

      const winner = isMatchEnd ? ordered[0] : (ordered.find((p) => p.isRoundWinner) || ordered[0]);
      const multNote = st.roundMultiplier > 1 ? ` (مضاعفة ×${st.roundMultiplier})` : '';
      const roundWinner = ordered.find((p) => p.lastRoundApplied === 0) || ordered[0];
      const canKoozDouble = !isMatchEnd && st.settings?.enableKoozDouble && !st.koozDoubleRequested && st.lastPlacePlayerId === you.id && !st.isTieBreaker;
      const koozBanner = st.koozDoubleRequested
        ? `<div class="round-winner-banner" style="background:rgba(229,57,53,0.22); border-color:#ff7b7b;">🔥 الكوز طلب الجولة القادمة دبل ×2!</div>`
        : (canKoozDouble ? `<button id="m-kooz-double" class="btn btn-maroon btn-full" style="margin-bottom:8px;">🔥 دبل الكوز (اجعل الجولة القادمة ×2)</button>` : '');
      openModal(`
        <h3>${isMatchEnd ? `🏆 الفائز: ${escapeHtml(winner.name)}` : `📊 نهاية الجولة ${st.round} / ${st.totalRounds || 5}${multNote}`}</h3>
        ${!isMatchEnd ? `<div class="round-winner-banner">🏆 كسب الجولة: <strong>${escapeHtml(roundWinner.name)}</strong> (أقل مجموع = 0 نقطة)${st.forcedSkrew ? ' — 🥁 مسحراتي على الكل بدون تدبيل!' : ''}</div>` : ''}
        ${koozBanner}
        <div style="text-align:center; font-size:0.86rem; color:#fcebc2;">أقل مجموع أوراق في الجولة يتحسب له 0 نقطة${st.forcedSkrew ? ' • المسحراتي يُحسب عادي بدون ×2' : ''}</div>
        <table class="score-table">
          <thead>
            <tr><th>اللاعب</th><th>الأوراق</th><th>الورق</th><th>المحتسب</th><th>الإجمالي</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        ${isMatchEnd
          ? `<button id="m-new-match" class="btn btn-gold btn-full">العودة للقائمة</button>`
          : `<button id="m-next-round" class="btn btn-gold btn-full">${st.isTieBreaker ? 'ابدأ الجولة الفاصلة ⚔️' : 'الجولة التالية ▶'}</button>`
        }
      `);

      const koozBtn = $('m-kooz-double');
      if (koozBtn) {
        koozBtn.onclick = () => {
          SFX.skrew();
          client.sendAction({ type: 'REQUEST_KOOZ_DOUBLE' });
        };
      }

      if (isMatchEnd) {
        $('m-new-match').onclick = () => {
          closeModal();
          client.destroy();
          currentState = null;
          SFX.stopVenue();
          showScreen('home-screen');
        };
      } else {
        $('m-next-round').onclick = () => {
          closeModal();
          client.sendAction({ type: 'NEXT_ROUND' });
        };
      }
      return;
    }

    if (!$('modal-card').dataset.isRules && !$('modal-card').dataset.isDrinkMenu) {
      closeModal();
    }
  }

  function openDrinkMenuModal() {
    if (!currentState) return;
    const venue = currentState.settings?.venue || 'ahwa';
    const menu = (window.SkrewEngine && window.SkrewEngine.DRINK_MENU && window.SkrewEngine.DRINK_MENU[venue]) || [];
    const you = currentState.players.find((p) => p.id === youId) || currentState.players[0];
    const venueNames = {
      ahwa: '🫖 منيو القهوة البلدي',
      cafe: '☕ منيو الكافيه العصري',
      room: '🥤 ضيافة غرفة صاحبي'
    };
    const itemsHtml = menu.map((d) => `
      <button class="drink-item ${you && you.drinkId === d.id ? 'selected' : ''}" data-drink="${escapeHtml(d.id)}">
        <span style="font-size:1.7rem;">${d.icon}</span>
        <span class="drink-swatch" style="background:${escapeHtml(d.color)};"></span>
        <strong style="font-size:0.9rem;">${escapeHtml(d.name)}</strong>
      </button>
    `).join('');

    openModal(`
      <h3>${venueNames[venue] || '☕ قائمة المشروبات'}</h3>
      <div style="text-align:center; font-size:0.84rem; color:#fcebc2;">اختر مشروبك ليظهر في كوبك على الترابيزة (اضغط على الكوب أو 🥤 اشرب في أي وقت)</div>
      <div class="drink-menu-grid">${itemsHtml}</div>
      <button id="m-close-drink" class="btn btn-ghost btn-full">إغلاق</button>
    `);
    $('modal-card').dataset.isDrinkMenu = '1';

    document.querySelectorAll('#modal-card .drink-item').forEach((btn) => {
      btn.onclick = () => {
        const drinkId = btn.dataset.drink;
        delete $('modal-card').dataset.isDrinkMenu;
        closeModal();
        client.sendAction({ type: 'SELECT_DRINK', drinkId });
      };
    });

    $('m-close-drink').onclick = () => {
      delete $('modal-card').dataset.isDrinkMenu;
      closeModal();
    };
  }

  function openSmokeMenuModal() {
    if (!currentState || currentState.settings?.venue !== 'ahwa') return;
    const menu = (window.SkrewEngine && window.SkrewEngine.SMOKE_MENU) || [];
    const you = currentState.players.find((p) => p.id === youId) || currentState.players[0];
    const itemsHtml = menu.map((sm) => `
      <button class="drink-item ${you && you.smokeId === sm.id ? 'selected' : ''}" data-smoke="${escapeHtml(sm.id)}">
        <span style="font-size:1.7rem;">${sm.icon}</span>
        <strong style="font-size:0.9rem;">${escapeHtml(sm.name)}</strong>
        <span style="font-size:0.74rem; color:var(--text-muted);">${escapeHtml(sm.desc)}</span>
      </button>
    `).join('');

    openModal(`
      <h3>💨 شيشة وسجاير القهوة البلدي</h3>
      <div style="text-align:center; font-size:0.84rem; color:#fcebc2;">اطلب شيشة أو علبة سجاير بالطفاية، واضغط على الخرطوم/الطفاية أو زر السحب وقت اللعب</div>
      <div class="drink-menu-grid">${itemsHtml}</div>
      <button id="m-close-smoke" class="btn btn-ghost btn-full">إغلاق</button>
    `);
    $('modal-card').dataset.isDrinkMenu = '1';

    document.querySelectorAll('#modal-card .drink-item[data-smoke]').forEach((btn) => {
      btn.onclick = () => {
        const smokeId = btn.dataset.smoke;
        delete $('modal-card').dataset.isDrinkMenu;
        closeModal();
        client.sendAction({ type: 'SELECT_SMOKE', smokeId });
      };
    });

    $('m-close-smoke').onclick = () => {
      delete $('modal-card').dataset.isDrinkMenu;
      closeModal();
    };
  }

  function openRulesModal() {
    const cardsHtml = Object.values(Cards.CARD_CATALOG).map((c) => `
      <div class="rule-card-row ${c.ramadan ? 'ramadan-card' : ''}">
        <div class="mini-thumb"><img src="${getCardThumbUrl(c)}" alt="${escapeHtml(c.title)}" /></div>
        <div>
          <div style="font-weight:700; color:var(--gold-bright);">
            ${escapeHtml(c.title)} ${c.subtitle ? `— ${escapeHtml(c.subtitle)}` : ''} (${c.count}×)
            ${c.ramadan ? '<span class="ramadan-badge">🌙 رمضان</span>' : ''}
          </div>
          <div style="font-size:0.8rem; color:var(--text-muted);">${escapeHtml(c.desc)}</div>
        </div>
      </div>
    `).join('');

    openModal(`
      <h3>📖 قوانين سكرو الكاملة (النسخة الرمضانية — 64 كارت)</h3>
      <div style="font-size:0.84rem; line-height:1.68; color:#eee;">
        • <strong>5 جولات (أو 3):</strong> يمكنك ضبط الجولة الأخيرة: <strong>عادية / عادي ×2 / عادي ×4 / عمياني ×2 / عمياني ×4</strong>. لو تعادل المتصدرون تُلعب <strong>جولة فاصلة</strong>.<br/>
        • <strong>ثبات أماكن الكروت:</strong> عند عمل بصرة أو إعطاء كارت يبقى مكان باقي الكروت ثابتاً تماماً طوال الجولة بدون إزاحة.<br/>
        • <strong>المسحراتي (سكرو إجباري):</strong> عند لعبه ينهي الجولة <strong>فوراً على الكل بدون دور أخير وبدون تدبيل عقوبة</strong> على اللي سحب الكارت أو غيره.<br/>
        • <strong>الحرامي:</strong> مقفل (قيمة 10)، أو يُبطل المسحراتي (خارج سياق الدور)، أو مفعّل للسرقة.<br/>
        • <strong>كعب داير:</strong> تختار بين النظر لكارتين من ورقك أو كارت من كل خصم.<br/>
        • <strong>على كيفك:</strong> ينفّذ أي أكشن نزل في الأرض (ولو مفيش، يعمل بص في ورقتك أو ورقة غيرك).<br/>
        • <strong>السحب من الأرض:</strong> إجباري تبدّله بأحد كروتك (لا يُرمى مباشرة).<br/>
        • <strong>السكرو الاختياري:</strong> يمنح الباقين دوراً أخيراً ويكون ورق المُعلن محمياً. لو خسره المُعلن تُدبّل نقاطه ×2.<br/>
        • <strong>دبل الكوز:</strong> صاحب المركز الأخير يقدر يخلي الجولة التالية دبل ×2 قبل التوزيع!
      </div>
      <div class="rules-grid">${cardsHtml}</div>
      <button id="m-close-rules" class="btn btn-gold btn-full">إغلاق</button>
    `);
    $('modal-card').dataset.isRules = '1';
    $('m-close-rules').onclick = () => {
      delete $('modal-card').dataset.isRules;
      closeModal();
      if (currentState) syncSceneAndHud();
    };
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
})();
