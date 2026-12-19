'use strict';

const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');

const Cards = require('../public/js/cards.js');
const Engine = require('../public/js/engine.js');
const { server, rooms, clearRoomTimers } = require('../server.js');

function testDeckCounts() {
  const fullDeck = Cards.buildDeck({ includeRamadan: true });
  assert.equal(fullDeck.length, 64, 'Full PDF deck must have 64 cards');

  const classicDeck = Cards.buildDeck({ includeRamadan: false });
  assert.equal(classicDeck.length, 61, 'Classic deck without 3 Ramadan cards must have 61 cards');

  const ramadanCards = fullDeck.filter((c) => c.ramadan);
  assert.equal(ramadanCards.length, 3, 'Should have 3 Ramadan cards: المدفع, الخشاف, المسحراتي');
  assert.ok(Cards.renderCardBackSvg().includes('سكرو'));
  assert.ok(Cards.renderCardFaceSvg(ramadanCards[0]).includes('<svg'));
}

function testInitialPeekAndSanitization() {
  const state = Engine.createGame({
    players: [
      { id: 'p1', name: 'Player 1', isBot: false },
      { id: 'p2', name: 'Player 2', isBot: false }
    ],
    initialStarterIndex: 0,
    multiplierRound: 3
  });
  assert.equal(state.phase, 'INITIAL_PEEK');

  let view1 = Engine.sanitizeForPlayer(state, 'p1');
  assert.ok(view1.players[0].cards.every((c) => c.hidden === true));

  assert.equal(Engine.applyAction(state, 'p1', { type: 'PICK_INITIAL_CARD', cardIndex: 1 }).ok, true);
  assert.equal(state.players[0].peekExpiresAt, null);
  assert.equal(Engine.applyAction(state, 'p1', { type: 'PICK_INITIAL_CARD', cardIndex: 3 }).ok, true);
  assert.ok(state.players[0].peekExpiresAt > Date.now(), '5s peek timer must start after 2nd pick');
  assert.equal(Engine.applyAction(state, 'p1', { type: 'PICK_INITIAL_CARD', cardIndex: 0 }).ok, false);

  view1 = Engine.sanitizeForPlayer(state, 'p1');
  assert.equal(view1.players[0].cards[0].hidden, true);
  assert.equal(view1.players[0].cards[1].hidden, false);
  assert.equal(view1.players[0].cards[2].hidden, true);
  assert.equal(view1.players[0].cards[3].hidden, false);
  assert.equal(view1.players[1].cards[0].hidden, true, 'Must never leak opponent cards');
  assert.equal(view1.players[0].totalScore, 0, 'Self score is visible');
  assert.equal(view1.players[1].totalScore, null, 'Opponent score must never be exposed');

  assert.equal(Engine.applyAction(state, 'p2', { type: 'PICK_INITIAL_CARD', cardIndex: 0 }).ok, true);
  assert.equal(Engine.applyAction(state, 'p2', { type: 'PICK_INITIAL_CARD', cardIndex: 2 }).ok, true);

  assert.equal(Engine.applyAction(state, 'p1', { type: 'CONFIRM_PEEK' }).ok, true);
  assert.equal(state.phase, 'INITIAL_PEEK');
  assert.equal(Engine.applyAction(state, 'p2', { type: 'CONFIRM_PEEK' }).ok, true);
  assert.equal(state.phase, 'TURN_START');
  assert.ok(state.turnExpiresAt > Date.now(), '20s turn timer must start when TURN_START begins');
}

function testMandatorySwapRevealAndFoulPenalties() {
  const state = Engine.createGame({
    players: [
      { id: 'p1', name: 'P1', isBot: false },
      { id: 'p2', name: 'P2', isBot: false }
    ],
    initialStarterIndex: 0,
    multiplierRound: 3
  });
  Engine.forceStartAfterPeek(state);

  // 1. Touching non-selectable card gives NO foul penalty
  const p2LenBefore = state.players[1].cards.length;
  const touchRes = Engine.applyAction(state, 'p2', { type: 'TOUCH_CARD_FOUL' });
  assert.equal(touchRes.ok, true);
  assert.equal(touchRes.noop, true);
  assert.equal(state.players[1].cards.length, p2LenBefore, 'Card touch must not add penalty');

  // 1b. Out-of-turn real draw adds +1 penalty card to P2
  const outRes = Engine.applyAction(state, 'p2', { type: 'DRAW_DECK' });
  assert.equal(outRes.ok, true);
  assert.equal(outRes.penalty, true);
  assert.equal(state.players[1].cards.length, p2LenBefore + 1);

  // 1c. Drawing from deck and clicking the other center pile (discard) drops drawn card with NO penalty
  const p1LenBefore = state.players[0].cards.length;
  const plainN1 = Cards.buildDeck().find((c) => c.key === 'n1');
  state.deck.push({ ...plainN1 });
  assert.equal(Engine.applyAction(state, 'p1', { type: 'DRAW_DECK' }).ok, true);
  const dropOtherDeckRes = Engine.applyAction(state, 'p1', { type: 'DRAW_DISCARD' });
  assert.equal(dropOtherDeckRes.ok, true);
  assert.notEqual(dropOtherDeckRes.penalty, true, 'Clicking other pile after drawing must not penalize');
  assert.equal(state.players[0].cards.length, p1LenBefore);
  assert.equal(state.currentPlayerIndex, 1);

  // Drawing from discard enforces mandatory swap (cannot throw directly back onto discard per Rules Section 4.c)
  state.currentPlayerIndex = 0;
  state.phase = 'TURN_START';
  assert.equal(Engine.applyAction(state, 'p1', { type: 'DRAW_DISCARD' }).ok, true);
  assert.equal(Engine.applyAction(state, 'p1', { type: 'DISCARD_DRAWN' }).ok, false, 'Discard draw must be swapped into hand');
  assert.equal(Engine.applyAction(state, 'p1', { type: 'SWAP_HAND_CARD', cardIndex: 0 }).ok, true);
  assert.equal(Engine.applyAction(state, 'p1', { type: 'CONFIRM_SWAP_DROP' }).ok, true);
  assert.equal(state.players[0].cards.length, p1LenBefore);
  state.currentPlayerIndex = 0;
  state.phase = 'TURN_START';

  // 2. Drawn card -> SWAP_HAND_CARD reveals chosen hand card (DRAWN_SWAP_REVEAL) and requires mandatory drop
  assert.equal(Engine.applyAction(state, 'p1', { type: 'DRAW_DECK' }).ok, true);
  assert.equal(state.phase, 'DRAWN_DECISION');
  assert.equal(Engine.applyAction(state, 'p1', { type: 'SWAP_HAND_CARD', cardIndex: 2 }).ok, true);
  assert.equal(state.phase, 'DRAWN_SWAP_REVEAL');

  const viewP1 = Engine.sanitizeForPlayer(state, 'p1');
  assert.equal(viewP1.players[0].cards[2].hidden, false, 'Chosen swap card must be visible before dropping');
  assert.equal(viewP1.players[0].cards[0].hidden, true);

  // Trying to draw instead of dropping gives penalty +1
  const foulSwap = Engine.applyAction(state, 'p1', { type: 'DRAW_DECK' });
  assert.equal(foulSwap.penalty, true);
  assert.equal(state.players[0].cards.length, 5);

  // Mandatory drop completes swap and moves turn to P2
  assert.equal(Engine.applyAction(state, 'p1', { type: 'CONFIRM_SWAP_DROP' }).ok, true);
  assert.equal(state.phase, 'TURN_START');
  assert.equal(state.currentPlayerIndex, 1);

  // 3. Turn timeout in TURN_START adds +1 penalty card and advances turn
  const beforeLen = state.players[1].cards.length;
  Engine.handleTurnTimeout(state);
  assert.equal(state.players[1].cards.length, beforeLen + 1, 'Timeout on TURN_START must add 1 card');
  assert.equal(state.currentPlayerIndex, 0);
}

