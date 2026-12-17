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

  // Drawing from discard and clicking the other pile (deck) returns it to discard with NO penalty
  state.currentPlayerIndex = 0;
  state.phase = 'TURN_START';
  assert.equal(Engine.applyAction(state, 'p1', { type: 'DRAW_DISCARD' }).ok, true);
  const dropOtherDiscRes = Engine.applyAction(state, 'p1', { type: 'DRAW_DECK' });
  assert.equal(dropOtherDiscRes.ok, true);
  assert.notEqual(dropOtherDiscRes.penalty, true, 'Clicking other pile after drawing discard must not penalize');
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

  // Round 2: Multiplier Vote + Starter Rotation (1 -> 2)
  Engine.applyAction(state, 'p1', { type: 'NEXT_ROUND' });
  assert.equal(state.round, 2);
  assert.equal(state.phase, 'MULTIPLIER_VOTE');
  Engine.applyAction(state, 'p1', { type: 'CAST_MULTIPLIER_VOTE', value: 4 });
  Engine.applyAction(state, 'p2', { type: 'CAST_MULTIPLIER_VOTE', value: 4 });
  Engine.applyAction(state, 'p3', { type: 'CAST_MULTIPLIER_VOTE', value: 2 });
  assert.equal(state.phase, 'INITIAL_PEEK');
  assert.equal(state.roundMultiplier, 4);
  assert.equal(state.currentPlayerIndex, 2, 'Round 2 must rotate starter from 1 to 2');

  Engine.forceStartAfterPeek(state);
  state.currentPlayerIndex = 0;
  state.phase = 'TURN_START';
  state.players[0].cards = [{ ...n1 }]; // lowest raw = 1 -> 0 points (not multiplied!)
  state.players[1].cards = [{ ...n6 }]; // 6 * 4 = 24
  state.players[2].cards = [{ ...n6 }]; // 6 * 4 = 24
  state.discardPile.push({ ...n1 });
  state.basraWindow = { cardKey: 'n1', cardTitle: '1', discardedBy: 'p2', resolved: false, openedAt: Date.now() };
  Engine.applyAction(state, 'p1', { type: 'ATTEMPT_BASRA', cardIndex: 0 });
  assert.equal(state.players[0].lastRoundApplied, 0, 'Round winner must stay 0 even on x4 round');
  assert.equal(state.players[1].lastRoundApplied, 24);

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

  // Matching Basra on active player (P2) drops card cleanly
  const rightRes = Engine.applyAction(state, 'p2', { type: 'ATTEMPT_BASRA', cardIndex: 0 });
  assert.equal(rightRes.ok, true);
  assert.equal(rightRes.matched, true);
  assert.equal(state.players[1].cards.length, 4);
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

  // First enters 10s Mesaharaty Challenge where everyone sees all own cards
  assert.equal(state.phase, 'MESAHARATY_CHALLENGE');
  const view1 = Engine.sanitizeForPlayer(state, 'p1');
  const view2 = Engine.sanitizeForPlayer(state, 'p2');
  assert.ok(view1.players[0].cards.every((c) => c.hidden === false), 'P1 sees own cards during challenge');
  assert.ok(view1.players[1].cards.every((c) => c.hidden === true), 'P1 never sees P2 cards');
  assert.ok(view2.players[1].cards.every((c) => c.hidden === false), 'P2 sees own cards during challenge');

  // After 10s timeout with no El Haramy played, Forced Skrew triggers!
  Engine.resolveMesaharatyTimeout(state);
  assert.equal(state.skrewCallerIndex, 0);
  assert.equal(state.forcedSkrew, true);
  assert.equal(state.currentPlayerIndex, 1);

  // Scores remain hidden during active gameplay, and become visible at ROUND_END / MATCH_END
  const midView1 = Engine.sanitizeForPlayer(state, 'p1');
  assert.equal(midView1.players[1].totalScore, null, 'Opponent points must stay hidden during play');

  state.deck.push({ ...n1 });
  Engine.applyAction(state, 'p2', { type: 'DRAW_DECK' });
  Engine.applyAction(state, 'p2', { type: 'DISCARD_DRAWN' });

  assert.equal(state.phase, 'ROUND_END');
  assert.equal(state.players[0].lastRoundRaw, 21);
  assert.equal(state.players[0].lastRoundApplied, 42, 'Losing Skrew must double score');
  assert.equal(state.players[1].lastRoundApplied, 0, 'Lowest player gets 0');

  // At round end & score screen, all players' scores become visible
  const endView1 = Engine.sanitizeForPlayer(state, 'p1');
  assert.equal(endView1.players[0].lastRoundRaw, 21);
  assert.equal(endView1.players[1].lastRoundRaw, 2, 'Opponent round points become visible at ROUND_END');
  assert.equal(endView1.players[1].totalScore, 0, 'Opponent total points become visible at ROUND_END');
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

  // Playing El Haramy removes it from P2's hand and cancels Forced Skrew
  const goodCounter = Engine.applyAction(state, 'p2', { type: 'COUNTER_MESAHARATY_THIEF', cardIndex: 1 });
  assert.equal(goodCounter.cancelled, true);
  assert.equal(state.players[1].cards.length, 2);
  assert.equal(state.skrewCallerIndex, null, 'Forced Skrew must be cancelled');
  assert.equal(state.phase, 'TURN_START');
  assert.equal(state.currentPlayerIndex, 1);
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
  await testWebSocketServer();
  console.log('PASS: testWebSocketServer');
  console.log('All Skrew 5-round, pause, vote, venue audio, and WebSocket server tests passed!');
})();
