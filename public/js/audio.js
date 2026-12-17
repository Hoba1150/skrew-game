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

  const VENUE_LAYERS = {
    ahwa: [
      { url: '/audio/amb_crowd.ogg', volume: 0.17 },
      { url: '/audio/ahwa_om_kalsoum.mp3', volume: 0.19 }
    ],
    cafe: [
      { url: '/audio/cafe_jazz.mp3', volume: 0.18 },
      { url: '/audio/amb_rain.ogg', volume: 0.17 },
      { url: '/audio/espresso.ogg', volume: 0.12 },
      { url: '/audio/amb_crowd.ogg', volume: 0.08 }
    ],
    room: [
      { url: '/audio/room_lofi.ogg', volume: 0.21 },
      { url: '/audio/amb_clock.ogg', volume: 0.18 }
    ]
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
    const layers = VENUE_LAYERS[targetVenue] || VENUE_LAYERS.ahwa;
    const startDelayTimer = setTimeout(() => {
      if (muted || currentVenue !== targetVenue) return;
      layers.forEach((cfg, idx) => {
        const subT = setTimeout(() => {
          if (muted || currentVenue !== targetVenue) return;
          try {
            const el = new Audio(cfg.url);
            el.preload = 'metadata';
            el.loop = true;
            el.volume = cfg.volume;
            const p = el.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
            ambienceEls.push(el);
          } catch (_) {}
        }, idx * 240);
        venueTimers.push(subT);
      });
    }, 500);
    venueTimers.push(startDelayTimer);

    if (currentVenue === 'ahwa') {
      // Shisha water bubbling + neighboring dominoes + tea spoon/glass clinks + pouring tea
      venueTimers.push(setInterval(() => {
        if (!muted && ambienceEls.length > 0 && Math.random() < 0.50) {
          playRandom('shisha', 0.24, 2400);
        }
      }, 10500));

      venueTimers.push(setInterval(() => {
        if (!muted && ambienceEls.length > 0 && Math.random() < 0.60) {
          playRandom('domino', 0.24);
          if (Math.random() < 0.65) {
            setTimeout(() => playRandom('domino', 0.18), 250 + Math.random() * 240);
          }
        }
      }, 6800));

      venueTimers.push(setInterval(() => {
        if (!muted && ambienceEls.length > 0 && Math.random() < 0.40) {
          playRandom('glass', 0.20);
        }
      }, 9200));
    } else if (currentVenue === 'cafe') {
      // Coffee beans grinder + espresso pour + porcelain cup clinks + distant cafe sip
      venueTimers.push(setInterval(() => {
        if (!muted && ambienceEls.length > 0 && Math.random() < 0.45) {
          playRandom('grinder', 0.16, 1900);
        }
      }, 12500));

      venueTimers.push(setInterval(() => {
        if (!muted && ambienceEls.length > 0 && Math.random() < 0.45) {
          playRandom('glass', 0.18);
        }
      }, 8600));

      venueTimers.push(setInterval(() => {
        if (!muted && ambienceEls.length > 0 && Math.random() < 0.35) {
          playRandom('pour', 0.16, 1500);
        }
      }, 13500));
    } else if (currentVenue === 'room') {
      // Soda can pop + drink pour + glass clinks in cozy friend room
      venueTimers.push(setInterval(() => {
        if (!muted && ambienceEls.length > 0 && Math.random() < 0.42) {
          playRandom('soda', 0.22);
        }
      }, 13000));

      venueTimers.push(setInterval(() => {
        if (!muted && ambienceEls.length > 0 && Math.random() < 0.38) {
          playRandom('glass', 0.16);
        }
      }, 9500));

      venueTimers.push(setInterval(() => {
        if (!muted && ambienceEls.length > 0 && Math.random() < 0.32) {
          playRandom('pour', 0.14, 1300);
        }
      }, 15000));
    }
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
      playFile('/audio/drop.wav', 0.72);
      setTimeout(() => playFile('/audio/confirm.wav', 0.52), 70);
    },
    danger() {
      playFile('/audio/danger_buzzer.ogg', 0.70, 1050);
      setTimeout(() => playFile('/audio/error.wav', 0.52), 120);
    },
    penalty() {
      playFile('/audio/danger_buzzer.ogg', 0.70, 1050);
      setTimeout(() => playFile('/audio/error.wav', 0.52), 120);
    },
    skrew() {
      playRandom('skrew', 0.78);
      setTimeout(() => playFile('/audio/confirm.wav', 0.45), 110);
    },
    mesaharaty() {
      playFile('/audio/bong.wav', 0.78);
      setTimeout(() => playFile('/audio/bong.wav', 0.68), 240);
    },
    serveDrink() {
      playFile('/audio/drink_pour.ogg', 0.52, 1300);
      setTimeout(() => playFile('/audio/glass.wav', 0.44), 260);
    },
    sipDrink() {
      playFile('/audio/sip_drink.ogg', 0.78, 1750);
      setTimeout(() => playFile('/audio/glass.wav', 0.36), 1400);
    },
    serveSmoke() {
      playFile('/audio/domino_switch_001.wav', 0.45, 550);
      setTimeout(() => playFile('/audio/glass.wav', 0.30), 220);
    },
    shishaPuff() {
      playFile('/audio/shisha_bubble.ogg', 0.72, 2300);
      setTimeout(() => playFile('/audio/amb_rain.ogg', 0.34, 1550), 1750);
    },
    cigPuff() {
      playFile('/audio/espresso.ogg', 0.28, 1100);
      setTimeout(() => playFile('/audio/amb_rain.ogg', 0.32, 1450), 1050);
    },
    win() { playRandom('win', 0.75); }
  };

  globalScope.SkrewAudio = SFX;
})(window);