function testFiveRoundsVoteRotationAndPauseBank() {
  const state = Engine.createGame({
    players: [
      { id: 'p1', name: 'P1', isBot: false },
      { id: 'p2', name: 'P2', isBot: false },
      { id: 'p3', name: 'P3', isBot: false }
    ],
    initialStarterIndex: 1,
    multiplierRound: 2
  });

  // Round 1 starts at starter index 1
  assert.equal(state.round, 1);
  assert.equal(state.currentPlayerIndex, 1);
  Engine.forceStartAfterPeek(state);

  // Pause & 120s bank test
  assert.equal(Engine.applyAction(state, 'p1', { type: 'PAUSE_GAME' }).ok, true);
  assert.ok(state.pauseState !== null);
  assert.equal(Engine.applyAction(state, 'p2', { type: 'DRAW_DECK' }).ok, false, 'Game frozen while paused');
  assert.equal(Engine.applyAction(state, 'p2', { type: 'RESUME_GAME' }).ok, false, 'Only pauser can resume');
  assert.equal(Engine.applyAction(state, 'p1', { type: 'RESUME_GAME' }).ok, true);
  assert.equal(state.pauseState, null);

  // Pause timeout -> +1 card & permanently locked out of pausing
  assert.equal(Engine.applyAction(state, 'p2', { type: 'PAUSE_GAME' }).ok, true);
  const p2Before = state.players[1].cards.length;
  Engine.handlePauseTimeout(state);
  assert.equal(state.players[1].cards.length, p2Before + 1);
  assert.equal(state.players[1].pauseExhausted, true);
  assert.equal(Engine.applyAction(state, 'p2', { type: 'PAUSE_GAME' }).ok, false, 'Exhausted player cannot pause again');

  // Empty hand triggers round end; lowest raw gets 0 points
  const n1 = Cards.buildDeck().find((c) => c.key === 'n1');
  const n6 = Cards.buildDeck().find((c) => c.key === 'n6');
  state.currentPlayerIndex = 0;
  state.phase = 'TURN_START';
  state.players[0].cards = [{ ...n1 }];
  state.players[1].cards = [{ ...n6 }];
  state.players[2].cards = [{ ...n6 }, { ...n6 }];
  state.discardPile.push({ ...n1 });
  state.basraWindow = { cardKey: 'n1', cardTitle: '1', discardedBy: 'p2', resolved: false, openedAt: Date.now() };
  Engine.applyAction(state, 'p1', { type: 'ATTEMPT_BASRA', cardIndex: 0 });
  assert.equal(state.phase, 'ROUND_END');
  assert.equal(state.players[0].lastRoundApplied, 0, 'Lowest scorer gets 0');
  assert.equal(state.players[1].lastRoundApplied, 6);

  // Round 2: No multiplier vote anymore; Starter Rotation (1 -> 2)
  Engine.applyAction(state, 'p1', { type: 'NEXT_ROUND' });
  assert.equal(state.round, 2);
  assert.equal(state.phase, 'INITIAL_PEEK', 'Random multiplier vote must be removed');
  assert.equal(state.roundMultiplier, 1);
  assert.equal(state.currentPlayerIndex, 2, 'Round 2 must rotate starter from 1 to 2');

  Engine.forceStartAfterPeek(state);
  state.currentPlayerIndex = 0;
  state.phase = 'TURN_START';
  state.players[0].cards = [{ ...n1 }]; // lowest raw = 1 -> 0 points
  state.players[1].cards = [{ ...n6 }]; // 6
  state.players[2].cards = [{ ...n6 }]; // 6
  state.discardPile.push({ ...n1 });
  state.basraWindow = { cardKey: 'n1', cardTitle: '1', discardedBy: 'p2', resolved: false, openedAt: Date.now() };
  Engine.applyAction(state, 'p1', { type: 'ATTEMPT_BASRA', cardIndex: 0 });
  assert.equal(state.players[0].lastRoundApplied, 0, 'Round winner must stay 0');
  assert.equal(state.players[1].lastRoundApplied, 6);

  // Advance to Round 4 -> NO PAUSE ALLOWED
  Engine.applyAction(state, 'p1', { type: 'NEXT_ROUND' }); // R3
  Engine.forceStartAfterPeek(state);
  state.currentPlayerIndex = 0;
  state.phase = 'TURN_START';
  state.discardPile.push({ ...n1 });
  state.players[0].cards = [{ ...n1 }];
  state.basraWindow = { cardKey: 'n1', cardTitle: '1', discardedBy: 'p2', resolved: false, openedAt: Date.now() };
  Engine.applyAction(state, 'p1', { type: 'ATTEMPT_BASRA', cardIndex: 0 });

  Engine.applyAction(state, 'p1', { type: 'NEXT_ROUND' }); // R4
  assert.equal(state.round, 4);
  assert.equal(Engine.applyAction(state, 'p1', { type: 'PAUSE_GAME' }).ok, false, 'Round 4 forbids pause');
  Engine.forceStartAfterPeek(state);
  state.currentPlayerIndex = 0;
  state.phase = 'TURN_START';
  state.discardPile.push({ ...n1 });
  state.players[0].cards = [{ ...n1 }];
  state.basraWindow = { cardKey: 'n1', cardTitle: '1', discardedBy: 'p2', resolved: false, openedAt: Date.now() };
  Engine.applyAction(state, 'p1', { type: 'ATTEMPT_BASRA', cardIndex: 0 });

  // Advance to Round 5 -> NO INITIAL PEEK, and finishing R5 ends the match!
  Engine.applyAction(state, 'p1', { type: 'NEXT_ROUND' });
  assert.equal(state.round, 5);
  assert.equal(state.phase, 'TURN_START', 'Round 5 must skip INITIAL_PEEK immediately');
  state.currentPlayerIndex = 0;
  state.phase = 'TURN_START';
  state.discardPile.push({ ...n1 });
  state.players[0].cards = [{ ...n1 }];
  state.basraWindow = { cardKey: 'n1', cardTitle: '1', discardedBy: 'p2', resolved: false, openedAt: Date.now() };
  Engine.applyAction(state, 'p1', { type: 'ATTEMPT_BASRA', cardIndex: 0 });
  assert.equal(state.phase, 'MATCH_END', 'Match must finish after Round 5');
  assert.ok(state.winnerId);
}

