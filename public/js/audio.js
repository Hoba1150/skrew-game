(function (globalScope) {
  'use strict';

  /*
   * Strictly uses real downloaded CC0 / Public Domain & CC-BY audio files in /audio/ (no oscillators/synthesis).
   * Credits:
   * - Card/Game SFX: Kenney Audio Packs (CC0) & PDsounds / Wikimedia Commons (CC0/PD)
   * - Cafe & Room Music: "Jazz Brunch" & "Study And Relax" by Kevin MacLeod (incompetech.com, CC BY 4.0)
   * - Ahwa Music: Public Domain 78rpm archive recording (Om Kalsoum - Archive.org)
   */
  const SFX_POOL = {
    deal: ['/audio/cardSlide1.ogg', '/audio/cardSlide2.ogg', '/audio/cardSlide3.ogg'],
    flip: ['/audio/cardPlace1.ogg', '/audio/cardPlace2.ogg', '/audio/cardPlace3.ogg'],
    draw: ['/audio/cardSlide2.ogg', '/audio/cardSlide3.ogg'],
    hover: ['/audio/cardSlide1.ogg'],
    tick: ['/audio/tick.wav'],
    basra: ['/audio/drop.wav', '/audio/confirm.wav'],
    danger: ['/audio/danger_buzzer.ogg'],
    penalty: ['/audio/error.wav'],
    skrew: ['/audio/bong.wav'],
    win: ['/audio/win.ogg'],
    glass: ['/audio/glass.wav'],
    pour: ['/audio/drink_pour.ogg'],
    sip: ['/audio/sip_drink.ogg'],
    grinder: ['/audio/cafe_grinder.ogg'],
    soda: ['/audio/room_soda.ogg'],
    domino: [
      '/audio/domino_click_001.wav',
      '/audio/domino_click_003.wav',
      '/audio/domino_click_004.wav',
      '/audio/domino_switch_001.wav'
    ],
    shisha: ['/audio/shisha_bubble.ogg']
  };

  // ENHANCED: Spatial venue layers with dynamic mixing, crossfades, and positional cues
  const VENUE_LAYERS = {
    ahwa: {
      base: [
        { url: '/audio/amb_crowd.ogg', volume: 0.22, spatial: 0.6 },      // Crowd murmur
        { url: '/audio/ahwa_om_kalsoum.mp3', volume: 0.25, spatial: 0.3 } // Music from wall speaker
      ],
      spot: [
        { key: 'shisha', interval: [8000, 14000], volume: 0.35, chance: 0.65 },    // Water bubbling
        { key: 'domino', interval: [5000, 9000], volume: 0.28, chance: 0.7 },      // Domino clicks
        { key: 'glass', interval: [7000, 12000], volume: 0.25, chance: 0.5 },      // Tea glass clinks
        { key: 'pour', interval: [10000, 18000], volume: 0.22, chance: 0.4 }       // Tea pouring
      ]
    },
    cafe: {
      base: [
        { url: '/audio/cafe_jazz.mp3', volume: 0.22, spatial: 0.4 },      // Jazz from ceiling speakers
        { url: '/audio/amb_rain.ogg', volume: 0.2, spatial: 0.8 },        // Rain on windows
        { url: '/audio/espresso.ogg', volume: 0.15, spatial: 0.9 }        // Espresso machine
      ],
      spot: [
        { key: 'grinder', interval: [10000, 18000], volume: 0.2, chance: 0.5 },    // Bean grinder
        { key: 'glass', interval: [6000, 11000], volume: 0.22, chance: 0.55 },     // Porcelain clinks
        { key: 'pour', interval: [12000, 20000], volume: 0.18, chance: 0.45 },     // Milk/coffee pour
        { key: 'sip', interval: [15000, 25000], volume: 0.15, chance: 0.3 }        // Distant sipping
      ]
    },
    room: {
      base: [
        { url: '/audio/room_lofi.ogg', volume: 0.26, spatial: 0.5 },       // Lo-fi from laptop/speaker
        { url: '/audio/amb_clock.ogg', volume: 0.22, spatial: 0.7 }        // Wall clock ticking
      ],
      spot: [
        { key: 'soda', interval: [11000, 17000], volume: 0.28, chance: 0.5 },       // Soda can pop
        { key: 'glass', interval: [8000, 13000], volume: 0.2, chance: 0.45 },       // Glass clinks
        { key: 'pour', interval: [13000, 22000], volume: 0.16, chance: 0.4 },       // Drink pour
        { key: 'sip', interval: [18000, 30000], volume: 0.14, chance: 0.3 }         // Sipping
      ]
    }
  };

  let muted = localStorage.getItem('skrew_muted') === '1';
  let currentVenue = null;
  let ambienceEls = [];
  let venueTimers = [];
  const activePoolCache = new Map();

  function playFile(url, volume = 0.65, maxDurationMs = 0) {
    if (muted || typeof Audio === 'undefined') return null;
    try {
      let bank = activePoolCache.get(url);
      if (!bank) {
        bank = [];
        activePoolCache.set(url, bank);
      }
      let audio = bank.find((a) => a.paused || a.ended);
      if (!audio) {
        if (bank.length >= 4) {
          audio = bank[0];
          audio.currentTime = 0;
        } else {
          audio = new Audio(url);
          bank.push(audio);
        }
      }
      if (audio._stopTimer) {
        clearTimeout(audio._stopTimer);
        audio._stopTimer = null;
      }
      audio.volume = Math.max(0, Math.min(1, volume));
      audio.currentTime = 0;
      const p = audio.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
      if (maxDurationMs > 0) {
        audio._stopTimer = setTimeout(() => {
          try {
            audio.pause();
            audio.currentTime = 0;
          } catch (_) {}
          audio._stopTimer = null;
        }, maxDurationMs);
      }
      return audio;
    } catch (_) {
      return null;
    }
  }

  function playRandom(listKey, volume = 0.65, maxDurationMs = 0) {
    const list = SFX_POOL[listKey];
    if (!list || list.length === 0) return null;
    const url = list[Math.floor(Math.random() * list.length)];
    return playFile(url, volume, maxDurationMs);
  }

  function startVenueAmbience(venue) {
    currentVenue = venue || 'ahwa';
    stopVenueAmbience(false);
    if (muted || typeof Audio === 'undefined') return;

    const targetVenue = currentVenue;
    const venueCfg = VENUE_LAYERS[targetVenue] || VENUE_LAYERS.ahwa;
    
    // Start base layers with staggered crossfade
    venueCfg.base.forEach((cfg, idx) => {
      const subT = setTimeout(() => {
        if (muted || currentVenue !== targetVenue) return;
        try {
          const el = new Audio(cfg.url);
          el.preload = 'metadata';
          el.loop = true;
          // Spatial volume: lower when "far" from source
          el.volume = cfg.volume * (1.0 - cfg.spatial * 0.3);
          el._spatial = cfg.spatial;
          const p = el.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
          ambienceEls.push(el);
        } catch (_) {}
      }, idx * 300);
      venueTimers.push(subT);
    });

    // Dynamic spot sounds with natural variation
    venueCfg.spot.forEach((spot) => {
      const scheduleNext = () => {
        if (muted || currentVenue !== targetVenue) return;
        const [minInt, maxInt] = spot.interval;
        const delay = minInt + Math.random() * (maxInt - minInt);
        const t = setTimeout(() => {
          if (Math.random() < spot.chance && !muted && ambienceEls.length > 0) {
            playFile(`/audio/${spot.key}.ogg`, spot.volume, 3000).catch(() => {});
          }
          scheduleNext();
        }, delay);
        venueTimers.push(t);
      };
      scheduleNext();
    });
  }

  function stopVenueAmbience(clearVenue = true) {
    while (venueTimers.length > 0) {
      clearInterval(venueTimers.pop());
    }
    while (ambienceEls.length > 0) {
      const el = ambienceEls.pop();
      try {
        el.pause();
        el.currentTime = 0;
      } catch (_) {}
    }
    if (clearVenue) currentVenue = null;
  }

  function unlockOnGesture() {
    if (muted || !currentVenue) return;
    if (ambienceEls.length === 0) {
      startVenueAmbience(currentVenue);
    } else {
      ambienceEls.forEach((el) => {
        if (el.paused) {
          const p = el.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      });
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', unlockOnGesture, { passive: true });
  }

  const SFX = {
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      localStorage.setItem('skrew_muted', muted ? '1' : '0');
      if (muted) {
        stopVenueAmbience(false);
      } else if (currentVenue) {
        startVenueAmbience(currentVenue);
      }
      return muted;
    },
    setVenue(venue) {
      if (venue && venue !== currentVenue) {
        startVenueAmbience(venue);
      } else if (venue && ambienceEls.length === 0 && !muted) {
        startVenueAmbience(venue);
      }
    },
    stopVenue() {
      stopVenueAmbience(true);
    },
    hover() { playRandom('hover', 0.18); },
    deal() { playRandom('deal', 0.48); },
    flip() { playRandom('flip', 0.58); },
    draw() { playRandom('draw', 0.54); },
    tick() { playRandom('tick', 0.42); },
    basra() {
      playFile('/audio/drop.wav', 0.85);
      setTimeout(() => playFile('/audio/confirm.wav', 0.65), 60);
      setTimeout(() => playFile('/audio/glass.wav', 0.4), 180);
    },
    danger() {
      playFile('/audio/danger_buzzer.ogg', 0.8, 1050);
      setTimeout(() => playFile('/audio/error.wav', 0.6), 120);
    },
    penalty() {
      playFile('/audio/danger_buzzer.ogg', 0.8, 1050);
      setTimeout(() => playFile('/audio/error.wav', 0.6), 120);
    },
    skrew() {
      playFile('/audio/bong.wav', 0.9);
      setTimeout(() => playFile('/audio/confirm.wav', 0.55), 100);
      setTimeout(() => playFile('/audio/glass.wav', 0.35), 200);
    },
    mesaharaty() {
      playFile('/audio/bong.wav', 0.9);
      setTimeout(() => playFile('/audio/bong.wav', 0.78), 220);
      setTimeout(() => playFile('/audio/bong.wav', 0.65), 440);
    },
    serveDrink() {
      playFile('/audio/drink_pour.ogg', 0.6, 1500);
      setTimeout(() => playFile('/audio/glass.wav', 0.5), 300);
    },
    sipDrink() {
      playFile('/audio/sip_drink.ogg', 0.85, 1800);
      setTimeout(() => playFile('/audio/glass.wav', 0.4), 1500);
    },
    serveSmoke() {
      playFile('/audio/shisha_bubble.ogg', 0.5, 600);
      setTimeout(() => playFile('/audio/glass.wav', 0.35), 250);
    },
    shishaPuff() {
      playFile('/audio/shisha_bubble.ogg', 0.8, 2500);
      setTimeout(() => playFile('/audio/amb_crowd.ogg', 0.25, 1200), 1800);
    },
    cigPuff() {
      playFile('/audio/espresso.ogg', 0.35, 1200);
      setTimeout(() => playFile('/audio/amb_crowd.ogg', 0.2, 1000), 1100);
    },
    win() { 
      playRandom('win', 0.9);
      setTimeout(() => playFile('/audio/confirm.wav', 0.6), 500);
      setTimeout(() => playFile('/audio/glass.wav', 0.45), 800);
    }
  };

  globalScope.SkrewAudio = SFX;
})(window);
