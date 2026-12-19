(function (globalScope) {
  'use strict';

  const Cards = typeof module !== 'undefined' && module.exports
    ? require('./cards.js')
    : globalScope.SkrewCards;

  const UNIQUE_NO_BASRA = new Set([
    'ramadan_cannon',
    'ramadan_khoshaf',
    'ramadan_mesaharaty',
    'khod_bas',
    'shoof_w_baddel',
    'ala_kefak',
    'el_haramy'
  ]);

  const ABILITY_LABELS = {
    PEEK_OWN: 'بص في ورقتك',
    PEEK_OTHER: 'بص في ورقة غيرك',
    BLIND_SWAP: 'خد وهات',
    GIVE_CARD: 'خد بس',
    PEEK_AND_SWAP: 'شوف وبدّل',
    PEEK_ALL: 'كعب داير',
    FREE_BASRA: 'بصرة مجانية',
    THIEF_STEAL: 'الحرامي',
    WILD_ACTION: 'على كيفك',
    REVEAL_PLAYER: 'المدفع',
    DRAW_4_PICK_1: 'الخشاف',
    FORCED_SKREW: 'المسحراتي'
  };

  const DRINK_MENU = {
    ahwa: [
      { id: 'tea', name: 'شاي كشري', icon: '🫖', color: '#a83412', cupStyle: 'glass' },
      { id: 'mint_tea', name: 'شاي بالنعناع', icon: '🌿', color: '#845916', cupStyle: 'glass' },
      { id: 'milk_tea', name: 'شاي بلبن', icon: '🍵', color: '#c48f60', cupStyle: 'glass' },
      { id: 'turkish_coffee', name: 'قهوة مظبوط', icon: '☕', color: '#3b1e0e', cupStyle: 'demitasse' },
      { id: 'coffee_zyada', name: 'قهوة زيادة', icon: '☕', color: '#4c2814', cupStyle: 'demitasse' },
      { id: 'sahlab', name: 'سحلب بالمكسرات', icon: '🥛', color: '#efe6d5', cupStyle: 'mug' },
      { id: 'helba', name: 'حلبة باللبن', icon: '🍯', color: '#d8ab54', cupStyle: 'mug' },
      { id: 'karkadeh', name: 'عناب ساقع', icon: '🍷', color: '#8f0d24', cupStyle: 'tall' },
      { id: 'tamr', name: 'تمر هندي مثلج', icon: '🧊', color: '#5c2c12', cupStyle: 'tall' },
      { id: 'asab', name: 'عصير قصب', icon: '🎋', color: '#a9b836', cupStyle: 'tall' },
      { id: 'mango', name: 'عصير مانجو', icon: '🥭', color: '#eb9a17', cupStyle: 'tall' },
      { id: 'anise', name: 'يانسون دافئ', icon: '🌼', color: '#d6aa3b', cupStyle: 'glass' }
    ],
    cafe: [
      { id: 'latte', name: 'كافيه لاتيه', icon: '☕', color: '#b58050', cupStyle: 'mug' },
      { id: 'cappuccino', name: 'كابتشينو بالفوم', icon: '🥛', color: '#c9996b', cupStyle: 'mug' },
      { id: 'espresso', name: 'إسبريسو دبل', icon: '⚡', color: '#2b1409', cupStyle: 'demitasse' },
      { id: 'spanish_latte', name: 'سبانش لاتيه', icon: '🧋', color: '#c69262', cupStyle: 'tall' },
      { id: 'mocha', name: 'أيس موكا', icon: '🍫', color: '#5c331c', cupStyle: 'tall' },
      { id: 'caramel_frappe', name: 'فرابتشينو كراميل', icon: '🍮', color: '#ba7a3c', cupStyle: 'tall' },
      { id: 'iced_lemon', name: 'ليمون بالنعناع', icon: '🍋', color: '#9cd656', cupStyle: 'tall' },
      { id: 'berry_smoothie', name: 'سموذي توت', icon: '🫐', color: '#7a205c', cupStyle: 'tall' }
    ],
    room: [
      { id: 'tea', name: 'شاي بلبن', icon: '🍵', color: '#c4966a', cupStyle: 'mug' },
      { id: 'nescafe', name: 'نسكافيه 3×1', icon: '☕', color: '#9c6b43', cupStyle: 'mug' },
      { id: 'hot_choco', name: 'هوت شوكليت', icon: '🍫', color: '#4d2312', cupStyle: 'mug' },
      { id: 'cola', name: 'كولا بالثلج', icon: '🥤', color: '#240c09', cupStyle: 'tall' },
      { id: 'energy', name: 'مشروب طاقة', icon: '⚡', color: '#1b64a8', cupStyle: 'tall' },
      { id: 'iced_coffee', name: 'أيس كوفي', icon: '🧊', color: '#7b4f2b', cupStyle: 'tall' },
      { id: 'mango', name: 'عصير مانجو', icon: '🥭', color: '#eb9a17', cupStyle: 'tall' },
      { id: 'guava', name: 'عصير جوافة', icon: '🍐', color: '#e8e4c8', cupStyle: 'tall' }
    ]
  };

  const SMOKE_MENU = [
    { id: 'shisha_apple', name: 'شيشة تفاحتين', icon: '🍏', kind: 'shisha', desc: 'حجر تفاحتين على الفحم' },
    { id: 'shisha_mint', name: 'شيشة نعناع ساقع', icon: '🌿', kind: 'shisha', desc: 'معسل نعناع فريش' },
    { id: 'shisha_grape', name: 'شيشة عنب وتوت', icon: '🍇', kind: 'shisha', desc: 'ميكس عنب وتوت فاخر' },
    { id: 'shisha_saloom', name: 'شيشة معسل سلوم', icon: '💨', kind: 'shisha', desc: 'شيشة بلدي أصلي' },
    { id: 'cig_classic', name: 'سجاير + طفاية', icon: '🚬', kind: 'cigarette', desc: 'سيجارة على الطفاية قدامك' },
    { id: 'cig_menthol', name: 'سجاير كليك نعناع', icon: '🚬', kind: 'cigarette', desc: 'سيجارة بنعناع وطفاية بلور' }
  ];

  function findSmoke(smokeId) {
    return SMOKE_MENU.find((s) => s.id === smokeId) || SMOKE_MENU[0];
  }

  function getDefaultDrinkForVenue(venue) {
    const list = DRINK_MENU[venue] || DRINK_MENU.ahwa;
    return list[0];
  }

  function findDrink(venue, drinkId) {
    const all = [...DRINK_MENU.ahwa, ...DRINK_MENU.cafe, ...DRINK_MENU.room];
    return all.find((d) => d.id === drinkId) || getDefaultDrinkForVenue(venue);
  }

  function cryptoRand() {
    if (typeof globalScope.crypto !== 'undefined' && typeof globalScope.crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      globalScope.crypto.getRandomValues(buf);
      return buf[0] / 4294967296;
    }
    return Math.random();
  }

  function shuffle(arr, rng) {
    const rand = rng || cryptoRand;
    let copy = arr.slice();
    // Genuine multi-pass shuffle: Fisher-Yates + deck cut + Fisher-Yates
    const passes = rng ? 3 : 5;
    for (let pass = 0; pass < passes; pass++) {
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      if (copy.length > 6) {
        const cut = 2 + Math.floor(rand() * (copy.length - 4));
        copy = copy.slice(cut).concat(copy.slice(0, cut));
      }
    }
    return copy;
  }

  function countCards(player) {
    return player && Array.isArray(player.cards) ? player.cards.filter(Boolean).length : 0;
  }

  function validCardAt(player, idx) {
    return !!(player && Number.isInteger(idx) && idx >= 0 && idx < player.cards.length && player.cards[idx]);
  }

  function removeCardSlot(state, player, idx) {
    const removed = player.cards[idx];
    player.cards[idx] = null;
    if (player.knownMap) delete player.knownMap[idx];
    clearSlotInOppMaps(state, player.id, idx);
    return removed;
  }

  function getLastRoundMultiplier(mode) {
    if (mode === 'quad' || mode === 'blind_quad') return 4;
    if (mode === 'double' || mode === 'blind_double') return 2;
    return 1;
  }

  function isBlindLastRoundMode(mode) {
    return mode === 'blind_double' || mode === 'blind_quad';
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function makeCardSlot(card, revealedToAll) {
    return {
      ...card,
      revealedToAll: !!revealedToAll
    };
  }

  function createGame(config) {
    const cfg = config || {};
    const playersInput = cfg.players && cfg.players.length >= 2
      ? cfg.players
      : [
          { id: 'p1', name: 'أنت', isBot: false },
          { id: 'bot1', name: 'كريم', isBot: true, difficulty: 'medium' },
          { id: 'bot2', name: 'طارق', isBot: true, difficulty: 'medium' },
          { id: 'bot3', name: 'بندق', isBot: true, difficulty: 'easy' }
        ];

    const totalRounds = Number(cfg.totalRounds) === 3 ? 3 : (Number(cfg.totalRounds) || 5);
    const venue = cfg.venue || 'ahwa';
    const settings = {
      includeRamadan: cfg.includeRamadan !== false,
      enableDrinks: cfg.enableDrinks !== false,
      isOffline: !!cfg.isOffline,
      totalRounds,
      venue,
      botDifficulty: cfg.botDifficulty || 'medium',
      basraWindowMs: Number(cfg.basraWindowMs) || 4000,
      peekDurationMs: Number(cfg.peekDurationMs) || 5000,
      turnDurationMs: Number(cfg.turnDurationMs) || 30000,
      pauseBankMs: Number(cfg.pauseBankMs) || 120000,
      voteDurationMs: Number(cfg.voteDurationMs) || 12000,
      mesaharatyDurationMs: Number(cfg.thiefCancelWindowMs !== undefined ? cfg.thiefCancelWindowMs : (cfg.mesaharatyDurationMs || 10000)),
      // Rules settings (clean & unified)
      lastRoundMode: ['normal', 'double', 'quad', 'blind_double', 'blind_quad'].includes(cfg.lastRoundMode) ? cfg.lastRoundMode : 'blind_double',
      enableKoozDouble: cfg.enableKoozDouble !== false,
      mesaharatyMode: cfg.mesaharatyMode === 'hard' ? 'hard' : 'free',
      mesaharatyPlacement: cfg.mesaharatyPlacement === 'random' ? 'random' : 'late60',
      thiefMode: cfg.thiefMode === 'active' ? 'active' : 'disabled',
      allowThiefCancelMesaharaty: cfg.allowThiefCancelMesaharaty === true,
      thiefCancelWindowMs: cfg.thiefCancelWindowMs === 0 ? 0 : (Number(cfg.thiefCancelWindowMs) || 10000),
      cannonDuration: cfg.cannonDuration === '5s' ? '5s' : 'permanent',
      tieRule: cfg.tieRule === 'strict' ? 'strict' : 'friendly',
      protectSkrewCaller: cfg.protectSkrewCaller !== false,
      basraMode: cfg.basraMode === 'anytime' ? 'anytime' : 'active_turn'
    };

    const randomFirstStarter = Number.isInteger(cfg.initialStarterIndex)
      ? ((cfg.initialStarterIndex % playersInput.length) + playersInput.length) % playersInput.length
      : Math.floor(Math.random() * playersInput.length);

    const multiplierRound = -1; // Random multiplier vote removed in favor of explicit last-round ×2 / ×4 setting

    const venueMenu = DRINK_MENU[venue] || DRINK_MENU.ahwa;

    const state = {
      round: 0,
      fxSeq: 0,
      settings,
      multiplierRound,
      roundMultiplier: 1,
      multiplierVote: null,
      koozDoubleRequested: false,
      lastPlacePlayerId: null,
      isTieBreaker: false,
      tieBreakerPlayerIds: [],
      pauseState: null,
      mesaharatyWindow: null,
      roundStarterIndex: randomFirstStarter,
      players: playersInput.map((p, idx) => {
        const initDrink = venueMenu[idx % venueMenu.length];
        return {
          id: p.id || `p_${idx + 1}`,
          name: p.name || `لاعب ${idx + 1}`,
          isBot: !!p.isBot,
          difficulty: p.difficulty || settings.botDifficulty,
          totalScore: 0,
          lastRoundRaw: 0,
          lastRoundApplied: 0,
          cards: [],
          initialPeekIndices: [],
          peekExpiresAt: null,
          peekReady: false,
          pauseRemainingMs: settings.pauseBankMs,
          pauseExhausted: false,
          drinkId: initDrink.id,
          drinkName: initDrink.name,
          drinkColor: initDrink.color,
          drinkStyle: initDrink.cupStyle,
          drinkSips: 5,
          smokeId: venue === 'ahwa' ? 'shisha_apple' : null,
          smokeName: venue === 'ahwa' ? 'شيشة تفاحتين' : null,
          smokeKind: venue === 'ahwa' ? 'shisha' : null,
          smokePuffs: venue === 'ahwa' ? 10 : 0,
          knownMap: {},
          oppKnownMap: {}
        };
      }),
      deck: [],
      discardPile: [],
      phase: 'INIT',
      currentPlayerIndex: randomFirstStarter,
      turnCount: 0,
      turnStartedAt: null,
      turnExpiresAt: null,
      drawnCard: null,
      drawnFrom: null,
      pendingSwapIndex: null,
      pendingAction: null,
      basraWindow: null,
      skrewCallerIndex: null,
      forcedSkrew: false,
      finalTurnsRemaining: 0,
      tablePeek: null,
      lastFx: null,
      lastEvent: '',
      logs: [],
      winnerId: null
    };

    startNextRound(state);
    return state;
  }

  function setFx(state, fx) {
    state.fxSeq += 1;
    state.lastFx = { seq: state.fxSeq, ts: Date.now(), ...fx };
  }

  function addLog(state, text) {
    state.lastEvent = text;
    state.logs.unshift({ ts: Date.now(), text });
    if (state.logs.length > 24) state.logs.length = 24;
  }

  function resetTurnTimer(state) {
    const now = Date.now();
    state.turnStartedAt = now;
    state.turnExpiresAt = now + state.settings.turnDurationMs;
  }

  function clearTurnTimer(state) {
    state.turnStartedAt = null;
    state.turnExpiresAt = null;
  }

  function drawFromDeckInternal(state) {
    if (state.deck.length === 0) {
      if (state.discardPile.length <= 1) return null;
      const top = state.discardPile.pop();
      state.deck = shuffle(state.discardPile);
      state.discardPile = [top];
      addLog(state, 'تمت إعادة خلط الأرض');
    }
    return state.deck.pop() || null;
  }

  function givePenaltyCard(state, player, reason) {
    if (!player) return { ok: false, error: 'لاعب غير موجود' };
    const penalty = drawFromDeckInternal(state);
    if (penalty) {
      player.cards.push(makeCardSlot(penalty, false));
    }
    setFx(state, {
      type: 'PENALTY',
      targetId: player.id,
      cardId: penalty ? penalty.id : null,
      reason
    });
    addLog(state, `⚠️ ${player.name}: ${reason} (+1 كارت)`);
    return { ok: true, penalty: true, matched: false, reason };
  }

  function getDiscardWildAbilities(state) {
    const seen = new Set();
    const list = [];
    for (let i = state.discardPile.length - 1; i >= 0; i--) {
      const c = state.discardPile[i];
      if (c && c.ability && c.ability !== 'WILD_ACTION' && !seen.has(c.ability)) {
        seen.add(c.ability);
        list.push(c.ability);
      }
    }
    return list;
  }

  function startNextRound(state) {
    state.round += 1;
    state.pauseState = null;
    state.mesaharatyWindow = null;

    if (state.round > 1) {
      state.roundStarterIndex = (state.roundStarterIndex + 1) % state.players.length;
    }

    const isLastRound = state.round === state.settings.totalRounds && !state.isTieBreaker;
    const hasKoozDouble = !!state.koozDoubleRequested;
    state.koozDoubleRequested = false;

    const lastMult = isLastRound ? getLastRoundMultiplier(state.settings.lastRoundMode) : 1;
    state.roundMultiplier = lastMult > 1 ? lastMult : (hasKoozDouble ? 2 : 1);
    state.multiplierVote = null;
    beginRoundDeal(state);
  }

  function placeMesaharatyLate(deck, placement) {
    if (placement === 'random') return deck;
    const idx = deck.findIndex((c) => c.key === 'ramadan_mesaharaty');
    if (idx < 0) return deck;
    const [card] = deck.splice(idx, 1);
    // deck.pop() draws from the end, so late 60% of the draw pile lives at indices [0, floor(len * 0.6)]
    const maxPos = Math.max(0, Math.floor(deck.length * 0.6));
    const insertAt = Math.floor(Math.random() * (maxPos + 1));
    deck.splice(insertAt, 0, card);
    return deck;
  }

  function beginRoundDeal(state) {
    let rawDeck = shuffle(Cards.buildDeck({ includeRamadan: state.settings.includeRamadan }));
    rawDeck = placeMesaharatyLate(rawDeck, state.settings.mesaharatyPlacement);
    const isLastRound = state.round === state.settings.totalRounds && !state.isTieBreaker;
    const isRound5NoPeek = isLastRound && isBlindLastRoundMode(state.settings.lastRoundMode);

    state.players.forEach((p) => {
      p.cards = [];
      p.knownMap = {};
      p.oppKnownMap = {};
      p.lastRoundRaw = 0;
      p.lastRoundApplied = 0;
      p.peekExpiresAt = null;
      p.initialPeekIndices = [];
    });

    // Deal round-robin (1 card per player x 4 rounds)
    for (let i = 0; i < 4; i++) {
      state.players.forEach((p) => {
        const card = rawDeck.pop();
        p.cards.push(makeCardSlot(card, false));
      });
    }

    state.players.forEach((p) => {
      if (isRound5NoPeek) {
        p.peekReady = true;
      } else if (p.isBot) {
        const picks = shuffle([0, 1, 2, 3]).slice(0, 2);
        p.initialPeekIndices = picks;
        p.peekReady = true;
        picks.forEach((idx) => {
          const card = p.cards[idx];
          p.knownMap[idx] = { key: card.key, value: card.value, title: card.title };
        });
      } else {
        p.peekReady = false;
      }
    });

    // Rule: never start the discard pile with Mesaharaty; any starting action card is treated as dead
    let firstDiscard = rawDeck.pop();
    if (firstDiscard && firstDiscard.key === 'ramadan_mesaharaty' && rawDeck.length > 0) {
      rawDeck.unshift(firstDiscard);
      rawDeck = placeMesaharatyLate(rawDeck, state.settings.mesaharatyPlacement);
      firstDiscard = rawDeck.pop();
    }
    state.deck = rawDeck;
    state.discardPile = firstDiscard ? [firstDiscard] : [];
    state.currentPlayerIndex = state.roundStarterIndex;
    state.turnCount = 0;
    state.drawnCard = null;
    state.drawnFrom = null;
    state.pendingSwapIndex = null;
    state.pendingAction = null;
    state.basraWindow = null;
    state.mesaharatyWindow = null;
    state.skrewCallerIndex = null;
    state.forcedSkrew = false;
    state.finalTurnsRemaining = 0;
    state.tablePeek = null;

    setFx(state, { type: 'DEAL', round: state.round });

    if (isRound5NoPeek) {
      state.phase = 'TURN_START';
      resetTurnTimer(state);
      const multTag = state.roundMultiplier > 1 ? ` ×${state.roundMultiplier}` : '';
      addLog(state, `الجولة ${state.round} (عمياني دبل${multTag}!) — دور ${state.players[state.currentPlayerIndex].name}`);
    } else {
      clearTurnTimer(state);
      state.phase = 'INITIAL_PEEK';
      const notes = [];
      if (state.isTieBreaker) notes.push('جولة فاصلة!');
      if (state.roundMultiplier > 1) notes.push(`دبل ×${state.roundMultiplier}`);
      if (state.round === 4 && state.settings.totalRounds === 5) notes.push('ممنوع الإيقاف المؤقت');
      const note = notes.length ? ` (${notes.join(' • ')})` : '';
      addLog(state, `الجولة ${state.round}${note} — اختر كارتين`);
    }
  }

  function resolveMultiplierVote(state) {
    if (state.phase !== 'MULTIPLIER_VOTE' || !state.multiplierVote) return { ok: false };
    const votes = Object.values(state.multiplierVote.votes);
    let c2 = 0, c4 = 0;
    votes.forEach((v) => {
      if (v === 4) c4 += 1;
      else c2 += 1;
    });
    const chosen = c4 > c2 ? 4 : (c2 > c4 ? 2 : (Math.random() < 0.5 ? 4 : 2));
    state.roundMultiplier = chosen;
    state.multiplierVote = null;
    addLog(state, `🎲 تم التصويت! الجولة ${state.round} مضروبة ×${chosen}`);
    beginRoundDeal(state);
    return { ok: true, chosen };
  }

  function castMultiplierVote(state, playerId, value) {
    if (state.phase !== 'MULTIPLIER_VOTE' || !state.multiplierVote) {
      return { ok: false, error: 'التصويت مغلق' };
    }
    const p = state.players.find((x) => x.id === playerId);
    if (!p) return { ok: false, error: 'لاعب غير موجود' };
    const mult = Number(value) === 4 ? 4 : 2;
    state.multiplierVote.votes[playerId] = mult;

    const humans = state.players.filter((x) => !x.isBot);
    const allHumansVoted = humans.every((h) => state.multiplierVote.votes[h.id] !== undefined);
    if (allHumansVoted) {
      resolveMultiplierVote(state);
    }
    return { ok: true };
  }

  function isBlindRoundActive(state) {
    return !state.isTieBreaker && state.round === state.settings.totalRounds && isBlindLastRoundMode(state.settings.lastRoundMode);
  }

  function pickInitialCard(state, playerId, cardIndex) {
    if (state.phase !== 'INITIAL_PEEK') {
      if (isBlindRoundActive(state) && state.phase === 'TURN_START') {
        const pBlind = state.players.find((x) => x.id === playerId);
        if (pBlind) {
          givePenaltyCard(state, pBlind, 'محاولة النظر في جولة العمياني (+2)');
          givePenaltyCard(state, pBlind, 'عقوبة العمياني');
          return { ok: true, penalty: true };
        }
      }
      return { ok: false, error: 'ليست مرحلة البداية' };
    }
    if (state.pauseState) return { ok: false, error: 'اللعبة متوقفة مؤقتاً' };
    const p = state.players.find((x) => x.id === playerId);
    if (!p || p.peekReady) return { ok: false, error: 'تم التأكيد بالفعل' };
    const idx = Number(cardIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= p.cards.length) {
      return { ok: false, error: 'كارت غير صالح' };
    }
    if (p.initialPeekIndices.includes(idx)) {
      return { ok: true };
    }
    if (p.initialPeekIndices.length >= 2) {
      return { ok: false, error: 'اخترت كارتين بالفعل' };
    }
    p.initialPeekIndices.push(idx);
    const card = p.cards[idx];
    p.knownMap[idx] = { key: card.key, value: card.value, title: card.title };
    if (p.initialPeekIndices.length === 2) {
      p.peekExpiresAt = Date.now() + state.settings.peekDurationMs;
    }
    setFx(state, { type: 'PEEK_FLIP', actorId: p.id, targetId: p.id, cardIndex: idx });
    return { ok: true };
  }

  function confirmInitialPeek(state, playerId) {
    if (state.phase !== 'INITIAL_PEEK') return { ok: false, error: 'ليست مرحلة المعاينة' };
    if (state.pauseState) return { ok: false, error: 'اللعبة متوقفة مؤقتاً' };
    const p = state.players.find((x) => x.id === playerId);
    if (!p) return { ok: false, error: 'لاعب غير موجود' };
    if (p.initialPeekIndices.length < 2) {
      return { ok: false, error: 'اختر كارتين أولاً' };
    }
    p.peekReady = true;
    p.peekExpiresAt = null;
    const allReady = state.players.every((x) => x.peekReady);
    if (allReady) {
      state.phase = 'TURN_START';
      resetTurnTimer(state);
      addLog(state, `دور ${state.players[state.currentPlayerIndex].name}`);
    }
    return { ok: true };
  }

  function forceStartAfterPeek(state) {
    if (state.phase !== 'INITIAL_PEEK') return;
    state.players.forEach((p) => {
      if (p.initialPeekIndices.length === 0) {
        p.initialPeekIndices = [0, 1];
        [0, 1].forEach((idx) => {
          const c = p.cards[idx];
          if (c) p.knownMap[idx] = { key: c.key, value: c.value, title: c.title };
        });
      }
      p.peekReady = true;
      p.peekExpiresAt = null;
    });
    state.phase = 'TURN_START';
    resetTurnTimer(state);
    addLog(state, `دور ${state.players[state.currentPlayerIndex].name}`);
  }

  function getActivePlayer(state) {
    return state.players[state.currentPlayerIndex];
  }

  function openBasraWindow(state, card, discardedBy) {
    if (!card || UNIQUE_NO_BASRA.has(card.key)) {
      state.basraWindow = null;
      return;
    }
    state.basraWindow = {
      cardKey: card.key,
      cardTitle: card.title,
      discardedBy,
      resolved: false,
      openedAt: Date.now()
    };
  }

  function closeBasraWindow(state) {
    if (state.basraWindow) {
      state.basraWindow.resolved = true;
    }
  }

  function checkEmptyHandEnd(state) {
    const emptyPlayer = state.players.find((p) => countCards(p) === 0);
    if (emptyPlayer) {
      addLog(state, `${emptyPlayer.name} خلّص ورقه!`);
      finishRound(state);
      return true;
    }
    return false;
  }

  function advanceTurn(state) {
    if (checkEmptyHandEnd(state)) return;

    state.drawnCard = null;
    state.drawnFrom = null;
    state.pendingSwapIndex = null;
    state.pendingAction = null;

    if (state.skrewCallerIndex !== null) {
      state.finalTurnsRemaining -= 1;
      if (state.finalTurnsRemaining <= 0) {
        finishRound(state);
        return;
      }
    }

    state.turnCount += 1;
    state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
    state.phase = 'TURN_START';
    resetTurnTimer(state);
    addLog(state, `دور ${state.players[state.currentPlayerIndex].name}`);
  }

  function executeSwapDrop(state, active, idx) {
    const oldCard = active.cards[idx];
    const wasFromDiscard = state.drawnFrom === 'discard';
    const newSlot = makeCardSlot(state.drawnCard, false);
    active.cards[idx] = newSlot;
    active.knownMap[idx] = { key: newSlot.key, value: newSlot.value, title: newSlot.title };

    // Watching players/bots saw what open discard card replaced slot idx, or forget old slot knowledge if drawn blind from deck
    state.players.forEach((pl) => {
      if (pl.id === active.id || !pl.oppKnownMap) return;
      const key = `${active.id}:${idx}`;
      if (wasFromDiscard) {
        pl.oppKnownMap[key] = { key: newSlot.key, value: newSlot.value, title: newSlot.title };
      } else {
        delete pl.oppKnownMap[key];
      }
    });

    const thrown = { ...oldCard };
    delete thrown.revealedToAll;
    state.discardPile.push(thrown);
    openBasraWindow(state, thrown, active.id);
    setFx(state, {
      type: 'SWAP_DISCARD',
      actorId: active.id,
      cardIndex: idx,
      inCardId: newSlot.id,
      outCardId: thrown.id
    });
    addLog(state, `${active.name} بدّل ورمى (${thrown.title})`);
    advanceTurn(state);
  }

  function triggerForcedSkrewNow(state, callerName) {
    state.mesaharatyWindow = null;
    state.skrewCallerIndex = null;
    state.forcedSkrew = true;
    state.finalTurnsRemaining = 0;
    state.drawnCard = null;
    state.drawnFrom = null;
    state.pendingAction = null;
    state.tablePeek = null;
    setFx(state, { type: 'CALL_SKREW', actorId: state.players[state.currentPlayerIndex]?.id, forced: true });
    addLog(state, `🥁 سكرو إجباري (المسحراتي)${callerName ? ` من ${callerName}` : ''} على الكل — بدون دور أخير وبدون تدبيل!`);
    finishRound(state);
    return { ok: true, forcedSkrew: true };
  }

  function resolveMesaharatyTimeout(state) {
    if (state.phase !== 'MESAHARATY_CHALLENGE' || !state.mesaharatyWindow) return { ok: false };
    const mw = state.mesaharatyWindow;
    return triggerForcedSkrewNow(state, mw.callerName);
  }

  function counterMesaharatyWithThief(state, playerId, cardIndex) {
    if (state.phase !== 'MESAHARATY_CHALLENGE' || !state.mesaharatyWindow) {
      return { ok: false, error: 'لا يوجد تحدي مسحراتي حالياً' };
    }
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return { ok: false, error: 'لاعب غير موجود' };
    const idx = Number(cardIndex);
    if (!validCardAt(player, idx)) {
      return { ok: false, error: 'ورقة غير صالحة' };
    }

    const chosen = player.cards[idx];
    if (chosen.key === 'el_haramy') {
      removeCardSlot(state, player, idx);
      const thrown = { ...chosen };
      delete thrown.revealedToAll;
      delete thrown.revealedUntil;
      state.discardPile.push(thrown);
      state.mesaharatyWindow = null;
      setFx(state, { type: 'MESAHARATY_CANCELLED', actorId: player.id, cardId: thrown.id });
      if (!checkEmptyHandEnd(state)) {
        // Playing El Haramy cancels Mesaharaty outside normal turn flow:
        // The player who cancels keeps normal turn progression (next turn starts cleanly in TURN_START with full draw/actions)
        advanceTurn(state);
        const nextP = state.players[state.currentPlayerIndex];
        addLog(state, `🥷 ${player.name} نزل (الحرامي) وألغى المسحراتي! اللعب مستمر — دور ${nextP ? nextP.name : ''}`);
      }
      return { ok: true, cancelled: true };
    }

    return givePenaltyCard(state, player, 'ليست ورقة الحرامي');
  }

  function handleTurnTimeout(state) {
    if (state.pauseState) return { ok: false };
    if (state.phase === 'MULTIPLIER_VOTE') {
      return resolveMultiplierVote(state);
    }
    if (state.phase === 'MESAHARATY_CHALLENGE') {
      return resolveMesaharatyTimeout(state);
    }
    if (state.phase === 'INITIAL_PEEK') {
      forceStartAfterPeek(state);
      return { ok: true };
    }
    if (state.phase === 'ROUND_END' || state.phase === 'MATCH_END') {
      return { ok: false };
    }
    const active = getActivePlayer(state);
    if (!active) return { ok: false };

    if (state.phase === 'DRAWN_DECISION') {
      if (state.drawnFrom === 'discard' && countCards(active) > 0) {
        const firstIdx = active.cards.findIndex(Boolean);
        executeSwapDrop(state, active, firstIdx >= 0 ? firstIdx : 0);
        givePenaltyCard(state, active, 'انتهاء الوقت');
        return { ok: true };
      }
      if (state.drawnCard) {
        const card = state.drawnCard;
        state.discardPile.push(card);
        openBasraWindow(state, card, active.id);
        setFx(state, { type: 'DISCARD_DRAWN', actorId: active.id, cardId: card.id });
      }
      givePenaltyCard(state, active, 'انتهاء الوقت');
      advanceTurn(state);
      return { ok: true };
    }

    if (state.phase === 'DRAWN_SWAP_REVEAL') {
      const idx = validCardAt(active, state.pendingSwapIndex) ? state.pendingSwapIndex : active.cards.findIndex(Boolean);
      if (idx >= 0) executeSwapDrop(state, active, idx);
      givePenaltyCard(state, active, 'انتهاء الوقت');
      return { ok: true };
    }

    if (state.phase === 'ACTION_PENDING') {
      if (state.pendingAction && state.pendingAction.type === 'DRAW_4_PICK_1' && state.pendingAction.options) {
        state.deck.unshift(...shuffle(state.pendingAction.options));
      }
      state.tablePeek = null;
      givePenaltyCard(state, active, 'انتهاء الوقت');
      advanceTurn(state);
      return { ok: true };
    }

    givePenaltyCard(state, active, 'انتهاء الوقت');
    advanceTurn(state);
    return { ok: true };
  }

  // --- Global Pause System (120s Bank per Player) ---
  function pauseGame(state, playerId) {
    if (state.settings.isOffline) {
      return { ok: false, error: 'الإيقاف المؤقت متاح في اللعب الأونلاين فقط' };
    }
    if (state.round === 4) {
      return { ok: false, error: 'الجولة الرابعة بدون إيقاف مؤقت تماماً!' };
    }
    if (state.pauseState) {
      return { ok: false, error: 'اللعبة متوقفة مؤقتاً بالفعل' };
    }
    if (!['INITIAL_PEEK', 'TURN_START', 'DRAWN_DECISION', 'DRAWN_SWAP_REVEAL', 'ACTION_PENDING', 'MESAHARATY_CHALLENGE'].includes(state.phase)) {
      return { ok: false, error: 'لا يمكن الإيقاف الآن' };
    }
    const p = state.players.find((x) => x.id === playerId);
    if (!p) return { ok: false, error: 'لاعب غير موجود' };
    if (p.pauseExhausted || p.pauseRemainingMs <= 0) {
      return { ok: false, error: 'استنفدت رصيد الـ 120 ثانية للإيقاف المؤقت!' };
    }

    const now = Date.now();
    const remainingTurnMs = state.turnExpiresAt ? Math.max(500, state.turnExpiresAt - now) : null;
    const remainingMesaharatyMs = state.mesaharatyWindow ? Math.max(500, state.mesaharatyWindow.expiresAt - now) : null;
    if (state.mesaharatyWindow) state.mesaharatyWindow.expiresAt = null;
    const remainingPeekMs = {};
    state.players.forEach((pl) => {
      if (pl.peekExpiresAt) {
        remainingPeekMs[pl.id] = Math.max(500, pl.peekExpiresAt - now);
        pl.peekExpiresAt = null;
      }
    });
    clearTurnTimer(state);

    state.pauseState = {
      byPlayerId: p.id,
      byPlayerName: p.name,
      startedAt: now,
      expiresAt: now + p.pauseRemainingMs,
      remainingTurnMs,
      remainingMesaharatyMs,
      remainingPeekMs
    };
    addLog(state, `⏸ ${p.name} أوقف اللعب مؤقتاً`);
    return { ok: true };
  }

  function restoreFrozenTimers(state, ps) {
    const now = Date.now();
    if (ps.remainingTurnMs && ['TURN_START', 'DRAWN_DECISION', 'DRAWN_SWAP_REVEAL', 'ACTION_PENDING'].includes(state.phase)) {
      state.turnStartedAt = now;
      state.turnExpiresAt = now + ps.remainingTurnMs;
    }
    if (ps.remainingMesaharatyMs && state.phase === 'MESAHARATY_CHALLENGE' && state.mesaharatyWindow) {
      state.mesaharatyWindow.expiresAt = now + ps.remainingMesaharatyMs;
    }
    if (state.phase === 'INITIAL_PEEK' && ps.remainingPeekMs) {
      state.players.forEach((pl) => {
        if (ps.remainingPeekMs[pl.id]) {
          pl.peekExpiresAt = now + ps.remainingPeekMs[pl.id];
        }
      });
    }
  }

  function resumeGame(state, playerId) {
    if (!state.pauseState) return { ok: false, error: 'اللعبة ليست متوقفة' };
    const ps = state.pauseState;
    if (ps.byPlayerId !== playerId) {
      return { ok: false, error: `${ps.byPlayerName} فقط يمكنه استكمال اللعب` };
    }
    const p = state.players.find((x) => x.id === playerId);
    const now = Date.now();
    const used = Math.max(0, now - ps.startedAt);
    state.pauseState = null;

    if (p) {
      p.pauseRemainingMs = Math.max(0, p.pauseRemainingMs - used);
      if (p.pauseRemainingMs <= 0) {
        p.pauseExhausted = true;
        givePenaltyCard(state, p, 'تجاوز 120 ثانية إيقاف مؤقت');
      }
    }

    restoreFrozenTimers(state, ps);
    addLog(state, `▶ استُكمل اللعب`);
    return { ok: true };
  }

  function handlePauseTimeout(state) {
    if (!state.pauseState) return { ok: false };
    const ps = state.pauseState;
    const p = state.players.find((x) => x.id === ps.byPlayerId);
    state.pauseState = null;

    if (p) {
      p.pauseRemainingMs = 0;
      p.pauseExhausted = true;
      givePenaltyCard(state, p, 'تجاوز 120 ثانية إيقاف مؤقت');
    }
    restoreFrozenTimers(state, ps);
    return { ok: true };
  }

  function finishRound(state) {
    state.phase = 'ROUND_END';
    state.pauseState = null;
    state.mesaharatyWindow = null;
    state.drawnCard = null;
    state.drawnFrom = null;
    state.pendingSwapIndex = null;
    state.pendingAction = null;
    state.basraWindow = null;
    state.tablePeek = null;
    clearTurnTimer(state);

    state.players.forEach((p) => {
      p.cards.forEach((c) => {
        if (!c) return;
        c.revealedToAll = true;
        delete c.revealedUntil;
      });
      const raw = p.cards.reduce((sum, c) => sum + (c ? c.value : 0), 0);
      p.lastRoundRaw = raw;
      p.lastRoundApplied = raw;
    });

    const scoringPlayers = state.isTieBreaker && state.tieBreakerPlayerIds.length > 0
      ? state.players.filter((p) => state.tieBreakerPlayerIds.includes(p.id))
      : state.players;
    const minRaw = Math.min(...scoringPlayers.map((p) => p.lastRoundRaw));
    const mult = state.roundMultiplier || 1;

    if (state.forcedSkrew) {
      // Forced Skrew (المسحراتي): applies to EVERYONE with NO doubling penalty on anyone (including whoever drew/played it)!
      const winners = [];
      state.players.forEach((p) => {
        if (p.lastRoundRaw === minRaw) {
          p.lastRoundApplied = 0;
          winners.push(p.name);
        } else {
          p.lastRoundApplied = p.lastRoundRaw * mult;
        }
      });
      const multNote = mult > 1 ? ` (معامل الجولة ×${mult})` : '';
      addLog(state, `🥁 المسحراتي على الكل! ${winners.join(' و ')} أقل مجموع (0)${multNote} — بدون عقوبة تدبيل!`);
    } else if (state.skrewCallerIndex !== null) {
      const caller = state.players[state.skrewCallerIndex];
      const someoneLower = state.players.some(
        (p, idx) => idx !== state.skrewCallerIndex && p.lastRoundRaw < caller.lastRoundRaw
      );
      const someoneEqualOrLower = state.players.some(
        (p, idx) => idx !== state.skrewCallerIndex && p.lastRoundRaw <= caller.lastRoundRaw
      );
      const callerFailed = state.settings.tieRule === 'strict' ? someoneEqualOrLower : someoneLower;

      if (!callerFailed && caller.lastRoundRaw === minRaw) {
        const tiedWinners = [];
        state.players.forEach((p) => {
          if (p.lastRoundRaw === minRaw) {
            p.lastRoundApplied = 0;
            tiedWinners.push(p.name);
          } else {
            p.lastRoundApplied = p.lastRoundRaw * mult;
          }
        });
        addLog(state, `${tiedWinners.join(' و ')} كسب الجولة (0 نقطة)!`);
      } else {
        state.players.forEach((p, idx) => {
          if (idx === state.skrewCallerIndex) {
            p.lastRoundApplied = (p.lastRoundRaw > 0 ? p.lastRoundRaw * 2 : 10) * mult;
          } else if (p.lastRoundRaw === minRaw) {
            p.lastRoundApplied = 0;
          } else {
            p.lastRoundApplied = p.lastRoundRaw * mult;
          }
        });
        addLog(state, `سكرو اتقلبت على ${caller.name}! (×2 عقوبة)`);
      }
    } else {
      const winners = [];
      state.players.forEach((p) => {
        if (p.lastRoundRaw === minRaw) {
          p.lastRoundApplied = 0;
          winners.push(p.name);
        } else {
          p.lastRoundApplied = p.lastRoundRaw * mult;
        }
      });
      addLog(state, `🏆 ${winners.join(' و ')} كسب الجولة (0 نقطة)!`);
    }

    state.players.forEach((p) => {
      if (!state.isTieBreaker || state.tieBreakerPlayerIds.includes(p.id)) {
        p.totalScore += p.lastRoundApplied;
      }
    });

    // Track last place (الكوز) for optional Kooz Double before next round deal
    const byHighest = state.players.slice().sort((a, b) => b.totalScore - a.totalScore);
    state.lastPlacePlayerId = byHighest[0] ? byHighest[0].id : null;
    state.koozDoubleRequested = false;

    if (state.isTieBreaker) {
      state.phase = 'MATCH_END';
      const sortedTb = scoringPlayers.slice().sort((a, b) => a.lastRoundRaw - b.lastRoundRaw);
      state.winnerId = sortedTb[0].id;
      addLog(state, `🏆 بطل الجولة الفاصلة: ${sortedTb[0].name}!`);
      return;
    }

    if (state.round >= state.settings.totalRounds) {
      const sorted = state.players.slice().sort((a, b) => a.totalScore - b.totalScore);
      const lowestTotal = sorted[0].totalScore;
      const tiedLeaders = sorted.filter((p) => p.totalScore === lowestTotal);
      if (tiedLeaders.length > 1) {
        state.tieBreakerPlayerIds = tiedLeaders.map((p) => p.id);
        state.isTieBreaker = true;
        addLog(state, `⚔️ تعادل على الصدارة (${lowestTotal} نقطة) — جولة فاصلة بين ${tiedLeaders.map((p) => p.name).join(' و ')}!`);
        return;
      }
      state.phase = 'MATCH_END';
      state.winnerId = sorted[0].id;
      addLog(state, `🏆 بطل الجولات الـ ${state.settings.totalRounds}: ${sorted[0].name}!`);
    }
  }

  function applyAction(state, playerId, action) {
    if (!action || !action.type) return { ok: false, error: 'أمر غير صالح' };

    // Drink ordering & sipping is allowed anytime during the session without disturbing turns
    if (action.type === 'SELECT_DRINK') {
      const p = state.players.find((x) => x.id === playerId);
      if (!p) return { ok: false, error: 'لاعب غير موجود' };
      const d = findDrink(state.settings.venue, action.drinkId);
      p.drinkId = d.id;
      p.drinkName = d.name;
      p.drinkColor = d.color;
      p.drinkStyle = d.cupStyle;
      p.drinkSips = 5;
      setFx(state, { type: 'SERVE_DRINK', actorId: p.id, drinkId: d.id, drinkName: d.name });
      addLog(state, `${d.icon} ${p.name} طلب ${d.name}`);
      return { ok: true };
    }

    if (action.type === 'SIP_DRINK') {
      const p = state.players.find((x) => x.id === playerId);
      if (!p) return { ok: false, error: 'لاعب غير موجود' };
      if (p.drinkSips <= 0) {
        p.drinkSips = 5;
        setFx(state, { type: 'SERVE_DRINK', actorId: p.id, drinkId: p.drinkId, drinkName: p.drinkName });
        addLog(state, `🫖 ${p.name} جدد مشروبه (${p.drinkName})`);
      } else {
        p.drinkSips -= 1;
        setFx(state, { type: 'SIP_DRINK', actorId: p.id, drinkId: p.drinkId, drinkName: p.drinkName });
      }
      return { ok: true };
    }

    if (action.type === 'SELECT_SMOKE') {
      if (state.settings.venue !== 'ahwa') {
        return { ok: false, error: 'الشيشة والسجاير متاحة في القهوة البلدي فقط' };
      }
      const p = state.players.find((x) => x.id === playerId);
      if (!p) return { ok: false, error: 'لاعب غير موجود' };
      const sm = findSmoke(action.smokeId);
      p.smokeId = sm.id;
      p.smokeName = sm.name;
      p.smokeKind = sm.kind;
      p.smokePuffs = 10;
      setFx(state, { type: 'SERVE_SMOKE', actorId: p.id, smokeId: sm.id, smokeKind: sm.kind, smokeName: sm.name });
      addLog(state, `${sm.icon} ${p.name} طلب ${sm.name}`);
      return { ok: true };
    }

    if (action.type === 'PUFF_SMOKE') {
      if (state.settings.venue !== 'ahwa') {
        return { ok: false, error: 'الشيشة والسجاير متاحة في القهوة البلدي فقط' };
      }
      const p = state.players.find((x) => x.id === playerId);
      if (!p) return { ok: false, error: 'لاعب غير موجود' };
      const sm = findSmoke(p.smokeId);
      if (!p.smokeId) {
        p.smokeId = sm.id;
        p.smokeName = sm.name;
        p.smokeKind = sm.kind;
        p.smokePuffs = 10;
      }
      if (p.smokePuffs <= 0) {
        p.smokePuffs = 10;
      } else {
        p.smokePuffs -= 1;
      }
      setFx(state, {
        type: p.smokeKind === 'cigarette' ? 'PUFF_CIG' : 'PUFF_SHISHA',
        actorId: p.id,
        smokeId: p.smokeId,
        smokeKind: p.smokeKind,
        smokeName: p.smokeName
      });
      return { ok: true };
    }

    if (action.type === 'PAUSE_GAME') {
      return pauseGame(state, playerId);
    }
    if (action.type === 'RESUME_GAME') {
      return resumeGame(state, playerId);
    }
    if (action.type === 'PAUSE_TIMEOUT') {
      return handlePauseTimeout(state);
    }

    if (state.pauseState) {
      return { ok: false, error: `اللعبة متوقفة مؤقتاً بواسطة ${state.pauseState.byPlayerName}` };
    }

    if (action.type === 'CAST_MULTIPLIER_VOTE') {
      return castMultiplierVote(state, playerId, action.value);
    }

    if (action.type === 'COUNTER_MESAHARATY_THIEF') {
      return counterMesaharatyWithThief(state, playerId, action.cardIndex);
    }

    if (action.type === 'MESAHARATY_TIMEOUT') {
      return resolveMesaharatyTimeout(state);
    }

    if (action.type === 'PICK_INITIAL_CARD') {
      return pickInitialCard(state, playerId, action.cardIndex);
    }

    if (action.type === 'CONFIRM_PEEK') {
      return confirmInitialPeek(state, playerId);
    }

    if (action.type === 'TURN_TIMEOUT') {
      return handleTurnTimeout(state);
    }

    if (action.type === 'TOUCH_CARD_FOUL') {
      return { ok: true, noop: true };
    }

    if (action.type === 'ATTEMPT_BASRA') {
      return handleBasraAttempt(state, playerId, action.cardIndex);
    }

    if (action.type === 'PASS_BASRA') {
      closeBasraWindow(state);
      return { ok: true };
    }

    if (action.type === 'REQUEST_KOOZ_DOUBLE') {
      if (state.phase !== 'ROUND_END') return { ok: false, error: 'متاح قبل توزيع الجولة التالية فقط' };
      if (!state.settings.enableKoozDouble) return { ok: false, error: 'دبل الكوز معطّل في إعدادات الغرفة' };
      if (state.lastPlacePlayerId !== playerId) return { ok: false, error: 'صاحب المركز الأخير (الكوز) فقط يطلب الدبل' };
      state.koozDoubleRequested = true;
      const kp = state.players.find((x) => x.id === playerId);
      addLog(state, `🔥 ${kp ? kp.name : 'الكوز'} طلب جعل الجولة القادمة دبل ×2!`);
      return { ok: true };
    }

    if (action.type === 'NEXT_ROUND') {
      if (state.phase !== 'ROUND_END') return { ok: false, error: 'الجولة لم تنته' };
      startNextRound(state);
      return { ok: true };
    }

    if (action.type === 'CLEAR_TABLE_PEEK' || action.type === 'CLEAR_PRIVATE_PEEK') {
      if (state.tablePeek && state.tablePeek.viewerId === playerId) {
        state.tablePeek = null;
      }
      return { ok: true };
    }

    const active = getActivePlayer(state);
    const actingPlayer = state.players.find((p) => p.id === playerId);

    if (state.phase === 'MESAHARATY_CHALLENGE') {
      if (['DRAW_DECK', 'DRAW_DISCARD', 'CALL_SKREW', 'SWAP_HAND_CARD', 'CONFIRM_SWAP_DROP', 'DISCARD_DRAWN'].includes(action.type)) {
        return givePenaltyCard(state, actingPlayer, 'انتظر مهلة المسحراتي أو أنزل الحرامي');
      }
      return { ok: false, error: 'مهلة المسحراتي جارية' };
    }

    if (
      state.phase === 'ACTION_PENDING' &&
      state.pendingAction &&
      state.pendingAction.playerId !== playerId &&
      ['DRAW_DECK', 'DRAW_DISCARD', 'CALL_SKREW', 'SWAP_HAND_CARD', 'CONFIRM_SWAP_DROP', 'DISCARD_DRAWN'].includes(action.type)
    ) {
      return givePenaltyCard(state, actingPlayer, 'لعب قبل تنفيذ أمر الكارت');
    }

    if (active.id !== playerId) {
      if (['DRAW_DECK', 'DRAW_DISCARD', 'CALL_SKREW', 'SWAP_HAND_CARD', 'CONFIRM_SWAP_DROP', 'DISCARD_DRAWN'].includes(action.type)) {
        return givePenaltyCard(state, actingPlayer, 'سحب أو لعب في غير دوره');
      }
      return { ok: false, error: 'ليس دورك' };
    }

    if (state.tablePeek && Date.now() > state.tablePeek.expiresAt) {
      state.tablePeek = null;
    }

    if (state.phase === 'TURN_START') {

      if (action.type === 'DRAW_DECK') {
        closeBasraWindow(state);
        state.tablePeek = null;
        const card = drawFromDeckInternal(state);
        if (!card) {
          finishRound(state);
          return { ok: true };
        }
        state.drawnCard = card;
        state.drawnFrom = 'deck';
        state.phase = 'DRAWN_DECISION';
        setFx(state, { type: 'DRAW_DECK', actorId: active.id, cardId: card.id });
        addLog(state, `${active.name} سحب من الميدان`);
        return { ok: true };
      }

      if (action.type === 'DRAW_DISCARD') {
        closeBasraWindow(state);
        state.tablePeek = null;
        if (state.discardPile.length === 0) {
          return givePenaltyCard(state, active, 'محاولة سحب من أرض فارغة');
        }
        const card = state.discardPile.pop();
        state.drawnCard = card;
        state.drawnFrom = 'discard';
        state.phase = 'DRAWN_DECISION';
        setFx(state, { type: 'DRAW_DISCARD', actorId: active.id, cardId: card.id });
        addLog(state, `${active.name} أخذ (${card.title})`);
        return { ok: true };
      }

      if (action.type === 'CALL_SKREW') {
        if (state.settings.mesaharatyMode === 'hard') {
          return { ok: false, error: 'الوضع الصعب مفعّل: السكرو عن طريق المسحراتي فقط!' };
        }
        if (state.skrewCallerIndex !== null) {
          return givePenaltyCard(state, active, 'إعلان سكرو مكرر');
        }
        if (state.turnCount < state.players.length) {
          return givePenaltyCard(state, active, 'سكرو في أول لفة');
        }
        closeBasraWindow(state);
        state.tablePeek = null;
        state.skrewCallerIndex = state.currentPlayerIndex;
        state.forcedSkrew = false;
        state.finalTurnsRemaining = state.players.length - 1;
        setFx(state, { type: 'CALL_SKREW', actorId: active.id });
        addLog(state, `🔥 ${active.name}: سكرو!`);
        state.turnCount += 1;
        state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
        state.phase = 'TURN_START';
        resetTurnTimer(state);
        return { ok: true };
      }

      return { ok: false, error: 'حركة غير متاحة' };
    }

    if (state.phase === 'DRAWN_DECISION') {
      if (action.type === 'DRAW_DECK' || action.type === 'DRAW_DISCARD') {
        if (state.drawnFrom === 'deck' && action.type === 'DRAW_DISCARD') {
          return applyAction(state, playerId, { type: 'DISCARD_DRAWN' });
        }
        if (state.drawnFrom === 'discard' && action.type === 'DRAW_DECK') {
          return { ok: false, error: 'إجباري تبدّل الكارت اللي أخدته من الأرض بأحد كروتك!' };
        }
        return { ok: true, noop: true };
      }

      if (action.type === 'SWAP_HAND_CARD') {
        if (state.settings.mesaharatyMode === 'hard' && state.drawnFrom === 'deck' && state.drawnCard && state.drawnCard.key === 'ramadan_mesaharaty') {
          return { ok: false, error: 'في الوضع الصعب: المسحراتي إجباري يتفعل فوراً ولا يُبدّل!' };
        }
        const idx = Number(action.cardIndex);
        if (!validCardAt(active, idx)) {
          return { ok: false, error: 'ورقة غير صحيحة' };
        }
        state.pendingSwapIndex = idx;
        state.phase = 'DRAWN_SWAP_REVEAL';
        setFx(state, { type: 'SWAP_PEEK', actorId: active.id, cardIndex: idx });
        addLog(state, `${active.name} كشف ورقته المختارة للتبديل`);
        return { ok: true };
      }

      if (action.type === 'DISCARD_DRAWN') {
        const card = state.drawnCard;
        const fromDiscard = state.drawnFrom === 'discard';
        if (fromDiscard) {
          return { ok: false, error: 'الكارت المأخوذ من الأرض إجباري تبدّله بأحد كروتك (لا يمكن رميه مباشرة)' };
        }
        state.discardPile.push(card);
        state.drawnCard = null;
        state.drawnFrom = null;

        const isDisabledThief = card.ability === 'THIEF_STEAL' && state.settings.thiefMode !== 'active';
        if (card.ability && !isDisabledThief) {
          setFx(state, { type: 'DISCARD_ACTION', actorId: active.id, cardId: card.id, ability: card.ability });
          return startCardAbility(state, active, card.ability, card.title);
        }

        openBasraWindow(state, card, active.id);
        setFx(state, { type: 'DISCARD_DRAWN', actorId: active.id, cardId: card.id });
        addLog(state, isDisabledThief ? `${active.name} رمى الحرامي (كارت مقفل بقيمة 10)` : `${active.name} رمى (${card.title})`);
        advanceTurn(state);
        return { ok: true };
      }

      return { ok: false, error: 'اختر التبديل أو الرمي' };
    }

    if (state.phase === 'DRAWN_SWAP_REVEAL') {
      if (action.type === 'CONFIRM_SWAP_DROP') {
        const idx = state.pendingSwapIndex;
        if (!validCardAt(active, idx)) {
          return { ok: false, error: 'خطأ في التبديل' };
        }
        executeSwapDrop(state, active, idx);
        return { ok: true };
      }

      if (['DRAW_DECK', 'DRAW_DISCARD', 'SWAP_HAND_CARD'].includes(action.type)) {
        return givePenaltyCard(state, active, 'إجباري تنزل الكارت على الأرض الأول');
      }
      return { ok: false, error: 'لازم تنزّل الكارت المكشوف على الأرض لإتمام التبديل' };
    }

    if (state.phase === 'ACTION_PENDING') {
      if (['DRAW_DECK', 'DRAW_DISCARD', 'CALL_SKREW'].includes(action.type)) {
        return givePenaltyCard(state, active, 'لعب خطأ قبل إنهاء قدرة الكارت');
      }
      return resolvePendingAction(state, active, action);
    }

    return { ok: false, error: 'حالة غير صالحة' };
  }

  function startCardAbility(state, actor, ability, sourceTitle) {
    if (ability === 'FORCED_SKREW') {
      if (state.skrewCallerIndex === null) {
        clearTurnTimer(state);
        closeBasraWindow(state);
        state.tablePeek = null;
        if (!state.settings.allowThiefCancelMesaharaty) {
          setFx(state, { type: 'MESAHARATY_START', actorId: actor.id, instant: true });
          return triggerForcedSkrewNow(state, actor.name);
        }
        if (state.settings.thiefCancelWindowMs === 0) {
          // Auto instant check for El Haramy among all players
          let holder = null;
          let thiefIdx = -1;
          for (const pl of state.players) {
            const idx = pl.cards.findIndex((c) => c && c.key === 'el_haramy');
            if (idx >= 0) { holder = pl; thiefIdx = idx; break; }
          }
          if (holder && thiefIdx >= 0) {
            const thrown = removeCardSlot(state, holder, thiefIdx);
            delete thrown.revealedToAll;
            delete thrown.revealedUntil;
            state.discardPile.push(thrown);
            setFx(state, { type: 'MESAHARATY_CANCELLED', actorId: holder.id, cardId: thrown.id });
            addLog(state, `🥷 تم إلغاء المسحراتي تلقائياً بالحرامي مع ${holder.name}!`);
            if (!checkEmptyHandEnd(state)) advanceTurn(state);
            return { ok: true, cancelled: true };
          }
          setFx(state, { type: 'MESAHARATY_START', actorId: actor.id, instant: true });
          return triggerForcedSkrewNow(state, actor.name);
        }
        const secs = Math.round(state.settings.thiefCancelWindowMs / 1000);
        state.phase = 'MESAHARATY_CHALLENGE';
        state.mesaharatyWindow = {
          callerIndex: state.currentPlayerIndex,
          callerId: actor.id,
          callerName: actor.name,
          expiresAt: Date.now() + state.settings.thiefCancelWindowMs
        };
        setFx(state, { type: 'MESAHARATY_START', actorId: actor.id });
        addLog(state, `🥁 ${actor.name} نزل (المسحراتي)! ${secs}ث لإنزال (الحرامي) وإلغاء السكرو!`);
        return { ok: true };
      }
      addLog(state, `${actor.name} رمى (${sourceTitle})`);
      advanceTurn(state);
      return { ok: true };
    }

    if (ability === 'DRAW_4_PICK_1') {
      const options = [];
      for (let i = 0; i < 4; i++) {
        const c = drawFromDeckInternal(state);
        if (c) options.push(c);
      }
      if (options.length === 0) {
        advanceTurn(state);
        return { ok: true };
      }
      state.phase = 'ACTION_PENDING';
      state.pendingAction = {
        type: 'DRAW_4_PICK_1',
        playerId: actor.id,
        step: 'PICK',
        options,
        selections: {}
      };
      addLog(state, `🥣 ${actor.name} لعب الخشاف`);
      return { ok: true };
    }

    if (ability === 'WILD_ACTION') {
      let availableAbilities = getDiscardWildAbilities(state).filter((ab) => (
        ab !== 'THIEF_STEAL' || state.settings.thiefMode === 'active'
      ));
      if (availableAbilities.length === 0) {
        // Rule (Section 5.8): if no action card has been played yet, allow Peek Own or Peek Other
        availableAbilities = ['PEEK_OWN', 'PEEK_OTHER'];
      }
      state.phase = 'ACTION_PENDING';
      state.pendingAction = {
        type: 'WILD_ACTION',
        playerId: actor.id,
        step: 'SELECT',
        availableAbilities,
        selections: {}
      };
      addLog(state, `${actor.name} لعب (${sourceTitle || ABILITY_LABELS[ability]})`);
      return { ok: true };
    }

    state.phase = 'ACTION_PENDING';
    state.pendingAction = {
      type: ability,
      playerId: actor.id,
      step: ability === 'PEEK_ALL' ? 'MODE' : 'SELECT',
      selections: {}
    };
    addLog(state, `${actor.name} لعب (${sourceTitle || ABILITY_LABELS[ability]})`);
    return { ok: true };
  }

  function isSkrewProtectedTarget(state, targetPlayerId) {
    if (!state.settings.protectSkrewCaller || state.forcedSkrew || state.skrewCallerIndex === null) return false;
    const caller = state.players[state.skrewCallerIndex];
    return !!(caller && caller.id === targetPlayerId);
  }

  function resolvePendingAction(state, actor, action) {
    const pa = state.pendingAction;
    if (!pa) return { ok: false, error: 'لا توجد قدرة معلقة' };

    switch (pa.type) {
      case 'WILD_ACTION': {
        const chosen = action.ability;
        const allowed = Array.isArray(pa.availableAbilities) ? pa.availableAbilities : getDiscardWildAbilities(state);
        if (!allowed.includes(chosen)) return { ok: false, error: 'اختار حكم من كروت الأكشن اللي نزلت على الأرض فقط' };
        if (chosen === 'FORCED_SKREW' || chosen === 'DRAW_4_PICK_1') {
          return startCardAbility(state, actor, chosen, `على كيفك (${ABILITY_LABELS[chosen]})`);
        }
        pa.type = chosen;
        pa.step = chosen === 'PEEK_ALL' ? 'MODE' : 'SELECT';
        pa.selections = {};
        addLog(state, `${actor.name}: ${ABILITY_LABELS[chosen]}`);
        return { ok: true };
      }

      case 'PEEK_OWN': {
        const idx = Number(action.cardIndex);
        if (!validCardAt(actor, idx)) {
          return { ok: false, error: 'اختر ورقة من ورقك' };
        }
        const card = actor.cards[idx];
        actor.knownMap[idx] = { key: card.key, value: card.value, title: card.title };
        if (!actor.isBot) {
          state.tablePeek = {
            viewerId: actor.id,
            items: [{ playerId: actor.id, cardIndex: idx }],
            expiresAt: Date.now() + 3500
          };
        }
        setFx(state, { type: 'PEEK_SLOT', actorId: actor.id, targetId: actor.id, cardIndex: idx });
        addLog(state, `👁️ ${actor.name} بص في ورقته`);
        advanceTurn(state);
        return { ok: true };
      }

      case 'PEEK_OTHER': {
        const target = state.players.find((p) => p.id === action.targetPlayerId && p.id !== actor.id);
        const idx = Number(action.cardIndex);
        if (!target || !validCardAt(target, idx)) {
          return { ok: false, error: 'اختر ورقة خصم' };
        }
        const seen = target.cards[idx];
        if (actor.oppKnownMap) {
          actor.oppKnownMap[`${target.id}:${idx}`] = { key: seen.key, value: seen.value, title: seen.title };
        }
        if (!actor.isBot) {
          state.tablePeek = {
            viewerId: actor.id,
            items: [{ playerId: target.id, cardIndex: idx }],
            expiresAt: Date.now() + 3500
          };
        }
        setFx(state, { type: 'PEEK_SLOT', actorId: actor.id, targetId: target.id, cardIndex: idx });
        addLog(state, `🕵️ ${actor.name} بص عند ${target.name}`);
        advanceTurn(state);
        return { ok: true };
      }

      case 'BLIND_SWAP': {
        const ownIdx = Number(action.ownIndex);
        const target = state.players.find((p) => p.id === action.targetPlayerId && p.id !== actor.id);
        const targetIdx = Number(action.targetIndex);
        if (!validCardAt(actor, ownIdx)) {
          return { ok: false, error: 'اختر ورقتك' };
        }
        if (!target || !validCardAt(target, targetIdx)) {
          return { ok: false, error: 'اختر ورقة خصم' };
        }
        if (isSkrewProtectedTarget(state, target.id)) {
          return { ok: false, error: 'ورق مُعلن السكرو محمي خلال الدور الأخير!' };
        }
        const aId = actor.cards[ownIdx].id;
        const bId = target.cards[targetIdx].id;
        clearSlotInOppMaps(state, actor.id, ownIdx);
        clearSlotInOppMaps(state, target.id, targetIdx);
        swapSlots(actor, ownIdx, target, targetIdx);
        setFx(state, { type: 'CROSS_SWAP', actorId: actor.id, targetId: target.id, ownIndex: ownIdx, targetIndex: targetIdx, aId, bId });
        addLog(state, `🔄 ${actor.name} بدّل مع ${target.name}`);
        advanceTurn(state);
        return { ok: true };
      }

      case 'GIVE_CARD': {
        const ownIdx = Number(action.ownIndex);
        const target = state.players.find((p) => p.id === action.targetPlayerId && p.id !== actor.id);
        if (!validCardAt(actor, ownIdx) || !target) {
          return { ok: false, error: 'اختر ورقة وخصم' };
        }
        if (isSkrewProtectedTarget(state, target.id)) {
          return { ok: false, error: 'ورق مُعلن السكرو محمي خلال الدور الأخير!' };
        }
        const given = removeCardSlot(state, actor, ownIdx);
        delete given.revealedToAll;
        delete given.revealedUntil;
        target.cards.push(makeCardSlot(given, false));
        setFx(state, { type: 'GIVE_CARD', actorId: actor.id, targetId: target.id, cardId: given.id });
        addLog(state, `🎁 ${actor.name} أدّى ورقة لـ ${target.name}`);
        advanceTurn(state);
        return { ok: true };
      }

      case 'PEEK_AND_SWAP': {
        if (pa.step === 'SELECT') {
          const ownIdx = Number(action.ownIndex);
          const target = state.players.find((p) => p.id === action.targetPlayerId && p.id !== actor.id);
          const targetIdx = Number(action.targetIndex);
          if (!validCardAt(actor, ownIdx) || !target || !validCardAt(target, targetIdx)) {
            return { ok: false, error: 'اختر ورقتك وورقة خصم' };
          }
          if (isSkrewProtectedTarget(state, target.id)) {
            return { ok: false, error: 'ورق مُعلن السكرو محمي خلال الدور الأخير!' };
          }
          const ownCard = actor.cards[ownIdx];
          const targetCard = target.cards[targetIdx];
          actor.knownMap[ownIdx] = { key: ownCard.key, value: ownCard.value, title: ownCard.title };
          if (actor.oppKnownMap) {
            actor.oppKnownMap[`${target.id}:${targetIdx}`] = { key: targetCard.key, value: targetCard.value, title: targetCard.title };
          }
          pa.step = 'CONFIRM';
          pa.selections = { ownIdx, targetId: target.id, targetIdx, ownCard: clone(ownCard), targetCard: clone(targetCard) };
          if (!actor.isBot) {
            state.tablePeek = {
              viewerId: actor.id,
              items: [
                { playerId: actor.id, cardIndex: ownIdx },
                { playerId: target.id, cardIndex: targetIdx }
              ],
              expiresAt: Date.now() + 15000
            };
          }
          if (actor.isBot) {
            const doSwap = targetCard.value < ownCard.value;
            return resolvePendingAction(state, actor, { type: 'ACTION_CONFIRM', doSwap });
          }
          return { ok: true };
        }
        if (pa.step === 'CONFIRM') {
          state.tablePeek = null;
          const target = state.players.find((p) => p.id === pa.selections.targetId);
          if (action.doSwap && target) {
            const aId = actor.cards[pa.selections.ownIdx]?.id;
            const bId = target.cards[pa.selections.targetIdx]?.id;
            clearSlotInOppMaps(state, actor.id, pa.selections.ownIdx);
            clearSlotInOppMaps(state, target.id, pa.selections.targetIdx);
            swapSlots(actor, pa.selections.ownIdx, target, pa.selections.targetIdx);
            actor.knownMap[pa.selections.ownIdx] = {
              key: pa.selections.targetCard.key,
              value: pa.selections.targetCard.value,
              title: pa.selections.targetCard.title
            };
            if (actor.oppKnownMap) {
              actor.oppKnownMap[`${target.id}:${pa.selections.targetIdx}`] = {
                key: pa.selections.ownCard.key,
                value: pa.selections.ownCard.value,
                title: pa.selections.ownCard.title
              };
            }
            setFx(state, {
              type: 'CROSS_SWAP',
              actorId: actor.id,
              targetId: target.id,
              ownIndex: pa.selections.ownIdx,
              targetIndex: pa.selections.targetIdx,
              aId,
              bId
            });
            addLog(state, `🔄 ${actor.name} شاف وبدّل مع ${target.name}`);
          } else {
            addLog(state, `${actor.name} لم يبدّل`);
          }
          advanceTurn(state);
          return { ok: true };
        }
        return { ok: false, error: 'خطوة غير صالحة' };
      }

      case 'THIEF_STEAL': {
        if (pa.step === 'SELECT') {
          const target = state.players.find((p) => p.id === action.targetPlayerId && p.id !== actor.id);
          const targetIdx = Number(action.targetIndex);
          if (!target || !validCardAt(target, targetIdx)) {
            return { ok: false, error: 'اختر ورقة خصم' };
          }
          if (isSkrewProtectedTarget(state, target.id)) {
            return { ok: false, error: 'ورق مُعلن السكرو محمي خلال الدور الأخير!' };
          }
          const targetCard = target.cards[targetIdx];
          if (actor.oppKnownMap) {
            actor.oppKnownMap[`${target.id}:${targetIdx}`] = { key: targetCard.key, value: targetCard.value, title: targetCard.title };
          }
          pa.step = 'CONFIRM';
          pa.selections = { targetId: target.id, targetIdx, targetCard: clone(targetCard) };
          if (!actor.isBot) {
            state.tablePeek = {
              viewerId: actor.id,
              items: [{ playerId: target.id, cardIndex: targetIdx }],
              expiresAt: Date.now() + 15000
            };
          }
          if (actor.isBot) {
            const worstOwn = findWorstKnownOrRandomIndex(actor);
            const ownVal = actor.knownMap[worstOwn] ? actor.knownMap[worstOwn].value : 7;
            const doSwap = targetCard.value < ownVal;
            return resolvePendingAction(state, actor, { type: 'ACTION_CONFIRM', doSwap, ownIndex: worstOwn });
          }
          return { ok: true };
        }
        if (pa.step === 'CONFIRM') {
          state.tablePeek = null;
          const target = state.players.find((p) => p.id === pa.selections.targetId);
          if (action.doSwap && target) {
            const ownIdx = Number(action.ownIndex);
            if (!validCardAt(actor, ownIdx)) {
              return { ok: false, error: 'اختر ورقة من عندك' };
            }
            const aId = actor.cards[ownIdx]?.id;
            const bId = target.cards[pa.selections.targetIdx]?.id;
            const gaveCard = clone(actor.cards[ownIdx]);
            clearSlotInOppMaps(state, actor.id, ownIdx);
            clearSlotInOppMaps(state, target.id, pa.selections.targetIdx);
            swapSlots(actor, ownIdx, target, pa.selections.targetIdx);
            actor.knownMap[ownIdx] = {
              key: pa.selections.targetCard.key,
              value: pa.selections.targetCard.value,
              title: pa.selections.targetCard.title
            };
            if (actor.oppKnownMap && gaveCard) {
              actor.oppKnownMap[`${target.id}:${pa.selections.targetIdx}`] = {
                key: gaveCard.key,
                value: gaveCard.value,
                title: gaveCard.title
              };
            }
            setFx(state, {
              type: 'CROSS_SWAP',
              actorId: actor.id,
              targetId: target.id,
              ownIndex: ownIdx,
              targetIndex: pa.selections.targetIdx,
              aId,
              bId
            });
            addLog(state, `🥷 ${actor.name} سرق وبدّل مع ${target.name}`);
          } else {
            addLog(state, `${actor.name} لم يسرق`);
          }
          advanceTurn(state);
          return { ok: true };
        }
        return { ok: false, error: 'خطوة غير صالحة' };
      }

      case 'PEEK_ALL': {
        // Supports Option A (OWN_2: peek 2 own cards) AND Option B (ALL_OPP: peek 1 from every opponent)
        if (pa.step === 'MODE') {
          if (action.mode === 'OWN_2' || action.mode === 'ALL_OPP') {
            pa.mode = action.mode;
            pa.step = 'SELECT';
            return { ok: true };
          }
          if (action.selections) {
            pa.mode = 'ALL_OPP';
            pa.step = 'SELECT';
          } else if (Array.isArray(action.ownIndices)) {
            pa.mode = 'OWN_2';
            pa.step = 'SELECT';
          } else {
            return { ok: false, error: 'اختر: كارتين من ورقك أم كارت من كل لاعب' };
          }
        }
        if (pa.mode === 'OWN_2') {
          const ownIndices = Array.isArray(action.ownIndices) ? action.ownIndices.map(Number) : [];
          const uniq = [...new Set(ownIndices)].filter((i) => validCardAt(actor, i));
          const needed = Math.min(2, countCards(actor));
          if (uniq.length < needed) {
            return { ok: false, error: `اختر ${needed} كروت مختلفة من ورقك` };
          }
          const picked = uniq.slice(0, needed);
          const items = [];
          picked.forEach((idx) => {
            const cSeen = actor.cards[idx];
            if (cSeen) {
              actor.knownMap[idx] = { key: cSeen.key, value: cSeen.value, title: cSeen.title };
              items.push({ playerId: actor.id, cardIndex: idx });
            }
          });
          if (!actor.isBot) {
            state.tablePeek = { viewerId: actor.id, items, expiresAt: Date.now() + 4000 };
          }
          setFx(state, { type: 'PEEK_ALL', actorId: actor.id });
          addLog(state, `🎡 ${actor.name}: كعب داير (بص في ورقتين من ورقه)!`);
          advanceTurn(state);
          return { ok: true };
        }
        const selections = action.selections || {};
        const opponents = state.players.filter((p) => p.id !== actor.id);
        const items = [];
        for (const opp of opponents) {
          if (countCards(opp) === 0) continue;
          const idx = Number(selections[opp.id]);
          if (!validCardAt(opp, idx)) {
            return { ok: false, error: `اختر ورقة من ${opp.name}` };
          }
          const cSeen = opp.cards[idx];
          if (actor.oppKnownMap && cSeen) {
            actor.oppKnownMap[`${opp.id}:${idx}`] = { key: cSeen.key, value: cSeen.value, title: cSeen.title };
          }
          items.push({ playerId: opp.id, cardIndex: idx });
        }
        if (!actor.isBot) {
          state.tablePeek = {
            viewerId: actor.id,
            items,
            expiresAt: Date.now() + 4000
          };
        }
        setFx(state, { type: 'PEEK_ALL', actorId: actor.id });
        addLog(state, `🎡 ${actor.name}: كعب داير!`);
        advanceTurn(state);
        return { ok: true };
      }

      case 'FREE_BASRA': {
        const ownIdx = Number(action.ownIndex);
        if (!validCardAt(actor, ownIdx)) {
          return { ok: false, error: 'اختر ورقة من ورقك' };
        }
        if (state.settings.thiefMode === 'active' && actor.cards[ownIdx].key === 'el_haramy') {
          return { ok: false, error: 'لا يمكن رمي كارت الحرامي بالبصرة في وضع الحرامي المفعّل!' };
        }
        const removed = removeCardSlot(state, actor, ownIdx);
        delete removed.revealedToAll;
        delete removed.revealedUntil;
        state.discardPile.push(removed);
        openBasraWindow(state, removed, actor.id);
        setFx(state, { type: 'BASRA_HIT', actorId: actor.id, cardId: removed.id });
        addLog(state, `⚡ ${actor.name} رمى (${removed.title})`);
        advanceTurn(state);
        return { ok: true };
      }

      case 'REVEAL_PLAYER': {
        const target = state.players.find((p) => p.id === action.targetPlayerId && p.id !== actor.id);
        if (!target) return { ok: false, error: 'اختر خصماً' };
        if (isSkrewProtectedTarget(state, target.id)) {
          return { ok: false, error: 'ورق مُعلن السكرو محمي خلال الدور الأخير!' };
        }
        const expAt = state.settings.cannonDuration === '5s' ? Date.now() + 5000 : null;
        target.cards.forEach((c, idx) => {
          if (!c) return;
          c.revealedToAll = true;
          if (expAt) c.revealedUntil = expAt;
          else delete c.revealedUntil;
          state.players.forEach((pl) => {
            if (pl.id !== target.id && pl.oppKnownMap) {
              pl.oppKnownMap[`${target.id}:${idx}`] = { key: c.key, value: c.value, title: c.title };
            }
          });
        });
        setFx(state, { type: 'CANNON', actorId: actor.id, targetId: target.id });
        addLog(state, `💣 المدفع على ${target.name}${expAt ? ' (5 ثوانٍ)' : ''}!`);
        advanceTurn(state);
        return { ok: true };
      }

      case 'DRAW_4_PICK_1': {
        const optIdx = Number(action.optionIndex);
        if (action.discardAll) {
          state.deck.unshift(...shuffle(pa.options));
          addLog(state, `${actor.name} أرجع ورق الخشاف`);
          advanceTurn(state);
          return { ok: true };
        }
        if (!Number.isInteger(optIdx) || optIdx < 0 || optIdx >= pa.options.length) {
          return { ok: false, error: 'اختر ورقة' };
        }
        const ownIdx = Number(action.ownIndex);
        if (!validCardAt(actor, ownIdx)) {
          return { ok: false, error: 'اختر ورقة للتبديل' };
        }
        const chosenCard = pa.options[optIdx];
        const remaining = pa.options.filter((_, i) => i !== optIdx);
        state.deck.unshift(...shuffle(remaining));

        state.drawnCard = chosenCard;
        executeSwapDrop(state, actor, ownIdx);
        return { ok: true };
      }

      default:
        return { ok: false, error: 'قدرة غير معروفة' };
    }
  }

  function swapSlots(playerA, idxA, playerB, idxB) {
    const cardA = playerA.cards[idxA];
    const cardB = playerB.cards[idxB];
    const revA = !!(cardB && cardB.revealedToAll);
    const revB = !!(cardA && cardA.revealedToAll);
    playerA.cards[idxA] = makeCardSlot(cardB, revA);
    playerB.cards[idxB] = makeCardSlot(cardA, revB);
    if (revA) {
      playerA.knownMap[idxA] = { key: cardB.key, value: cardB.value, title: cardB.title };
    } else {
      delete playerA.knownMap[idxA];
    }
    if (revB) {
      playerB.knownMap[idxB] = { key: cardA.key, value: cardA.value, title: cardA.title };
    } else {
      delete playerB.knownMap[idxB];
    }
  }

  function rebuildMemoryAfterRemoval(player, removedIdx) {
    const nextMap = {};
    Object.keys(player.knownMap).forEach((k) => {
      const idx = Number(k);
      if (idx < removedIdx) nextMap[idx] = player.knownMap[idx];
      else if (idx > removedIdx) nextMap[idx - 1] = player.knownMap[idx];
    });
    player.knownMap = nextMap;
  }

  function clearSlotInOppMaps(state, targetPlayerId, slotIdx) {
    const k = `${targetPlayerId}:${slotIdx}`;
    state.players.forEach((pl) => {
      if (pl.oppKnownMap) delete pl.oppKnownMap[k];
    });
  }

  function rebuildOppMapsAfterRemoval(state, targetPlayerId, removedIdx) {
    const prefix = `${targetPlayerId}:`;
    state.players.forEach((pl) => {
      if (!pl.oppKnownMap) return;
      const next = {};
      Object.keys(pl.oppKnownMap).forEach((k) => {
        if (!k.startsWith(prefix)) {
          next[k] = pl.oppKnownMap[k];
          return;
        }
        const idx = Number(k.slice(prefix.length));
        if (idx < removedIdx) next[k] = pl.oppKnownMap[k];
        else if (idx > removedIdx) next[`${prefix}${idx - 1}`] = pl.oppKnownMap[k];
      });
      pl.oppKnownMap = next;
    });
  }

  function handleBasraAttempt(state, playerId, cardIndex) {
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return { ok: false, error: 'لاعب غير موجود' };
    if (['ROUND_END', 'MATCH_END', 'INITIAL_PEEK', 'MULTIPLIER_VOTE', 'MESAHARATY_CHALLENGE'].includes(state.phase)) {
      return { ok: false, error: 'غير متاح الآن' };
    }

    const active = getActivePlayer(state);
    if (state.settings.basraMode === 'anytime') {
      if (state.basraWindow && state.basraWindow.discardedBy === playerId) {
        return { ok: false, error: 'لا يمكنك البصر على نفس الكارت الذي رميته' };
      }
    } else if (!active || active.id !== playerId || state.phase !== 'TURN_START') {
      return givePenaltyCard(state, player, 'بصرة في غير دورك');
    }

    if (!state.basraWindow || state.basraWindow.resolved) {
      return givePenaltyCard(state, player, 'بصرة بعد فوات الفرصة');
    }
    if (UNIQUE_NO_BASRA.has(state.basraWindow.cardKey)) {
      return { ok: false, error: 'ممنوع البصرة على الكروت الفريدة!' };
    }

    const idx = Number(cardIndex);
    if (!validCardAt(player, idx)) {
      return { ok: false, error: 'ورقة غير صالحة' };
    }

    const chosen = player.cards[idx];
    if (chosen.key === state.basraWindow.cardKey) {
      removeCardSlot(state, player, idx);
      const thrown = { ...chosen };
      delete thrown.revealedToAll;
      delete thrown.revealedUntil;
      state.discardPile.push(thrown);
      state.basraWindow.resolved = true;
      setFx(state, { type: 'BASRA_HIT', actorId: player.id, cardId: thrown.id });
      addLog(state, `💥 بصرة! ${player.name} رمى (${thrown.title})`);
      checkEmptyHandEnd(state);
      return { ok: true, matched: true };
    }

    return givePenaltyCard(state, player, 'بصرة غلط');
  }

  function findWorstKnownOrRandomIndex(bot) {
    // Prefer discarding known high cards >= 6, else probe an unknown slot before risking low known cards (<= 3)
    let bestKnownHighIdx = -1;
    let bestKnownHighVal = 5;
    let unknownIdx = -1;
    let fallbackIdx = 0;
    let fallbackVal = -999;

    for (let i = 0; i < bot.cards.length; i++) {
      if (!bot.cards[i]) continue;
      const mem = bot.knownMap[i];
      if (!mem) {
        if (unknownIdx === -1) unknownIdx = i;
        if (6 > fallbackVal) {
          fallbackVal = 6;
          fallbackIdx = i;
        }
      } else {
        if (mem.value > bestKnownHighVal) {
          bestKnownHighVal = mem.value;
          bestKnownHighIdx = i;
        }
        if (mem.value > fallbackVal) {
          fallbackVal = mem.value;
          fallbackIdx = i;
        }
      }
    }
    if (bestKnownHighIdx >= 0) return bestKnownHighIdx;
    if (unknownIdx >= 0) return unknownIdx;
    return fallbackIdx;
  }

  function estimateOpponentHand(bot, opp, turnCount, totalPlayers) {
    const oppMap = bot.oppKnownMap || {};
    const avgUnknown = turnCount >= totalPlayers * 2 ? 3.8 : 4.8;
    let est = 0;
    let knownOpp = 0;
    let lowestKnownVal = 99;
    let lowestKnownIdx = -1;
    let firstUnknownIdx = -1;

    for (let i = 0; i < opp.cards.length; i++) {
      const c = opp.cards[i];
      if (!c) continue;
      const known = c.revealedToAll ? c : oppMap[`${opp.id}:${i}`];
      if (known) {
        est += known.value;
        knownOpp += 1;
        if (known.value < lowestKnownVal) {
          lowestKnownVal = known.value;
          lowestKnownIdx = i;
        }
      } else {
        est += avgUnknown;
        if (firstUnknownIdx === -1) firstUnknownIdx = i;
      }
    }
    return { est, knownOpp, lowestKnownVal, lowestKnownIdx, firstUnknownIdx };
  }

  function estimateBotHandScore(bot) {
    let total = 0;
    for (let i = 0; i < bot.cards.length; i++) {
      if (!bot.cards[i]) continue;
      total += bot.knownMap[i] ? bot.knownMap[i].value : 6;
    }
    return total;
  }

  function computeBotAction(state, botId) {
    if (state.pauseState) return null;
    const bot = state.players.find((p) => p.id === botId);
    if (!bot || !bot.isBot) return null;

    // During Mesaharaty challenge, any bot holding الحرامي drops it to cancel Forced Skrew!
    if (state.phase === 'MESAHARATY_CHALLENGE') {
      const thiefIdx = bot.cards.findIndex((c) => c && c.key === 'el_haramy');
      if (thiefIdx >= 0) {
        return { type: 'COUNTER_MESAHARATY_THIEF', cardIndex: thiefIdx };
      }
      return null;
    }

    const active = getActivePlayer(state);
    if (active.id !== bot.id) return null;

    const opponents = state.players.filter((p) => p.id !== bot.id);
    const oppStats = opponents.map((opp) => ({
      opp,
      ...estimateOpponentHand(bot, opp, state.turnCount, state.players.length)
    })).sort((a, b) => (countCards(a.opp) - countCards(b.opp)) || (a.est - b.est));
    const dangerOpp = oppStats[0];

    // 1. Active-player-only Basra check (always shed matching card to shrink hand!)
    if (state.phase === 'TURN_START' && state.basraWindow && !state.basraWindow.resolved && state.basraWindow.discardedBy !== bot.id) {
      const matchEntry = Object.entries(bot.knownMap).find(([k, mem]) => bot.cards[Number(k)] && mem.key === state.basraWindow.cardKey);
      const chance = bot.difficulty === 'easy' ? 0.65 : 0.96;
      if (matchEntry && Math.random() < chance) {
        return { type: 'ATTEMPT_BASRA', cardIndex: Number(matchEntry[0]) };
      }
    }

    // 2. TURN_START: Cunning Skrew decision (ONLY when score <= 2) OR tactical draw
    if (state.phase === 'TURN_START') {
      const knownIndices = Object.keys(bot.knownMap).map(Number).filter((i) => !!bot.cards[i]);
      const knownCount = knownIndices.length;
      const allKnown = knownCount >= countCards(bot);
      const exactKnownSum = knownIndices.reduce((s, i) => s + (bot.knownMap[i]?.value || 0), 0);
      const minOppEst = oppStats.length > 0 ? Math.min(...oppStats.map((o) => o.est)) : 99;
      const someoneAboutToEmpty = oppStats.some((o) => countCards(o.opp) <= 1);
      const safeMargin = bot.difficulty === 'hard' ? 2.5 : (bot.difficulty === 'medium' ? 1.5 : 0.5);

      const canCallConfidentSkrew = (
        state.settings.mesaharatyMode !== 'hard' &&
        state.skrewCallerIndex === null &&
        state.turnCount >= state.players.length &&
        allKnown &&
        exactKnownSum <= 2 &&
        !someoneAboutToEmpty &&
        exactKnownSum <= minOppEst - safeMargin
      );

      if (canCallConfidentSkrew) {
        return { type: 'CALL_SKREW' };
      }

      const topDiscard = state.discardPile[state.discardPile.length - 1];
      const worstIdx = findWorstKnownOrRandomIndex(bot);
      const worstVal = bot.knownMap[worstIdx] ? bot.knownMap[worstIdx].value : 6.2;
      if (topDiscard && !topDiscard.ability && topDiscard.value <= 2 && topDiscard.value < worstVal) {
        return { type: 'DRAW_DISCARD' };
      }
      return { type: 'DRAW_DECK' };
    }

    // 3. DRAWN_DECISION: Maximize abilities & shed high/unknown values smartly
    if (state.phase === 'DRAWN_DECISION') {
      const card = state.drawnCard;
      const worstIdx = findWorstKnownOrRandomIndex(bot);
      const worstVal = bot.knownMap[worstIdx] ? bot.knownMap[worstIdx].value : 6.2;
      const firstUnknown = bot.cards.findIndex((c, i) => c && !bot.knownMap[i]);

      if (state.drawnFrom === 'discard') {
        return { type: 'SWAP_HAND_CARD', cardIndex: worstIdx };
      }

      // Discard action cards for tactical gain (unless we have a giant >=15 card and low ability value, or Forced Skrew with high score!)
      if (card.ability) {
        if (card.ability === 'THIEF_STEAL' && state.settings.thiefMode !== 'active') {
          if (card.value < worstVal) return { type: 'SWAP_HAND_CARD', cardIndex: worstIdx };
          return { type: 'DISCARD_DRAWN' };
        }
        if (card.ability === 'FORCED_SKREW') {
          if (state.settings.mesaharatyMode === 'hard') return { type: 'DISCARD_DRAWN' };
          const allKnown = Object.keys(bot.knownMap).filter((k) => bot.cards[Number(k)]).length >= countCards(bot);
          const myEst = allKnown ? Object.values(bot.knownMap).reduce((s, m) => s + m.value, 0) : estimateBotHandScore(bot);
          if (myEst <= 2) return { type: 'DISCARD_DRAWN' };
          return { type: 'SWAP_HAND_CARD', cardIndex: worstIdx };
        }
        if (worstVal >= 20 && card.value <= 10) {
          return { type: 'SWAP_HAND_CARD', cardIndex: worstIdx };
        }
        return { type: 'DISCARD_DRAWN' };
      }

      // If drawn card is low (<= 3) and strictly beats worst slot OR clears an unknown slot safely
      if (card.value < worstVal) {
        return { type: 'SWAP_HAND_CARD', cardIndex: worstIdx };
      }
      if (card.value <= 1 && firstUnknown >= 0) {
        return { type: 'SWAP_HAND_CARD', cardIndex: firstUnknown };
      }
      return { type: 'DISCARD_DRAWN' };
    }

    if (state.phase === 'DRAWN_SWAP_REVEAL') {
      return { type: 'CONFIRM_SWAP_DROP' };
    }

    // 4. ACTION_PENDING: Strategic targeting & memory usage
    if (state.phase === 'ACTION_PENDING' && state.pendingAction && state.pendingAction.playerId === bot.id) {
      const pa = state.pendingAction;
      const worstOwnIdx = findWorstKnownOrRandomIndex(bot);
      const worstOwnVal = bot.knownMap[worstOwnIdx] ? bot.knownMap[worstOwnIdx].value : 6.5;
      const hasUnknownOwn = bot.cards.some((c, i) => c && !bot.knownMap[i]);

      const targetableOpps = oppStats.filter((o) => !isSkrewProtectedTarget(state, o.opp.id));
      const safeOpps = targetableOpps.length > 0 ? targetableOpps : oppStats;
      const safeDanger = safeOpps[0] || dangerOpp;

      // Best opponent card to inspect/steal
      const pickStealTarget = () => {
        const knownLow = safeOpps.find((o) => o.lowestKnownIdx >= 0 && o.lowestKnownVal <= 3);
        if (knownLow) return { playerId: knownLow.opp.id, cardIndex: knownLow.lowestKnownIdx };
        const pool = safeOpps.find((o) => o.firstUnknownIdx >= 0) || safeDanger;
        const firstActive = pool.opp.cards.findIndex(Boolean);
        const cIdx = pool.firstUnknownIdx >= 0 ? pool.firstUnknownIdx : (firstActive >= 0 ? firstActive : 0);
        return { playerId: pool.opp.id, cardIndex: cIdx };
      };

      const pickBlindSwapTarget = () => {
        const knownLow = safeOpps.find((o) => o.lowestKnownIdx >= 0 && o.lowestKnownVal < worstOwnVal);
        if (knownLow) return { playerId: knownLow.opp.id, cardIndex: knownLow.lowestKnownIdx };
        const pool = safeOpps.find((o) => o.firstUnknownIdx >= 0) || safeDanger;
        const firstActive = pool.opp.cards.findIndex(Boolean);
        const cIdx = pool.firstUnknownIdx >= 0 ? pool.firstUnknownIdx : (firstActive >= 0 ? firstActive : 0);
        return { playerId: pool.opp.id, cardIndex: cIdx };
      };

      switch (pa.type) {
        case 'WILD_ACTION': {
          const avail = Array.isArray(pa.availableAbilities) ? pa.availableAbilities : [];
          const pick = (ab) => (avail.includes(ab) ? ab : null);
          if (worstOwnVal >= 10 && dangerOpp && countCards(dangerOpp.opp) <= 2 && pick('GIVE_CARD')) {
            return { type: 'ACTION_SELECT', ability: 'GIVE_CARD' };
          }
          if (worstOwnVal >= 8 && pick('FREE_BASRA')) {
            return { type: 'ACTION_SELECT', ability: 'FREE_BASRA' };
          }
          if (oppStats.some((o) => o.lowestKnownIdx >= 0 && o.lowestKnownVal <= 2 && o.lowestKnownVal < worstOwnVal) && pick('THIEF_STEAL')) {
            return { type: 'ACTION_SELECT', ability: 'THIEF_STEAL' };
          }
          if (hasUnknownOwn && pick('PEEK_OWN')) return { type: 'ACTION_SELECT', ability: 'PEEK_OWN' };
          if (pick('PEEK_AND_SWAP')) return { type: 'ACTION_SELECT', ability: 'PEEK_AND_SWAP' };
          if (pick('THIEF_STEAL')) return { type: 'ACTION_SELECT', ability: 'THIEF_STEAL' };
          if (pick('FREE_BASRA')) return { type: 'ACTION_SELECT', ability: 'FREE_BASRA' };
          if (pick('DRAW_4_PICK_1')) return { type: 'ACTION_SELECT', ability: 'DRAW_4_PICK_1' };
          if (pick('PEEK_ALL')) return { type: 'ACTION_SELECT', ability: 'PEEK_ALL' };
          if (pick('PEEK_OTHER')) return { type: 'ACTION_SELECT', ability: 'PEEK_OTHER' };
          if (pick('BLIND_SWAP')) return { type: 'ACTION_SELECT', ability: 'BLIND_SWAP' };
          if (pick('REVEAL_PLAYER')) return { type: 'ACTION_SELECT', ability: 'REVEAL_PLAYER' };
          return { type: 'ACTION_SELECT', ability: avail[0] };
        }
        case 'PEEK_OWN': {
          let unkIdx = bot.cards.findIndex((c, i) => c && !bot.knownMap[i]);
          if (unkIdx === -1) unkIdx = bot.cards.findIndex(Boolean);
          return { type: 'ACTION_SELECT', cardIndex: Math.max(0, unkIdx) };
        }
        case 'PEEK_OTHER': {
          const pool = oppStats.find((o) => o.firstUnknownIdx >= 0) || dangerOpp;
          const fa = pool.opp.cards.findIndex(Boolean);
          const idx = pool.firstUnknownIdx >= 0 ? pool.firstUnknownIdx : Math.max(0, fa);
          return { type: 'ACTION_SELECT', targetPlayerId: pool.opp.id, cardIndex: idx };
        }
        case 'BLIND_SWAP': {
          const t = pickBlindSwapTarget();
          return { type: 'ACTION_SELECT', ownIndex: worstOwnIdx, targetPlayerId: t.playerId, targetIndex: t.cardIndex };
        }
        case 'GIVE_CARD': {
          const strongestThreat = safeDanger;
          if (!strongestThreat) return null;
          return { type: 'ACTION_SELECT', ownIndex: worstOwnIdx, targetPlayerId: strongestThreat.opp.id };
        }
        case 'PEEK_AND_SWAP': {
          const t = pickStealTarget();
          return { type: 'ACTION_SELECT', ownIndex: worstOwnIdx, targetPlayerId: t.playerId, targetIndex: t.cardIndex };
        }
        case 'THIEF_STEAL': {
          const t = pickStealTarget();
          return { type: 'ACTION_SELECT', targetPlayerId: t.playerId, targetIndex: t.cardIndex };
        }
        case 'PEEK_ALL': {
          if (pa.step === 'MODE') {
            const unknownOwn = bot.cards.map((c, i) => (c ? i : -1)).filter((i) => i >= 0 && !bot.knownMap[i]);
            if (unknownOwn.length >= 2 || safeOpps.length === 0) {
              return { type: 'ACTION_SELECT', mode: 'OWN_2' };
            }
            return { type: 'ACTION_SELECT', mode: 'ALL_OPP' };
          }
          if (pa.mode === 'OWN_2') {
            const allActive = bot.cards.map((c, i) => (c ? i : -1)).filter((i) => i >= 0);
            const unk = allActive.filter((i) => !bot.knownMap[i]);
            const picks = unk.concat(allActive).filter((v, i, arr) => arr.indexOf(v) === i).slice(0, 2);
            return { type: 'ACTION_SELECT', ownIndices: picks };
          }
          const selections = {};
          oppStats.forEach((o) => {
            const fa = o.opp.cards.findIndex(Boolean);
            selections[o.opp.id] = o.firstUnknownIdx >= 0 ? o.firstUnknownIdx : Math.max(0, fa);
          });
          return { type: 'ACTION_SELECT', selections };
        }
        case 'FREE_BASRA': {
          let idx = worstOwnIdx;
          if (!validCardAt(bot, idx)) idx = bot.cards.findIndex(Boolean);
          if (state.settings.thiefMode === 'active' && bot.cards[idx]?.key === 'el_haramy') {
            idx = bot.cards.findIndex((c) => c && c.key !== 'el_haramy');
            if (idx < 0) idx = Math.max(0, bot.cards.findIndex(Boolean));
          }
          return { type: 'ACTION_SELECT', ownIndex: idx };
        }
        case 'REVEAL_PLAYER': {
          const leastKnown = safeOpps.slice().sort((a, b) => a.knownOpp - b.knownOpp)[0] || safeDanger;
          return { type: 'ACTION_SELECT', targetPlayerId: leastKnown.opp.id };
        }
        case 'DRAW_4_PICK_1': {
          let bestOpt = 0;
          pa.options.forEach((c, idx) => {
            if (c.value < pa.options[bestOpt].value) bestOpt = idx;
          });
          if (pa.options[bestOpt].value < worstOwnVal) {
            return { type: 'ACTION_SELECT', optionIndex: bestOpt, ownIndex: worstOwnIdx };
          }
          return { type: 'ACTION_SELECT', discardAll: true };
        }
        default:
          return null;
      }
    }

    return null;
  }

  function sanitizeForPlayer(state, viewerId) {
    const active = getActivePlayer(state);
    const isEnd = state.phase === 'ROUND_END' || state.phase === 'MATCH_END';
    const now = Date.now();
    // Auto-expire temporary Cannon 5s reveals cleanly
    state.players.forEach((p) => {
      p.cards.forEach((c) => {
        if (c && c.revealedUntil && now > c.revealedUntil) {
          c.revealedToAll = false;
          delete c.revealedUntil;
        }
      });
    });
    const activePeek = state.tablePeek && state.tablePeek.viewerId === viewerId && now <= state.tablePeek.expiresAt
      ? state.tablePeek
      : null;

    const discardPreview = state.discardPile.slice(-4);
    const showDrawn = active && active.id === viewerId && (state.phase === 'DRAWN_DECISION' || state.phase === 'DRAWN_SWAP_REVEAL');

    return {
      round: state.round,
      totalRounds: state.settings.totalRounds,
      roundMultiplier: state.roundMultiplier,
      multiplierRound: state.multiplierRound,
      multiplierVote: state.multiplierVote,
      koozDoubleRequested: !!state.koozDoubleRequested,
      lastPlacePlayerId: state.lastPlacePlayerId || null,
      isTieBreaker: !!state.isTieBreaker,
      tieBreakerPlayerIds: state.tieBreakerPlayerIds || [],
      mesaharatyWindow: state.mesaharatyWindow,
      pauseAllowed: !state.settings.isOffline && state.round !== 4,
      pauseState: state.pauseState,
      settings: state.settings,
      phase: state.phase,
      currentPlayerIndex: state.currentPlayerIndex,
      activePlayerId: active ? active.id : null,
      turnCount: state.turnCount,
      turnStartedAt: state.turnStartedAt,
      turnExpiresAt: state.turnExpiresAt,
      deckCount: state.deck.length,
      topDiscard: state.discardPile.length > 0 ? state.discardPile[state.discardPile.length - 1] : null,
      discardPreview,
      discardCount: state.discardPile.length,
      drawnCard: showDrawn ? state.drawnCard : null,
      pendingSwapIndex: active && active.id === viewerId && state.phase === 'DRAWN_SWAP_REVEAL' ? state.pendingSwapIndex : null,
      hasOpponentDrawn: !!(active && active.id !== viewerId && (state.phase === 'DRAWN_DECISION' || state.phase === 'DRAWN_SWAP_REVEAL')),
      drawnFrom: state.drawnFrom,
      drawnPreviewForOthers: active && active.id !== viewerId && (state.phase === 'DRAWN_DECISION' || state.phase === 'DRAWN_SWAP_REVEAL') && state.drawnFrom === 'discard'
        ? state.drawnCard
        : null,
      pendingAction: state.pendingAction
        ? {
            type: state.pendingAction.type,
            playerId: state.pendingAction.playerId,
            step: state.pendingAction.step,
            mode: state.pendingAction.mode,
            availableAbilities: state.pendingAction.playerId === viewerId ? state.pendingAction.availableAbilities : undefined,
            options: state.pendingAction.playerId === viewerId ? state.pendingAction.options : undefined,
            selections: state.pendingAction.playerId === viewerId ? state.pendingAction.selections : undefined
          }
        : null,
      basraWindow: state.basraWindow,
      skrewCallerId: state.skrewCallerIndex !== null ? state.players[state.skrewCallerIndex].id : null,
      forcedSkrew: state.forcedSkrew,
      finalTurnsRemaining: state.finalTurnsRemaining,
      tablePeek: activePeek,
      lastFx: state.lastFx,
      lastEvent: state.lastEvent,
      logs: state.logs.slice(0, 10),
      winnerId: state.winnerId,
      players: (() => {
        const rankMap = new Map();
        if (state.phase === 'MATCH_END') {
          state.players
            .slice()
            .sort((a, b) => a.totalScore - b.totalScore)
            .forEach((x, idx) => rankMap.set(x.id, idx + 1));
        }
        return state.players.map((p) => {
          const isViewer = p.id === viewerId;
          const canInitialPeek = state.phase === 'INITIAL_PEEK' && isViewer && !p.peekReady;
          const isSwapRevealSelf = isViewer && active && active.id === viewerId && state.phase === 'DRAWN_SWAP_REVEAL';
          const isMesaharatyRevealSelf = isViewer && state.phase === 'MESAHARATY_CHALLENGE';
          return {
            id: p.id,
            name: p.name,
            isBot: p.isBot,
            totalScore: (isViewer || isEnd) ? p.totalScore : null,
            lastRoundRaw: isEnd ? p.lastRoundRaw : null,
            lastRoundApplied: isEnd ? p.lastRoundApplied : null,
            isRoundWinner: isEnd ? p.lastRoundApplied === 0 : false,
            finalRank: state.phase === 'MATCH_END' ? (rankMap.get(p.id) || null) : null,
            peekReady: p.peekReady,
          peekExpiresAt: isViewer ? p.peekExpiresAt : null,
          initialPeekCount: isViewer ? p.initialPeekIndices.length : 0,
          pauseRemainingMs: p.pauseRemainingMs,
          pauseExhausted: p.pauseExhausted,
          drinkId: p.drinkId,
          drinkName: p.drinkName,
          drinkColor: p.drinkColor,
          drinkStyle: p.drinkStyle,
          drinkSips: p.drinkSips,
          smokeId: p.smokeId || null,
          smokeName: p.smokeName || null,
          smokeKind: p.smokeKind || null,
          smokePuffs: typeof p.smokePuffs === 'number' ? p.smokePuffs : 0,
          cards: p.cards.map((c, idx) => {
            if (!c) return null;
            const peekedByTable = activePeek && activePeek.items.some((it) => it.playerId === p.id && it.cardIndex === idx);
            const peekedInitially = canInitialPeek && p.initialPeekIndices.includes(idx);
            const swapRevealed = isSwapRevealSelf && idx === state.pendingSwapIndex;
            const visible = isEnd || c.revealedToAll || peekedInitially || peekedByTable || swapRevealed || isMesaharatyRevealSelf;
            if (visible) {
              return { ...c, hidden: false };
            }
            return { id: c.id, hidden: true, revealedToAll: false };
          })
        };
      });
      })()
    };
  }

  const api = {
    ABILITY_LABELS,
    DRINK_MENU,
    SMOKE_MENU,
    createGame,
    startNextRound,
    forceStartAfterPeek,
    applyAction,
    computeBotAction,
    sanitizeForPlayer,
    closeBasraWindow,
    handleTurnTimeout,
    handlePauseTimeout,
    resolveMultiplierVote,
    resolveMesaharatyTimeout
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    globalScope.SkrewEngine = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