function testBasraMatchAndPenalty() {
  const state = Engine.createGame({
    players: [
      { id: 'p1', name: 'P1', isBot: false },
      { id: 'p2', name: 'P2', isBot: false }
    ],
    initialStarterIndex: 0,
    multiplierRound: 3
  });
  Engine.forceStartAfterPeek(state);

  const c5 = Cards.buildDeck().find((c) => c.key === 'n5');
  const c9 = Cards.buildDeck().find((c) => c.key === 'p9');
  state.players[0].cards[0] = { ...c5, revealedToAll: false };
  state.players[1].cards[0] = { ...c5, revealedToAll: false };
  state.players[1].cards[1] = { ...c9, revealedToAll: false };
  state.drawnCard = { ...c5 };
  state.drawnFrom = 'deck';
  state.phase = 'DRAWN_DECISION';

  assert.equal(Engine.applyAction(state, 'p1', { type: 'DISCARD_DRAWN' }).ok, true);
  assert.equal(state.basraWindow.cardKey, 'n5');
  assert.equal(state.basraWindow.resolved, false);
  assert.equal(state.currentPlayerIndex, 1, 'Now P2 turn');

  // Out-of-turn Basra (P1 while P2 is active) adds +1 penalty card
  const outOfTurn = Engine.applyAction(state, 'p1', { type: 'ATTEMPT_BASRA', cardIndex: 0 });
  assert.equal(outOfTurn.penalty, true, 'Out-of-turn Basra must incur penalty');
  assert.equal(state.players[0].cards.length, 5);
  assert.equal(state.lastFx.type, 'PENALTY');

  // Wrong Basra on active player (P2) adds +1 penalty card
  const wrongRes = Engine.applyAction(state, 'p2', { type: 'ATTEMPT_BASRA', cardIndex: 1 });
  assert.equal(wrongRes.ok, true);
  assert.equal(wrongRes.matched, false);
  assert.equal(state.players[1].cards.length, 5);
  assert.equal(state.basraWindow.resolved, false);

  // Matching Basra on active player (P2) removes card from slot 0 WITHOUT shifting slot 1!
  const cardAt1Id = state.players[1].cards[1].id;
  const rightRes = Engine.applyAction(state, 'p2', { type: 'ATTEMPT_BASRA', cardIndex: 0 });
  assert.equal(rightRes.ok, true);
  assert.equal(rightRes.matched, true);
  assert.equal(state.players[1].cards[0], null, 'Emptied Basra slot must stay null so positions remain fixed');
  assert.equal(state.players[1].cards[1].id, cardAt1Id, 'Card in slot 1 must NEVER shift to slot 0');
  assert.equal(state.players[1].cards.filter(Boolean).length, 4);
  assert.equal(state.basraWindow.resolved, true);
}

function testRamadanCardsAndSkrewDoubling() {
  const state = Engine.createGame({
    players: [
      { id: 'p1', name: 'P1', isBot: false },
      { id: 'p2', name: 'P2', isBot: false }
    ],
    initialStarterIndex: 0,
    multiplierRound: 5
  });
  Engine.forceStartAfterPeek(state);

  const cannon = Cards.buildDeck().find((c) => c.key === 'ramadan_cannon');
  state.drawnCard = cannon;
  state.drawnFrom = 'deck';
  state.phase = 'DRAWN_DECISION';
  Engine.applyAction(state, 'p1', { type: 'DISCARD_DRAWN' });
  assert.equal(state.phase, 'ACTION_PENDING');
  assert.equal(state.pendingAction.type, 'REVEAL_PLAYER');
  Engine.applyAction(state, 'p1', { type: 'ACTION_SELECT', targetPlayerId: 'p2' });
  assert.ok(state.players[1].cards.every((c) => c.revealedToAll === true));

  const khoshaf = Cards.buildDeck().find((c) => c.key === 'ramadan_khoshaf');
  state.drawnCard = khoshaf;
  state.drawnFrom = 'deck';
  state.phase = 'DRAWN_DECISION';
  Engine.applyAction(state, 'p2', { type: 'DISCARD_DRAWN' });
  assert.equal(state.pendingAction.type, 'DRAW_4_PICK_1');
  assert.equal(state.pendingAction.options.length, 4);
  Engine.applyAction(state, 'p2', { type: 'ACTION_SELECT', optionIndex: 0, ownIndex: 0 });
  assert.equal(state.phase, 'TURN_START');

  const n1 = Cards.buildDeck().find((c) => c.key === 'n1');
  const p20 = Cards.buildDeck().find((c) => c.key === 'plus_20');
  state.players[0].cards = [{ ...p20 }, { ...n1 }]; // raw 21
  state.players[1].cards = [{ ...n1 }, { ...n1 }]; // raw 2

  const mesaharaty = Cards.buildDeck().find((c) => c.key === 'ramadan_mesaharaty');
  state.currentPlayerIndex = 0;
  state.drawnCard = mesaharaty;
  state.drawnFrom = 'deck';
  state.phase = 'DRAWN_DECISION';
  Engine.applyAction(state, 'p1', { type: 'DISCARD_DRAWN' });

  // By default (allowThiefCancelMesaharaty: false), Mesaharaty ends the round IMMEDIATELY for EVERYONE
  // with NO last turn and NO doubling penalty on the drawer (21 stays 21, lowest gets 0)!
  assert.equal(state.phase, 'ROUND_END', 'Mesaharaty must end round immediately without last turn');
  assert.equal(state.forcedSkrew, true);
  assert.equal(state.skrewCallerIndex, null);
  assert.equal(state.players[0].lastRoundRaw, 21);
  assert.equal(state.players[0].lastRoundApplied, 21, 'Forced Skrew MUST NOT double drawer score');
  assert.equal(state.players[1].lastRoundApplied, 0, 'Lowest player gets 0');

  // At round end & score screen, all players' scores become visible
  const endView1 = Engine.sanitizeForPlayer(state, 'p1');
  assert.equal(endView1.players[0].lastRoundRaw, 21);
  assert.equal(endView1.players[1].lastRoundRaw, 2, 'Opponent round points become visible at ROUND_END');
  assert.equal(endView1.players[1].totalScore, 0, 'Opponent total points become visible at ROUND_END');

  // Also verify optional Skrew failure DOES still double caller score!
  const optState = Engine.createGame({
    players: [
      { id: 'a', name: 'A', isBot: false },
      { id: 'b', name: 'B', isBot: false }
    ],
    initialStarterIndex: 0,
    multiplierRound: 5
  });
  Engine.forceStartAfterPeek(optState);
  optState.turnCount = 4;
  optState.players[0].cards = [{ ...p20 }, { ...n1 }]; // raw 21
  optState.players[1].cards = [{ ...n1 }, { ...n1 }]; // raw 2
  assert.equal(Engine.applyAction(optState, 'a', { type: 'CALL_SKREW' }).ok, true);
  optState.deck.push({ ...n1 });
  Engine.applyAction(optState, 'b', { type: 'DRAW_DECK' });
  Engine.applyAction(optState, 'b', { type: 'DISCARD_DRAWN' });
  assert.equal(optState.phase, 'ROUND_END');
  assert.equal(optState.players[0].lastRoundApplied, 42, 'Failed optional Skrew must double caller score');
  assert.equal(optState.players[1].lastRoundApplied, 0);
}

function testSmartBotAiSkrewPatience() {
  const state = Engine.createGame({
    players: [
      { id: 'b1', name: 'كريم', isBot: true, difficulty: 'hard' },
      { id: 'b2', name: 'طارق', isBot: true, difficulty: 'hard' },
      { id: 'b3', name: 'بندق', isBot: true, difficulty: 'hard' }
    ],
    initialStarterIndex: 0,
    multiplierRound: 5
  });
  Engine.forceStartAfterPeek(state);

  const n1 = Cards.buildDeck().find((c) => c.key === 'n1');
  const p9 = Cards.buildDeck().find((c) => c.key === 'p9');
  // Bot has only partial knowledge and high score -> must NOT call early Skrew
  state.turnCount = 3;
  state.players[0].cards = [{ ...n1 }, { ...p9 }, { ...n1 }, { ...p9 }];
  state.players[0].knownMap = { 0: { key: 'n1', value: 1, title: '1' }, 2: { key: 'n1', value: 1, title: '1' } };
  const earlyAct = Engine.computeBotAction(state, 'b1');
  assert.notEqual(earlyAct.type, 'CALL_SKREW', 'Pro bot must never call Skrew recklessly early on');

  // Bot has score 3 (> 2) -> must NOT call Skrew under <= 2 strict rule!
  state.turnCount = 8;
  state.players[0].cards = [{ ...n1 }, { ...n1 }, { ...n1 }];
  state.players[0].knownMap = {
    0: { key: 'n1', value: 1, title: '1' },
    1: { key: 'n1', value: 1, title: '1' },
    2: { key: 'n1', value: 1, title: '1' }
  };
  const scoreThreeAct = Engine.computeBotAction(state, 'b1');
  assert.notEqual(scoreThreeAct.type, 'CALL_SKREW', 'Bot must not call Skrew above 2 points');

  // Later in round with ALL cards known and ultra-low hand (<= 2 points) -> confidently calls Skrew!
  state.players[0].cards = [{ ...n1 }, { ...n1 }];
  state.players[0].knownMap = {
    0: { key: 'n1', value: 1, title: '1' },
    1: { key: 'n1', value: 1, title: '1' }
  };
  const confidentAct = Engine.computeBotAction(state, 'b1');
  assert.equal(confidentAct.type, 'CALL_SKREW', 'Pro bot calls Skrew when confirmed hand is <= 2');
}

function testWildDiscardOnlyAndCannonPersistence() {
  const state = Engine.createGame({
    players: [
      { id: 'p1', name: 'P1', isBot: false },
      { id: 'p2', name: 'P2', isBot: false }
    ],
    initialStarterIndex: 0,
    multiplierRound: 5
  });
  Engine.forceStartAfterPeek(state);

  const deckAll = Cards.buildDeck({ includeRamadan: true });
  const alaKefak = deckAll.find((c) => c.key === 'ala_kefak');
  const p7 = deckAll.find((c) => c.key === 'p7');
  const blindSwap = deckAll.find((c) => c.key === 'khod_w_hat');
  const cannon = deckAll.find((c) => c.key === 'ramadan_cannon');

  // Discard contains only p7 (PEEK_OWN); BLIND_SWAP / FREE_BASRA are NOT on discard!
  state.discardPile = [{ ...p7 }];
  state.drawnCard = { ...alaKefak };
  state.drawnFrom = 'deck';
  state.phase = 'DRAWN_DECISION';
  assert.equal(Engine.applyAction(state, 'p1', { type: 'DISCARD_DRAWN' }).ok, true);
  assert.equal(state.phase, 'ACTION_PENDING');
  assert.deepEqual(state.pendingAction.availableAbilities, ['PEEK_OWN']);
  assert.equal(Engine.applyAction(state, 'p1', { type: 'ACTION_SELECT', ability: 'FREE_BASRA' }).ok, false, 'Cannot pick unplayed ability');
  assert.equal(Engine.applyAction(state, 'p1', { type: 'ACTION_SELECT', ability: 'PEEK_OWN' }).ok, true);
  assert.equal(Engine.applyAction(state, 'p1', { type: 'ACTION_SELECT', cardIndex: 0 }).ok, true);

  // Cannon flips all of P1's cards face-up for the whole round, even if one is later swapped to P2!
  state.currentPlayerIndex = 1;
  state.phase = 'TURN_START';
  state.drawnCard = { ...cannon };
  state.drawnFrom = 'deck';
  state.phase = 'DRAWN_DECISION';
  Engine.applyAction(state, 'p2', { type: 'DISCARD_DRAWN' });
  Engine.applyAction(state, 'p2', { type: 'ACTION_SELECT', targetPlayerId: 'p1' });
  assert.ok(state.players[0].cards.every((c) => c.revealedToAll === true), 'All P1 cards revealed by Cannon');

  const swappedCannonCardId = state.players[0].cards[0].id;
  state.currentPlayerIndex = 0;
  state.phase = 'DRAWN_DECISION';
  state.drawnCard = { ...blindSwap };
  state.drawnFrom = 'deck';
  Engine.applyAction(state, 'p1', { type: 'DISCARD_DRAWN' });
  Engine.applyAction(state, 'p1', { type: 'ACTION_SELECT', ownIndex: 0, targetPlayerId: 'p2', targetIndex: 1 });
  assert.equal(state.players[1].cards[1].id, swappedCannonCardId);
  assert.equal(state.players[1].cards[1].revealedToAll, true, 'Cannon-flipped card stays face-up all round even after swap');
  const view1 = Engine.sanitizeForPlayer(state, 'p1');
  assert.equal(view1.players[1].cards[1].hidden, false, 'Cannon-flipped card stays visible in player views');
}

function testMesaharatyThiefCounterAndDrinkMenu() {
  const state = Engine.createGame({
    players: [
      { id: 'p1', name: 'P1', isBot: false },
      { id: 'p2', name: 'P2', isBot: false }
    ],
    venue: 'ahwa',
    allowThiefCancelMesaharaty: true,
    thiefCancelWindowMs: 10000,
    initialStarterIndex: 0,
    multiplierRound: 5
  });
  Engine.forceStartAfterPeek(state);

  // Drink ordering & sipping anytime
  const menu = Engine.DRINK_MENU.ahwa;
  assert.ok(menu.length >= 10);
  const resDrink = Engine.applyAction(state, 'p1', { type: 'SELECT_DRINK', drinkId: menu[1].id });
  assert.equal(resDrink.ok, true);
  assert.equal(state.players[0].drinkId, menu[1].id);
  assert.equal(state.players[0].drinkSips, 5);
  assert.equal(Engine.applyAction(state, 'p1', { type: 'SIP_DRINK' }).ok, true);
  assert.equal(state.players[0].drinkSips, 4);

  // Ahwa-only Shisha & Cigarette menu + puff FX
  assert.ok(Engine.SMOKE_MENU.length >= 6);
  const resCig = Engine.applyAction(state, 'p1', { type: 'SELECT_SMOKE', smokeId: 'cig_classic' });
  assert.equal(resCig.ok, true);
  assert.equal(state.players[0].smokeKind, 'cigarette');
  const puffRes = Engine.applyAction(state, 'p1', { type: 'PUFF_SMOKE' });
  assert.equal(puffRes.ok, true);
  assert.equal(state.lastFx.type, 'PUFF_CIG');

  const cafeState = Engine.createGame({
    players: [{ id: 'p1', name: 'P1', isBot: false }, { id: 'p2', name: 'P2', isBot: false }],
    venue: 'cafe'
  });
  assert.equal(Engine.applyAction(cafeState, 'p1', { type: 'PUFF_SMOKE' }).ok, false, 'Shisha/cigarettes must be restricted to ahwa only');

  // Mesaharaty countered by El Haramy!
  const n1 = Cards.buildDeck().find((c) => c.key === 'n1');
  const thief = Cards.buildDeck().find((c) => c.key === 'el_haramy');
  const mesaharaty = Cards.buildDeck().find((c) => c.key === 'ramadan_mesaharaty');
  state.players[1].cards = [{ ...n1 }, { ...thief }];
  state.drawnCard = mesaharaty;
  state.drawnFrom = 'deck';
  state.phase = 'DRAWN_DECISION';
  Engine.applyAction(state, 'p1', { type: 'DISCARD_DRAWN' });
  assert.equal(state.phase, 'MESAHARATY_CHALLENGE');

  // Wrong card counter adds +1 penalty
  const wrongPick = Engine.applyAction(state, 'p2', { type: 'COUNTER_MESAHARATY_THIEF', cardIndex: 0 });
  assert.equal(wrongPick.penalty, true);
  assert.equal(state.players[1].cards.length, 3);
  assert.equal(state.phase, 'MESAHARATY_CHALLENGE');

  // Playing El Haramy leaves slot 1 empty (fixed positions!) and cancels Forced Skrew
  const goodCounter = Engine.applyAction(state, 'p2', { type: 'COUNTER_MESAHARATY_THIEF', cardIndex: 1 });
  assert.equal(goodCounter.cancelled, true);
  assert.equal(state.players[1].cards[1], null, 'El Haramy slot stays null so other cards do not shift');
  assert.equal(state.players[1].cards.filter(Boolean).length, 2);
  assert.equal(state.skrewCallerIndex, null, 'Forced Skrew must be cancelled');
  assert.equal(state.phase, 'TURN_START');
  assert.equal(state.currentPlayerIndex, 1, 'Player continues normal turn flow');
}

function testBotSimulationFullRound() {
  const state = Engine.createGame({
    players: [
      { id: 'b1', name: 'Bot1', isBot: true, difficulty: 'hard' },
      { id: 'b2', name: 'Bot2', isBot: true, difficulty: 'medium' },
      { id: 'b3', name: 'Bot3', isBot: true, difficulty: 'easy' }
    ],
    multiplierRound: 3
  });
  Engine.forceStartAfterPeek(state);

  let steps = 0;
  while (state.phase !== 'ROUND_END' && state.phase !== 'MATCH_END' && steps < 400) {
    if (state.phase === 'MESAHARATY_CHALLENGE') {
      const counterBot = state.players.find((b) => Engine.computeBotAction(state, b.id)?.type === 'COUNTER_MESAHARATY_THIEF');
      if (counterBot) {
        const cAct = Engine.computeBotAction(state, counterBot.id);
        assert.equal(Engine.applyAction(state, counterBot.id, cAct).ok, true);
      } else {
        Engine.resolveMesaharatyTimeout(state);
      }
      steps++;
      continue;
    }
    const active = state.players[state.currentPlayerIndex];
    const act = Engine.computeBotAction(state, active.id);
    assert.ok(act, `Bot ${active.id} must produce action in phase ${state.phase}`);
    const res = Engine.applyAction(state, active.id, act);
    assert.equal(res.ok, true, res.error);
    steps++;
  }
  assert.ok(state.phase === 'ROUND_END' || state.phase === 'MATCH_END', 'Bot round must terminate cleanly');
}

async function connectWsClient(port) {
  return new Promise((resolve, reject) => {
    const wsKey = crypto.randomBytes(16).toString('base64');
    const req = http.request({
      host: '127.0.0.1',
      port,
      agent: false,
      headers: {
        Connection: 'Upgrade',
        Upgrade: 'websocket',
        'Sec-WebSocket-Key': wsKey,
        'Sec-WebSocket-Version': '13'
      }
    });
    req.on('response', (res) => {
      reject(new Error(`Unexpected HTTP status ${res.statusCode}`));
    });
    req.on('upgrade', (res, socket) => {
      assert.equal(res.statusCode, 101);
      let buf = Buffer.alloc(0);
      const queue = [];
      let waiter = null;

      socket.on('data', (chunk) => {
        buf = Buffer.concat([buf, chunk]);
        while (buf.length >= 2) {
          let len = buf[1] & 0x7f;
          let offset = 2;
          if (len === 126) {
            if (buf.length < 4) break;
            len = buf.readUInt16BE(2);
            offset = 4;
          }
          if (buf.length < offset + len) break;
          const msg = JSON.parse(buf.subarray(offset, offset + len).toString('utf8'));
          buf = buf.subarray(offset + len);
          if (waiter) {
            const fn = waiter;
            waiter = null;
            fn(msg);
          } else {
            queue.push(msg);
          }
        }
      });

      resolve({
        send(obj) {
          const payload = Buffer.from(JSON.stringify(obj), 'utf8');
          const mask = crypto.randomBytes(4);
          let header;
          if (payload.length < 126) {
            header = Buffer.from([0x81, 0x80 | payload.length]);
          } else {
            header = Buffer.alloc(4);
            header[0] = 0x81;
            header[1] = 0x80 | 126;
            header.writeUInt16BE(payload.length, 2);
          }
          const masked = Buffer.alloc(payload.length);
          for (let i = 0; i < payload.length; i++) masked[i] = payload[i] ^ mask[i % 4];
          socket.write(Buffer.concat([header, mask, masked]));
        },
        nextMsg() {
          if (queue.length > 0) return Promise.resolve(queue.shift());
          return new Promise((resMsg) => { waiter = resMsg; });
        },
        close() {
          socket.destroy();
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

async function testWebSocketServer() {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;

  const html = await new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${port}/`, { agent: false }, (res) => {
      assert.equal(res.statusCode, 200);
      let body = '';
      res.on('data', (d) => { body += d; });
      res.on('end', () => resolve(body));
    }).on('error', reject);
  });
  assert.ok(html.includes('سكرو'));

  // Verify /healthz readiness endpoint
  const health = await new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${port}/healthz`, { agent: false }, (res) => {
      assert.equal(res.statusCode, 200);
      let body = '';
      res.on('data', (d) => { body += d; });
      res.on('end', () => resolve(JSON.parse(body)));
    }).on('error', reject);
  });
  assert.equal(health.ok, true);

  // Verify downloaded audio asset + Range 206 streaming works properly
  await new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${port}/audio/sip_drink.ogg`, {
      agent: false,
      headers: { Range: 'bytes=0-127' }
    }, (res) => {
      assert.equal(res.statusCode, 206);
      assert.equal(res.headers['content-type'], 'audio/ogg');
      res.resume();
      res.on('end', resolve);
    }).on('error', reject);
  });

  const c1 = await connectWsClient(port);
  c1.send({ type: 'CREATE_ROOM', playerName: 'HostPlayer', venue: 'cafe', botCount: 0 });
  const m1 = await c1.nextMsg();
  assert.equal(m1.type, 'ROOM_UPDATE');
  assert.equal(m1.room.settings.venue, 'cafe');
  const roomCode = m1.room.code;

  const c2 = await connectWsClient(port);
  c2.send({ type: 'JOIN_ROOM', roomCode, playerName: 'GuestPlayer' });
  const m2 = await c2.nextMsg();
  assert.equal(m2.type, 'ROOM_UPDATE');
  assert.equal(m2.room.members.length, 2);
  await c1.nextMsg();

  c1.send({ type: 'START_GAME' });
  const s1a = await c1.nextMsg();
  const s1b = await c1.nextMsg();
  const game1 = s1a.type === 'GAME_STATE' ? s1a.state : s1b.state;
  assert.ok(game1.phase === 'INITIAL_PEEK' || game1.phase === 'MULTIPLIER_VOTE');
  assert.equal(game1.settings.venue, 'cafe');

  const s2a = await c2.nextMsg();
  const s2b = await c2.nextMsg();
  const game2 = s2a.type === 'GAME_STATE' ? s2a.state : s2b.state;
  if (game2.phase === 'INITIAL_PEEK') {
    assert.equal(game2.players[0].cards[0].hidden, true);
  }

  c1.close();
  c2.close();
  rooms.forEach((r) => clearRoomTimers(r));
  rooms.clear();
  if (server.closeAllConnections) server.closeAllConnections();
  await new Promise((resolve) => {
    const t = setTimeout(resolve, 200);
    server.close(() => {
      clearTimeout(t);
      resolve();
    });
  });
}

function testCompleteRulesFromSpec() {
  const deckAll = Cards.buildDeck({ includeRamadan: true });
  const n1 = deckAll.find((c) => c.key === 'n1');
  const n6 = deckAll.find((c) => c.key === 'n6');
  const p20 = deckAll.find((c) => c.key === 'plus_20');
  const thief = deckAll.find((c) => c.key === 'el_haramy');
  const mesaharaty = deckAll.find((c) => c.key === 'ramadan_mesaharaty');
  const kaab = deckAll.find((c) => c.key === 'kaab_dayer');
  const alaKefak = deckAll.find((c) => c.key === 'ala_kefak');
  const blindSwap = deckAll.find((c) => c.key === 'khod_w_hat');

  // 1. Hard Mesaharaty mode: optional Skrew forbidden + swapping drawn Mesaharaty forbidden
  const hard = Engine.createGame({
    players: [{ id: 'p1', name: 'P1' }, { id: 'p2', name: 'P2' }],
    mesaharatyMode: 'hard',
    initialStarterIndex: 0,
    multiplierRound: 9
  });
  Engine.forceStartAfterPeek(hard);
  hard.turnCount = 5;
  assert.equal(Engine.applyAction(hard, 'p1', { type: 'CALL_SKREW' }).ok, false, 'Hard mode forbids optional Skrew');
  hard.drawnCard = { ...mesaharaty };
  hard.drawnFrom = 'deck';
  hard.phase = 'DRAWN_DECISION';
  assert.equal(Engine.applyAction(hard, 'p1', { type: 'SWAP_HAND_CARD', cardIndex: 0 }).ok, false, 'Hard mode forbids swapping Mesaharaty');
  assert.equal(Engine.applyAction(hard, 'p1', { type: 'DISCARD_DRAWN' }).ok, true);
  assert.equal(hard.phase, 'ROUND_END');

  // 2. Mesaharaty in double round (x2): drawer gets raw*2 (round mult), NOT raw*4!
  const dbl = Engine.createGame({
    players: [{ id: 'p1', name: 'P1' }, { id: 'p2', name: 'P2' }],
    totalRounds: 3,
    lastRoundMode: 'double',
    initialStarterIndex: 0,
    multiplierRound: 9
  });
  dbl.round = 2;
  Engine.startNextRound(dbl);
  Engine.forceStartAfterPeek(dbl);
  assert.equal(dbl.roundMultiplier, 2);
  dbl.currentPlayerIndex = 0;
  dbl.players[0].cards = [{ ...n6 }, { ...n6 }]; // 12
  dbl.players[1].cards = [{ ...n1 }, { ...n1 }]; // 2
  dbl.drawnCard = { ...mesaharaty };
  dbl.drawnFrom = 'deck';
  dbl.phase = 'DRAWN_DECISION';
  assert.equal(Engine.applyAction(dbl, 'p1', { type: 'DISCARD_DRAWN' }).ok, true);
  assert.equal(dbl.phase, 'MATCH_END');
  assert.equal(dbl.players[0].lastRoundApplied, 24, 'Double round Mesaharaty applies round x2 only (12*2=24, no penalty double)');
  assert.equal(dbl.players[1].lastRoundApplied, 0);

  // 3. Auto instant Thief cancel Mesaharaty (windowMs = 0)
  const auto = Engine.createGame({
    players: [{ id: 'p1', name: 'P1' }, { id: 'p2', name: 'P2' }],
    allowThiefCancelMesaharaty: true,
    thiefCancelWindowMs: 0,
    initialStarterIndex: 0,
    multiplierRound: 9
  });
  Engine.forceStartAfterPeek(auto);
  auto.players[1].cards = [{ ...n1 }, { ...thief }];
  auto.drawnCard = { ...mesaharaty };
  auto.drawnFrom = 'deck';
  auto.phase = 'DRAWN_DECISION';
  Engine.applyAction(auto, 'p1', { type: 'DISCARD_DRAWN' });
  assert.equal(auto.phase, 'TURN_START', 'Auto thief cancel keeps round alive');
  assert.equal(auto.players[1].cards.filter(Boolean).length, 1, 'Thief removed from holder hand (fixed slot)');

  // 3b. Last round mode: blind_quad (no initial peek + x4)
  const bq = Engine.createGame({
    players: [{ id: 'p1', name: 'P1' }, { id: 'p2', name: 'P2' }],
    totalRounds: 3,
    lastRoundMode: 'blind_quad',
    initialStarterIndex: 0
  });
  bq.round = 2;
  Engine.startNextRound(bq);
  assert.equal(bq.phase, 'TURN_START', 'blind_quad must skip initial peek');
  assert.equal(bq.roundMultiplier, 4, 'blind_quad must multiply final round by x4');

  // 4. Ala Kefak fallback when discard has no action cards yet -> PEEK_OWN / PEEK_OTHER
  const ak = Engine.createGame({
    players: [{ id: 'p1', name: 'P1' }, { id: 'p2', name: 'P2' }],
    initialStarterIndex: 0,
    multiplierRound: 9
  });
  Engine.forceStartAfterPeek(ak);
  ak.discardPile = [{ ...n1 }];
  ak.drawnCard = { ...alaKefak };
  ak.drawnFrom = 'deck';
  ak.phase = 'DRAWN_DECISION';
  Engine.applyAction(ak, 'p1', { type: 'DISCARD_DRAWN' });
  assert.deepEqual(ak.pendingAction.availableAbilities, ['PEEK_OWN', 'PEEK_OTHER']);

  // 5. Kaab Dayer mode OWN_2 peeks 2 own cards
  const kb = Engine.createGame({
    players: [{ id: 'p1', name: 'P1' }, { id: 'p2', name: 'P2' }],
    initialStarterIndex: 0,
    multiplierRound: 9
  });
  Engine.forceStartAfterPeek(kb);
  kb.drawnCard = { ...kaab };
  kb.drawnFrom = 'deck';
  kb.phase = 'DRAWN_DECISION';
  Engine.applyAction(kb, 'p1', { type: 'DISCARD_DRAWN' });
  assert.equal(kb.pendingAction.step, 'MODE');
  assert.equal(Engine.applyAction(kb, 'p1', { type: 'ACTION_SELECT', mode: 'OWN_2' }).ok, true);
  assert.equal(Engine.applyAction(kb, 'p1', { type: 'ACTION_SELECT', ownIndices: [0, 2] }).ok, true);
  assert.equal(kb.tablePeek.items.length, 2);

  // 6. Thief disabled by default (acts as plain 10 card)
  const th = Engine.createGame({
    players: [{ id: 'p1', name: 'P1' }, { id: 'p2', name: 'P2' }],
    thiefMode: 'disabled',
    initialStarterIndex: 0,
    multiplierRound: 9
  });
  Engine.forceStartAfterPeek(th);
  th.drawnCard = { ...thief };
  th.drawnFrom = 'deck';
  th.phase = 'DRAWN_DECISION';
  Engine.applyAction(th, 'p1', { type: 'DISCARD_DRAWN' });
  assert.equal(th.phase, 'TURN_START', 'Disabled thief must act as plain 10-point card');

  // 7. Skrew caller protection during final turn + Friendly tie rule
  const pr = Engine.createGame({
    players: [{ id: 'p1', name: 'P1' }, { id: 'p2', name: 'P2' }, { id: 'p3', name: 'P3' }],
    protectSkrewCaller: true,
    tieRule: 'friendly',
    initialStarterIndex: 0,
    multiplierRound: 9
  });
  Engine.forceStartAfterPeek(pr);
  pr.turnCount = 6;
  pr.players[0].cards = [{ ...n1 }];
  pr.players[1].cards = [{ ...n1 }];
  pr.players[2].cards = [{ ...p20 }];
  Engine.applyAction(pr, 'p1', { type: 'CALL_SKREW' });
  pr.drawnCard = { ...blindSwap };
  pr.drawnFrom = 'deck';
  pr.phase = 'DRAWN_DECISION';
  Engine.applyAction(pr, 'p2', { type: 'DISCARD_DRAWN' });
  assert.equal(
    Engine.applyAction(pr, 'p2', { type: 'ACTION_SELECT', ownIndex: 0, targetPlayerId: 'p1', targetIndex: 0 }).ok,
    false,
    'Protected Skrew caller cannot be targeted with swap'
  );
  Engine.applyAction(pr, 'p2', { type: 'ACTION_SELECT', ownIndex: 0, targetPlayerId: 'p3', targetIndex: 0 });
  pr.deck.push({ ...n1 });
  Engine.applyAction(pr, 'p3', { type: 'DRAW_DECK' });
  Engine.applyAction(pr, 'p3', { type: 'DISCARD_DRAWN' });
  assert.equal(pr.phase, 'ROUND_END');
  // Friendly tie rule gives BOTH tied players 0 points
  const fr = Engine.createGame({
    players: [{ id: 'p1', name: 'P1' }, { id: 'p2', name: 'P2' }],
    tieRule: 'friendly',
    initialStarterIndex: 0,
    multiplierRound: 9
  });
  Engine.forceStartAfterPeek(fr);
  fr.turnCount = 4;
  fr.players[0].cards = [{ ...n1 }];
  fr.players[1].cards = [{ ...n1 }];
  Engine.applyAction(fr, 'p1', { type: 'CALL_SKREW' });
  fr.deck.push({ ...n6 });
  Engine.applyAction(fr, 'p2', { type: 'DRAW_DECK' });
  Engine.applyAction(fr, 'p2', { type: 'DISCARD_DRAWN' });
  assert.equal(fr.players[0].lastRoundApplied, 0, 'Friendly tie gives caller 0');
  assert.equal(fr.players[1].lastRoundApplied, 0, 'Friendly tie gives tied opponent 0');

  // 8. Kooz Double + Tie-Breaker round
  const kz = Engine.createGame({
    players: [{ id: 'p1', name: 'P1' }, { id: 'p2', name: 'P2' }],
    totalRounds: 3,
    enableKoozDouble: true,
    initialStarterIndex: 0,
    multiplierRound: 9
  });
  Engine.forceStartAfterPeek(kz);
  kz.players[0].cards = [{ ...n1 }];
  kz.players[1].cards = [{ ...n6 }];
  kz.drawnCard = { ...mesaharaty };
  kz.drawnFrom = 'deck';
  kz.phase = 'DRAWN_DECISION';
  Engine.applyAction(kz, 'p1', { type: 'DISCARD_DRAWN' });
  assert.equal(kz.lastPlacePlayerId, 'p2');
  assert.equal(Engine.applyAction(kz, 'p2', { type: 'REQUEST_KOOZ_DOUBLE' }).ok, true);
  Engine.applyAction(kz, 'p1', { type: 'NEXT_ROUND' });
  assert.equal(kz.roundMultiplier, 2, 'Kooz double must multiply next round x2');

  // 9. Basra anytime mode allows non-active player to match speed-basra & forbids unique cards
  const ba = Engine.createGame({
    players: [{ id: 'p1', name: 'P1' }, { id: 'p2', name: 'P2' }],
    basraMode: 'anytime',
    initialStarterIndex: 0,
    multiplierRound: 9
  });
  Engine.forceStartAfterPeek(ba);
  ba.players[1].cards = [{ ...n6 }, { ...n1 }];
  ba.discardPile.push({ ...n6 });
  ba.basraWindow = { cardKey: 'n6', cardTitle: '6', discardedBy: 'p1', resolved: false, openedAt: Date.now() };
  ba.currentPlayerIndex = 0; // P1's turn, P2 matches anytime!
  const anyRes = Engine.applyAction(ba, 'p2', { type: 'ATTEMPT_BASRA', cardIndex: 0 });
  assert.equal(anyRes.ok, true);
  assert.equal(anyRes.matched, true);
}

(async () => {
  testDeckCounts();
  console.log('PASS: testDeckCounts');
  testInitialPeekAndSanitization();
  console.log('PASS: testInitialPeekAndSanitization');
  testMandatorySwapRevealAndFoulPenalties();
  console.log('PASS: testMandatorySwapRevealAndFoulPenalties');
  testFiveRoundsVoteRotationAndPauseBank();
  console.log('PASS: testFiveRoundsVoteRotationAndPauseBank');
  testBasraMatchAndPenalty();
  console.log('PASS: testBasraMatchAndPenalty');
  testRamadanCardsAndSkrewDoubling();
  console.log('PASS: testRamadanCardsAndSkrewDoubling');
  testMesaharatyThiefCounterAndDrinkMenu();
  console.log('PASS: testMesaharatyThiefCounterAndDrinkMenu');
  testSmartBotAiSkrewPatience();
  console.log('PASS: testSmartBotAiSkrewPatience');
  testWildDiscardOnlyAndCannonPersistence();
  console.log('PASS: testWildDiscardOnlyAndCannonPersistence');
  testBotSimulationFullRound();
  console.log('PASS: testBotSimulationFullRound');
  testCompleteRulesFromSpec();
  console.log('PASS: testCompleteRulesFromSpec');
  await testWebSocketServer();
  console.log('PASS: testWebSocketServer');
  console.log('All Skrew 5-round, pause, vote, venue audio, and WebSocket server tests passed!');
})();
