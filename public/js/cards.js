(function (globalScope) {
  'use strict';

  const CARD_CATALOG = {
    n1: { key: 'n1', title: '1', badge: '1', value: 1, count: 4, theme: 'blue', category: 'number', ability: null, desc: 'ورقة رقم 1 — قيمة نقطة واحدة فقط.' },
    n2: { key: 'n2', title: '2', badge: '2', value: 2, count: 4, theme: 'blue', category: 'number', ability: null, desc: 'ورقة رقم 2 — قيمتها نقطتان.' },
    n3: { key: 'n3', title: '3', badge: '3', value: 3, count: 4, theme: 'blue', category: 'number', ability: null, desc: 'ورقة رقم 3 — قيمتها 3 نقاط.' },
    n4: { key: 'n4', title: '4', badge: '4', value: 4, count: 4, theme: 'blue', category: 'number', ability: null, desc: 'ورقة رقم 4 — قيمتها 4 نقاط.' },
    n5: { key: 'n5', title: '5', badge: '5', value: 5, count: 4, theme: 'blue', category: 'number', ability: null, desc: 'ورقة رقم 5 — قيمتها 5 نقاط.' },
    n6: { key: 'n6', title: '6', badge: '6', value: 6, count: 4, theme: 'blue', category: 'number', ability: null, desc: 'ورقة رقم 6 — قيمتها 6 نقاط.' },

    p7: { key: 'p7', title: '7', subtitle: 'بص في ورقتك', badge: '7', value: 7, count: 4, theme: 'green', category: 'action', ability: 'PEEK_OWN', desc: 'بص في ورقة واحدة من ورقك المقلوب واحفظها.' },
    p8: { key: 'p8', title: '8', subtitle: 'بص في ورقتك', badge: '8', value: 8, count: 4, theme: 'green', category: 'action', ability: 'PEEK_OWN', desc: 'بص في ورقة واحدة من ورقك المقلوب واحفظها.' },
    p9: { key: 'p9', title: '9', subtitle: 'بص في ورقة غيرك', badge: '9', value: 9, count: 4, theme: 'green', category: 'action', ability: 'PEEK_OTHER', desc: 'بص في ورقة واحدة من ورق أي لاعب تاني.' },
    p10: { key: 'p10', title: '10', subtitle: 'بص في ورقة غيرك', badge: '10', value: 10, count: 4, theme: 'green', category: 'action', ability: 'PEEK_OTHER', desc: 'بص في ورقة واحدة من ورق أي لاعب تاني.' },

    khod_w_hat: { key: 'khod_w_hat', title: 'خد وهات', badge: '10', value: 10, count: 4, theme: 'blue', category: 'action', ability: 'BLIND_SWAP', desc: 'بدّل ورقة من عندك بورقة من عند أي لاعب تاني على العمياني.' },
    khod_bas: { key: 'khod_bas', title: 'خد بس', badge: '10', value: 10, count: 1, theme: 'blue', category: 'action', ability: 'GIVE_CARD', desc: 'اختر ورقة من عندك وادّيها لأي لاعب تاني تزيد على ورقه!' },
    shoof_w_baddel: { key: 'shoof_w_baddel', title: 'شوف وبدل', badge: '10', value: 10, count: 1, theme: 'blue', category: 'action', ability: 'PEEK_AND_SWAP', desc: 'بص على ورقة من عندك وورقة من عند خصمك، وقرر تبدّلهم أو تسيبهم.' },
    kaab_dayer: { key: 'kaab_dayer', title: 'كعب داير', badge: '10', value: 10, count: 2, theme: 'blue', category: 'action', ability: 'PEEK_ALL', desc: 'بص على ورقة واحدة من عند كل لاعب على الطاولة.' },
    basra_card: { key: 'basra_card', title: 'بصرة', badge: '10', value: 10, count: 2, theme: 'blue', category: 'action', ability: 'FREE_BASRA', desc: 'ارمِ أي ورقة من ورقك مباشرة على الأرض كـ "بصرة مجانية" لتقليل ورقك.' },
    el_haramy: { key: 'el_haramy', title: 'الحرامي', badge: '10', value: 10, count: 1, theme: 'blue', category: 'action', ability: 'THIEF_STEAL', desc: 'بص على ورقة من عند خصم، ولو عجبتك اسرقها وبدّلها بورقة من عندك!' },
    ala_kefak: { key: 'ala_kefak', title: 'على كيفك', badge: '10', value: 10, count: 1, theme: 'blue', category: 'action', ability: 'WILD_ACTION', desc: 'اختار أي قدرة أكشن تعجبك ونفذها فوراً!' },

    screwdriver: { key: 'screwdriver', title: 'سكرو درايفر', badge: '0', value: 0, count: 2, theme: 'green', category: 'special', ability: null, desc: 'كارت بمفك سكرو — قيمته صفر نقطة! حافظ عليه.' },
    minus_1: { key: 'minus_1', title: '-1', badge: '-1', value: -1, count: 1, theme: 'green', category: 'special', ability: null, desc: 'أقوى كارت نقطي في اللعبة — ينقص مجموعك نقطة كاملة (-1).' },
    plus_20: { key: 'plus_20', title: '+20', badge: '20', value: 20, count: 4, theme: 'red', category: 'penalty', ability: null, desc: 'كارت تقيل بـ 20 نقطة! حاول تتخلص منه بسرعة.' },
    red_skrew: { key: 'red_skrew', title: 'سكرو', badge: '25', value: 25, count: 2, theme: 'red', category: 'penalty', ability: null, desc: 'كارت سكرو الأحمر — أكبر عقوبة بـ 25 نقطة!' },

    ramadan_cannon: { key: 'ramadan_cannon', title: 'المدفع', subtitle: 'اختار لاعب يكشف كل ورقه', badge: '10', value: 10, count: 1, theme: 'ramadan', category: 'action', ability: 'REVEAL_PLAYER', ramadan: true, desc: 'كارت رمضان: اختر أي لاعب ليكشف جميع أوراقه أمام الجميع!' },
    ramadan_khoshaf: { key: 'ramadan_khoshaf', title: 'الخشاف', subtitle: 'اسحب ٤ واختار ١', badge: '10', value: 10, count: 1, theme: 'ramadan', category: 'action', ability: 'DRAW_4_PICK_1', ramadan: true, desc: 'كارت رمضان: اسحب 4 كروت سرية من الميدان واختار 1 تبدّله بورقة من عندك.' },
    ramadan_mesaharaty: { key: 'ramadan_mesaharaty', title: 'المسحراتي', subtitle: 'سكرو إجباري', badge: '10', value: 10, count: 1, theme: 'ramadan', category: 'action', ability: 'FORCED_SKREW', ramadan: true, desc: 'كارت رمضان: إعلان "سكرو إجباري"! تبدأ اللفة الأخيرة فوراً للجميع.' }
  };

  function buildDeck(options) {
    const opts = options || {};
    const includeRamadan = opts.includeRamadan !== false;
    const deck = [];
    let uid = 1;
    Object.values(CARD_CATALOG).forEach((tpl) => {
      if (tpl.ramadan && !includeRamadan) return;
      for (let i = 0; i < tpl.count; i++) {
        deck.push({
          id: `c_${uid++}_${tpl.key}`,
          key: tpl.key,
          title: tpl.title,
          subtitle: tpl.subtitle || '',
          badge: tpl.badge,
          value: tpl.value,
          theme: tpl.theme,
          category: tpl.category,
          ability: tpl.ability,
          ramadan: !!tpl.ramadan,
          desc: tpl.desc
        });
      }
    });
    return deck;
  }

  function getThemeColors(theme) {
    switch (theme) {
      case 'green':
        return {
          outer: '#07441f',
          top: '#0c6b34',
          mid: '#085227',
          bottom: '#043317',
          frame: '#dfe6ee',
          frameHi: '#ffffff',
          frameLo: '#99a8b8',
          accent: '#f7c948'
        };
      case 'red':
        return {
          outer: '#8e0a11',
          top: '#d41620',
          mid: '#b61018',
          bottom: '#76090f',
          frame: '#eef2f6',
          frameHi: '#ffffff',
          frameLo: '#b2bac4',
          accent: '#ffd863'
        };
      case 'ramadan':
        return {
          outer: '#3a0613',
          top: '#6b1027',
          mid: '#4d0a1a',
          bottom: '#2a040d',
          frame: '#e5b73b',
          frameHi: '#ffe68c',
          frameLo: '#9a6e13',
          accent: '#ffd863'
        };
      case 'blue':
      default:
        return {
          outer: '#091944',
          top: '#122f74',
          mid: '#0d2257',
          bottom: '#071436',
          frame: '#e3e8f0',
          frameHi: '#ffffff',
          frameLo: '#9ba8b8',
          accent: '#f7c948'
        };
    }
  }

  // --- Deterministic PRNG for star speckles & linen card grain ---
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawStar4(ctx, cx, cy, rOuter, rInner, fill) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? rOuter : rInner;
      const a = (i * Math.PI) / 4;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  }

  function drawStar5(ctx, cx, cy, rOuter, rInner, fill) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? rOuter : rInner;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  }

  function paintLinenGrain(ctx, w, h, alpha) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 6) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.strokeStyle = `rgba(0,0,0,${alpha * 1.2})`;
    for (let y = 0; y < h; y += 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function paintOrnamentalSeal(ctx, cx, cy, radius, strokeColor, fillGrad) {
    ctx.save();
    ctx.translate(cx, cy);

    // Subtle outer glow
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;

    // 8-lobe scalloped outer rosette
    ctx.beginPath();
    const lobes = 8;
    for (let i = 0; i <= 160; i++) {
      const a = (i / 160) * Math.PI * 2;
      const wave = 1 + 0.065 * Math.cos(a * lobes);
      const px = Math.cos(a) * radius * wave;
      const py = Math.sin(a) * radius * wave;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (fillGrad) {
      ctx.fillStyle = fillGrad;
      ctx.fill();
    }
    ctx.lineWidth = 5;
    ctx.strokeStyle = strokeColor;
    ctx.stroke();

    ctx.shadowColor = 'transparent';
    // Inner crisp circle
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.84, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = strokeColor;
    ctx.stroke();

    // Accent sparkles at 10 and 4 o'clock
    drawStar4(ctx, -radius * 0.72, -radius * 0.68, 9, 2.5, '#ffffff');
    drawStar4(ctx, radius * 0.74, radius * 0.66, 7, 2, '#ffd863');
    ctx.restore();
  }

  function drawCurvedText(ctx, text, cx, cy, radius, startAngle, isBottom, color, font) {
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';

    const words = text.split(' ').filter(Boolean);
    const dir = isBottom ? -1 : 1;
    const totalSpread = words.length >= 4 ? 1.42 : 1.02;
    const step = words.length > 1 ? totalSpread / (words.length - 1) : 0;

    words.forEach((word, idx) => {
      const offset = words.length > 1 ? (idx - (words.length - 1) / 2) * step : 0;
      const ang = startAngle - dir * offset;
      ctx.save();
      ctx.translate(cx + Math.cos(ang) * radius, cy + Math.sin(ang) * radius);
      ctx.rotate(ang + (isBottom ? -Math.PI / 2 : Math.PI / 2));
      ctx.strokeText(word, 0, 0);
      ctx.fillText(word, 0, 0);
      ctx.restore();
    });
    ctx.restore();
  }

  const CARD_FONT = (weight, px) => `${weight} ${px}px "Cairo", "Segoe UI", Tahoma, Arial, sans-serif`;

  function paintThiefIllustration(ctx, cx, cy, s) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // Diamond frame
    ctx.save();
    ctx.rotate(Math.PI / 4);
    roundRectPath(ctx, -108, -108, 216, 216, 20);
    ctx.fillStyle = 'rgba(8, 21, 56, 0.75)';
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#e5ebf4';
    ctx.stroke();
    ctx.restore();

    // Stripped torso
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 42, 46, 36, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = '#182235';
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = '#eef2f7';
    for (let y = 10; y < 55; y += 13) {
      ctx.fillRect(-52, y, 104, 6);
    }
    ctx.restore();

    // Head
    ctx.beginPath();
    ctx.arc(0, -16, 40, 0, Math.PI * 2);
    ctx.fillStyle = '#f2c39a';
    ctx.fill();

    // Beanie hat
    ctx.beginPath();
    ctx.arc(0, -24, 42, Math.PI, Math.PI * 2);
    ctx.lineTo(44, -18);
    ctx.quadraticCurveTo(0, -30, -44, -18);
    ctx.closePath();
    ctx.fillStyle = '#1a2433';
    ctx.fill();
    ctx.strokeStyle = '#334663';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Thief mask
    roundRectPath(ctx, -37, -23, 74, 24, 11);
    ctx.fillStyle = '#121822';
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#53d1ff';
    ctx.beginPath();
    ctx.ellipse(-14, -11, 7.5, 4.5, 0, 0, Math.PI * 2);
    ctx.ellipse(14, -11, 7.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#102030';
    ctx.beginPath();
    ctx.arc(-14, -11, 2.5, 0, Math.PI * 2);
    ctx.arc(14, -11, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Smirk
    ctx.beginPath();
    ctx.arc(0, 2, 11, 0.15, Math.PI - 0.15);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#6c422a';
    ctx.stroke();

    // Gloved hands gripping sides
    [-64, 64].forEach((hx) => {
      ctx.beginPath();
      ctx.arc(hx, 30, 17, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1b263b';
      ctx.stroke();
    });

    // Label
    ctx.font = CARD_FONT(900, 32);
    ctx.textAlign = 'center';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#091840';
    ctx.strokeText('الحرامي', 0, 84);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('الحرامي', 0, 84);
    ctx.restore();
  }

  function paintGoldenHandsIllustration(ctx, cx, cy, s) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    ctx.save();
    ctx.rotate(Math.PI / 4);
    roundRectPath(ctx, -106, -106, 212, 212, 20);
    ctx.fillStyle = 'rgba(9, 25, 66, 0.72)';
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#e5ebf4';
    ctx.stroke();
    ctx.restore();

    const grad = ctx.createLinearGradient(-50, -30, 50, 70);
    grad.addColorStop(0, '#ffe37e');
    grad.addColorStop(0.5, '#e2a722');
    grad.addColorStop(1, '#9f6a0b');

    // Left & Right stylized golden hands
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.scale(side, 1);
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#5e3b04';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(16, 68);
      ctx.lineTo(14, 14);
      ctx.quadraticCurveTo(18, -18, 28, -20);
      ctx.lineTo(35, 6);
      ctx.lineTo(44, -26);
      ctx.lineTo(52, -24);
      ctx.lineTo(48, 10);
      ctx.lineTo(64, -18);
      ctx.lineTo(72, -14);
      ctx.lineTo(60, 28);
      ctx.lineTo(76, 12);
      ctx.lineTo(82, 20);
      ctx.quadraticCurveTo(56, 56, 36, 68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Sparkle bursts between hands
    drawStar4(ctx, 0, -4, 16, 4, '#ffd863');
    drawStar4(ctx, -20, 14, 9, 2.5, '#ffffff');
    drawStar4(ctx, 20, 14, 9, 2.5, '#ffffff');

    ctx.font = CARD_FONT(900, 32);
    ctx.textAlign = 'center';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#091840';
    ctx.strokeText('على كيفك', 0, -50);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('على كيفك', 0, -50);
    ctx.restore();
  }

  function paintKhodWHatIllustration(ctx, cx, cy, s, isBasOnly) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    const drawMiniCardHand = (x, y, rot) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      roundRectPath(ctx, -22, -32, 44, 64, 7);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#c9d4e3';
      ctx.stroke();
      // Cartoon hand cuff
      roundRectPath(ctx, -14, 14, 28, 34, 10);
      ctx.fillStyle = '#e7a93c';
      ctx.fill();
      ctx.strokeStyle = '#734507';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    };

    if (isBasOnly) {
      drawMiniCardHand(52, 66, -0.42);
      ctx.font = CARD_FONT(900, 44);
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#071436';
      ctx.strokeText('خد', 12, -26);
      ctx.strokeText('بس', -18, 18);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('خد', 12, -26);
      ctx.fillText('بس', -18, 18);
    } else {
      drawMiniCardHand(-62, -62, 2.65);
      drawMiniCardHand(62, 62, -0.5);
      ctx.strokeStyle = '#ffd863';
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 82, -0.6, 0.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 82, Math.PI - 0.6, Math.PI + 0.6);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = CARD_FONT(900, 40);
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#071436';
      ctx.strokeText('خد', 48, -32);
      ctx.strokeText('و', 0, -2);
      ctx.strokeText('هات', -46, 28);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('خد', 48, -32);
      ctx.fillStyle = '#ffd863';
      ctx.fillText('و', 0, -2);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('هات', -46, 28);
    }
    ctx.restore();
  }

  function paintShoofWBaddelIllustration(ctx, cx, cy, s) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    ctx.save();
    ctx.rotate(Math.PI / 4);
    roundRectPath(ctx, -108, -108, 216, 216, 20);
    ctx.fillStyle = 'rgba(9, 25, 66, 0.72)';
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#e5ebf4';
    ctx.stroke();
    ctx.restore();

    // Row of 4 mini cards
    [-57, -19, 19, 57].forEach((x, idx) => {
      ctx.save();
      ctx.translate(x, idx === 2 ? 12 : -4);
      roundRectPath(ctx, -15, -22, 30, 44, 5);
      ctx.fillStyle = idx === 2 ? '#112a6b' : '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = idx === 2 ? '#ffd863' : '#cfd8e3';
      ctx.stroke();
      ctx.restore();
    });

    // Hand pulling card 3
    ctx.save();
    ctx.translate(22, 46);
    ctx.rotate(-0.35);
    roundRectPath(ctx, -13, -8, 26, 40, 10);
    ctx.fillStyle = '#e7a93c';
    ctx.fill();
    ctx.strokeStyle = '#734507';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();

    ctx.font = CARD_FONT(900, 34);
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#071436';
    ctx.strokeText('شوف', 42, -56);
    ctx.strokeText('وبدل', -44, 72);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('شوف', 42, -56);
    ctx.fillText('وبدل', -44, 72);
    ctx.restore();
  }

  function paintRamadanCardIllustration(ctx, cx, cy, s, key) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    const goldGrad = ctx.createLinearGradient(-70, -70, 70, 70);
    goldGrad.addColorStop(0, '#ffe48f');
    goldGrad.addColorStop(0.5, '#e5a928');
    goldGrad.addColorStop(1, '#9c660c');

    // Top Arabic Title (slightly tilted like PDF luxury artwork)
    ctx.font = CARD_FONT(900, 38);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff5d6';

    let titleText = '';
    let bannerText = '';

    if (key === 'ramadan_cannon') {
      titleText = 'المدفع';
      bannerText = 'اختار لاعب يكشف كل ورقه';
      ctx.fillText(titleText, 0, -96);

      ctx.save();
      ctx.rotate(-0.18);
      roundRectPath(ctx, -72, -58, 144, 114, 24);
      ctx.fillStyle = 'rgba(235, 180, 70, 0.3)';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#eab930';
      ctx.stroke();
      ctx.restore();

      // Cannon barrel
      ctx.save();
      ctx.rotate(-0.55);
      roundRectPath(ctx, -38, -22, 92, 34, 12);
      ctx.fillStyle = '#b73222';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffd863';
      ctx.stroke();
      ctx.restore();

      // Sparks from muzzle
      drawStar4(ctx, 56, -46, 13, 3.5, '#ffd863');
      drawStar4(ctx, 72, -26, 8, 2.5, '#fff');

      // Wheel
      ctx.beginPath();
      ctx.arc(-18, 18, 25, 0, Math.PI * 2);
      ctx.fillStyle = goldGrad;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#4e0a1a';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-18, 18, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#4e0a1a';
      ctx.fill();
    } else if (key === 'ramadan_khoshaf') {
      titleText = 'الخشاف';
      bannerText = 'اسحب ٤ واختار ١';
      ctx.fillText(titleText, 0, -96);

      // Dried fruits peeking out
      const fruits = [
        [-42, -16, '#8b261d'], [-20, -26, '#c66824'], [4, -30, '#6a2f17'],
        [28, -24, '#b84222'], [46, -14, '#7c341e'], [0, -14, '#d98926']
      ];
      fruits.forEach(([fx, fy, col]) => {
        ctx.beginPath();
        ctx.ellipse(fx, fy, 18, 13, 0.2, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.strokeStyle = '#ffd863';
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      // Golden bowl
      ctx.beginPath();
      ctx.moveTo(-68, -6);
      ctx.quadraticCurveTo(0, 74, 68, -6);
      ctx.closePath();
      ctx.fillStyle = goldGrad;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#562903';
      ctx.stroke();
      // Bowl base
      roundRectPath(ctx, -32, 34, 64, 14, 5);
      ctx.fillStyle = '#9c660c';
      ctx.fill();
    } else {
      titleText = 'المسحراتي';
      bannerText = 'سكرو إجباري';
      ctx.fillText(titleText, 0, -96);

      // Drum
      ctx.beginPath();
      ctx.arc(-10, -4, 52, 0, Math.PI * 2);
      ctx.fillStyle = '#c84220';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#ffd863';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(-10, -4, 34, 0, Math.PI * 2);
      ctx.fillStyle = '#ef983e';
      ctx.fill();

      // Drumstick
      ctx.save();
      ctx.strokeStyle = '#ffe48f';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(22, 34);
      ctx.lineTo(66, -32);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(66, -32, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#fff5d6';
      ctx.fill();
      ctx.restore();

      // Sound rays
      ctx.strokeStyle = '#ffd863';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      [[-76, -36, -92, -46], [-80, -4, -98, -4], [-76, 28, -92, 38]].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });
    }

    // Bottom Golden Pill Banner
    roundRectPath(ctx, -124, 72, 248, 40, 11);
    ctx.fillStyle = 'rgba(42, 4, 13, 0.90)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#eab930';
    ctx.stroke();
    ctx.font = CARD_FONT(800, 18);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(bannerText, 0, 94);

    ctx.restore();
  }

  function renderCardFaceCanvas(card, width = 768, height = 1152) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const DESIGN_W = 512;
    const DESIGN_H = 768;
    ctx.save();
    ctx.scale(width / DESIGN_W, height / DESIGN_H);
    const c = getThemeColors(card.theme);

    // 1. Base rich radial gradient + border
    roundRectPath(ctx, 0, 0, DESIGN_W, DESIGN_H, 34);
    ctx.fillStyle = c.outer;
    ctx.fill();

    const pad = 22;
    const innerGrad = ctx.createRadialGradient(DESIGN_W * 0.5, DESIGN_H * 0.42, 30, DESIGN_W * 0.5, DESIGN_H * 0.5, DESIGN_H * 0.65);
    innerGrad.addColorStop(0, c.top);
    innerGrad.addColorStop(0.6, c.mid);
    innerGrad.addColorStop(1, c.bottom);

    roundRectPath(ctx, pad, pad, DESIGN_W - pad * 2, DESIGN_H - pad * 2, 26);
    ctx.fillStyle = innerGrad;
    ctx.fill();

    paintLinenGrain(ctx, DESIGN_W, DESIGN_H, 0.024);

    // 2. Metallic Beveled Inner Frame
    const frameGrad = ctx.createLinearGradient(0, pad, DESIGN_W, DESIGN_H - pad);
    frameGrad.addColorStop(0, c.frameHi);
    frameGrad.addColorStop(0.5, c.frame);
    frameGrad.addColorStop(1, c.frameLo);

    roundRectPath(ctx, pad + 10, pad + 10, DESIGN_W - (pad + 10) * 2, DESIGN_H - (pad + 10) * 2, 20);
    ctx.lineWidth = 7.5;
    ctx.strokeStyle = frameGrad;
    ctx.stroke();

    roundRectPath(ctx, pad + 20, pad + 20, DESIGN_W - (pad + 20) * 2, DESIGN_H - (pad + 20) * 2, 14);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.38)';
    ctx.stroke();

    // 3. Starlight Speckles (matching PDF background dots/stars)
    const rng = mulberry32(hashStr(card.key || 'card'));
    for (let i = 0; i < 36; i++) {
      const sx = 52 + rng() * (DESIGN_W - 104);
      const sy = 64 + rng() * (DESIGN_H - 128);
      const sr = 1.4 + rng() * 2.6;
      const col = rng() > 0.45 ? 'rgba(255,255,255,0.8)' : 'rgba(255,216,99,0.78)';
      if (rng() > 0.76) drawStar4(ctx, sx, sy, sr * 2.2, sr * 0.6, col);
      else {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Top & Bottom Scalloped Corner Badges - FIXED: no white overflow
    const drawBadge = (cy, upsideDown) => {
      ctx.save();
      ctx.translate(DESIGN_W / 2, cy);
      if (upsideDown) ctx.rotate(Math.PI);

      // Badge Circle ONLY - clean, no overflow shield
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      // Deep metallic gradient for badge
      const badgeGrad = ctx.createRadialGradient(-6, -6, 2, 0, 0, 28);
      badgeGrad.addColorStop(0, c.frameHi);
      badgeGrad.addColorStop(0.5, c.frame);
      badgeGrad.addColorStop(1, c.frameLo);
      ctx.fillStyle = badgeGrad;
      ctx.fill();
      
      // Inner dark ring
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fillStyle = c.bottom;
      ctx.fill();
      
      // Gold rim
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = c.accent;
      ctx.stroke();

      // Badge text with gold stroke
      ctx.font = CARD_FONT(900, card.badge.length >= 2 ? 28 : 34);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#000000';
      ctx.strokeText(card.badge, 0, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(card.badge, 0, 1);
      ctx.restore();
    };
    // Position badges INSIDE the inner frame (pad + 20 + 28 = 70 from edge)
    drawBadge(pad + 20 + 28, false);
    drawBadge(DESIGN_H - (pad + 20 + 28), true);

    // 5. Center Artwork
    const cx = DESIGN_W / 2;
    const cy = DESIGN_H / 2;

    if (card.ramadan) {
      paintRamadanCardIllustration(ctx, cx, cy, 1.35, card.key);
      ctx.restore();
      return canvas;
    }

    switch (card.key) {
      case 'kaab_dayer': {
        ctx.save();
        ctx.translate(cx, cy);
        // Circular ring of 8 white fanned mini cards (exact PDF match)
        ctx.beginPath();
        ctx.arc(0, 0, 118, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = frameGrad;
        ctx.stroke();
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2;
          ctx.save();
          ctx.rotate(ang);
          ctx.translate(0, -76);
          roundRectPath(ctx, -20, -28, 40, 56, 6);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#091840';
          ctx.stroke();
          ctx.restore();
        }
        ctx.rotate(-0.22);
        ctx.font = CARD_FONT(900, 52);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 11;
        ctx.strokeStyle = '#08163a';
        ctx.strokeText('كعب داير', 0, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('كعب داير', 0, 2);
        ctx.restore();
        break;
      }
      case 'el_haramy':
        paintThiefIllustration(ctx, cx, cy, 1.32);
        break;
      case 'ala_kefak':
        paintGoldenHandsIllustration(ctx, cx, cy, 1.32);
        break;
      case 'khod_w_hat':
        paintKhodWHatIllustration(ctx, cx, cy, 1.36, false);
        break;
      case 'khod_bas':
        paintKhodWHatIllustration(ctx, cx, cy, 1.36, true);
        break;
      case 'shoof_w_baddel':
        paintShoofWBaddelIllustration(ctx, cx, cy, 1.32);
        break;
      case 'basra_card': {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI / 4);
        roundRectPath(ctx, -125, -125, 250, 250, 24);
        ctx.fillStyle = 'rgba(9,25,66,0.65)';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = frameGrad;
        ctx.stroke();
        ctx.rotate(-Math.PI / 4 - 0.25);
        roundRectPath(ctx, -62, -92, 124, 184, 14);
        ctx.fillStyle = '#eef3f9';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#091840';
        ctx.stroke();
        ctx.rotate(0.25);
        ctx.font = CARD_FONT(900, 56);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#091840';
        ctx.strokeText('بصرة', 0, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('بصرة', 0, 2);
        ctx.restore();
        break;
      }
      case 'screwdriver': {
        paintOrnamentalSeal(ctx, cx, cy, 120, frameGrad, 'rgba(0,0,0,0.16)');
        // Two dark green corner screwdriver silhouettes (per PDF)
        const drawMiniDriver = (x, y, ang) => {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(ang);
          ctx.fillStyle = '#053118';
          roundRectPath(ctx, -7, 10, 14, 34, 6);
          ctx.fill();
          ctx.fillRect(-2.5, -28, 5, 40);
          ctx.restore();
        };
        drawMiniDriver(cx - 105, cy - 135, 0.72);
        drawMiniDriver(cx + 105, cy + 135, -2.42);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = '#e7f0f5';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-78, 72);
        ctx.lineTo(78, -72);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-56, -54);
        ctx.lineTo(56, 54);
        ctx.stroke();

        ctx.rotate(-0.18);
        ctx.font = CARD_FONT(900, 48);
        ctx.textAlign = 'center';
        ctx.lineWidth = 9;
        ctx.strokeStyle = '#043317';
        ctx.strokeText('سكرو', 0, -18);
        ctx.strokeText('درايفر', 0, 34);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('سكرو', 0, -18);
        ctx.fillText('درايفر', 0, 34);
        ctx.restore();
        break;
      }
      case 'minus_1': {
        const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 120);
        g.addColorStop(0, '#0a5e2c');
        g.addColorStop(1, '#042c14');
        paintOrnamentalSeal(ctx, cx, cy, 118, '#ffd863', g);
        drawStar5(ctx, cx - 108, cy - 122, 24, 10, '#f7a520');
        drawStar5(ctx, cx - 72, cy - 144, 12, 5, '#f7a520');
        drawStar5(ctx, cx + 108, cy + 116, 24, 10, '#f7a520');
        drawStar5(ctx, cx + 74, cy + 142, 12, 5, '#f7a520');

        ctx.save();
        ctx.translate(cx, cy + 6);
        ctx.rotate(-0.18);
        ctx.font = CARD_FONT(900, 134);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 11;
        ctx.strokeStyle = '#042c14';
        ctx.strokeText('-1', 0, 0);
        const numG = ctx.createLinearGradient(0, -52, 0, 52);
        numG.addColorStop(0, '#ffe473');
        numG.addColorStop(1, '#e87917');
        ctx.fillStyle = numG;
        ctx.fillText('-1', 0, 0);
        ctx.restore();
        break;
      }
      case 'plus_20': {
        paintOrnamentalSeal(ctx, cx, cy, 118, frameGrad, 'rgba(0,0,0,0.20)');
        [[-108, -128], [108, 128]].forEach(([dx, dy]) => {
          ctx.save();
          ctx.translate(cx + dx, cy + dy);
          ctx.rotate(-0.6);
          roundRectPath(ctx, -22, -12, 44, 24, 12);
          ctx.fillStyle = '#084c4b';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
          ctx.restore();
        });
        ctx.save();
        ctx.translate(cx, cy + 4);
        ctx.rotate(-0.18);
        ctx.font = CARD_FONT(900, 102);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 12;
        ctx.strokeStyle = '#084c4b';
        ctx.strokeText('+20', 0, 0);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('+20', 0, 0);
        ctx.restore();
        break;
      }
      case 'red_skrew': {
        paintOrnamentalSeal(ctx, cx, cy, 118, frameGrad, 'rgba(0,0,0,0.16)');
        // Two small white corner screws (per PDF page 13)
        [[-116, -155, -0.45], [116, 155, 2.68]].forEach(([dx, dy, ang]) => {
          ctx.save();
          ctx.translate(cx + dx, cy + dy);
          ctx.rotate(ang);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-10, -20, 20, 6);
          ctx.fillRect(-4, -14, 8, 30);
          ctx.restore();
        });
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = 'rgba(255,255,255,0.94)';
        ctx.beginPath();
        ctx.moveTo(-26, -72);
        ctx.lineTo(26, -72);
        ctx.lineTo(14, -52);
        ctx.lineTo(-14, -52);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-14, -52);
        ctx.lineTo(14, -52);
        ctx.lineTo(5, 76);
        ctx.lineTo(-5, 76);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#b61018';
        ctx.lineWidth = 4;
        for (let y = -36; y <= 46; y += 18) {
          ctx.beginPath();
          ctx.moveTo(-13, y);
          ctx.lineTo(13, y - 7);
          ctx.stroke();
        }
        ctx.rotate(-0.20);
        ctx.font = CARD_FONT(900, 66);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 11;
        ctx.strokeStyle = '#6e070e';
        ctx.strokeText('سكرو', 0, -22);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('سكرو', 0, -22);
        ctx.restore();
        break;
      }
      default: {
        paintOrnamentalSeal(ctx, cx, cy, 124, frameGrad, 'rgba(0,0,0,0.16)');
        if (card.subtitle) {
          drawCurvedText(ctx, card.subtitle, cx, cy, 166, -Math.PI / 2, false, '#ffffff', CARD_FONT(800, 26));
          drawCurvedText(ctx, card.subtitle, cx, cy, 166, Math.PI / 2, true, '#ffffff', CARD_FONT(800, 26));
        }
        ctx.save();
        ctx.font = CARD_FONT(900, card.title.length >= 2 ? 142 : 178);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 10;
        ctx.strokeStyle = 'rgba(0,0,0,0.42)';
        ctx.strokeText(card.title, cx, cy + 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(card.title, cx, cy + 6);
        ctx.restore();
        break;
      }
    }

    ctx.restore();
    return canvas;
  }

  function renderCardBackCanvas(width = 768, height = 1152) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const DESIGN_W = 512;
    const DESIGN_H = 768;
    ctx.save();
    ctx.scale(width / DESIGN_W, height / DESIGN_H);

    // Deep Burgundy Velvet Card Stock
    roundRectPath(ctx, 0, 0, DESIGN_W, DESIGN_H, 34);
    ctx.fillStyle = '#360611';
    ctx.fill();

    const pad = 22;
    const bgGrad = ctx.createRadialGradient(DESIGN_W * 0.5, DESIGN_H * 0.45, 20, DESIGN_W * 0.5, DESIGN_H * 0.5, DESIGN_H * 0.65);
    bgGrad.addColorStop(0, '#620c20');
    bgGrad.addColorStop(0.65, '#470917');
    bgGrad.addColorStop(1, '#2c040d');

    roundRectPath(ctx, pad, pad, DESIGN_W - pad * 2, DESIGN_H - pad * 2, 26);
    ctx.fillStyle = bgGrad;
    ctx.fill();

    paintLinenGrain(ctx, DESIGN_W, DESIGN_H, 0.022);

    // Rich Metallic Gold Beveled Frame
    const goldGrad = ctx.createLinearGradient(0, 0, DESIGN_W, DESIGN_H);
    goldGrad.addColorStop(0, '#ffe896');
    goldGrad.addColorStop(0.35, '#eab930');
    goldGrad.addColorStop(0.7, '#d19216');
    goldGrad.addColorStop(1, '#ffe27a');

    roundRectPath(ctx, pad + 12, pad + 12, DESIGN_W - (pad + 12) * 2, DESIGN_H - (pad + 12) * 2, 20);
    ctx.lineWidth = 10;
    ctx.strokeStyle = goldGrad;
    ctx.stroke();

    roundRectPath(ctx, pad + 26, pad + 26, DESIGN_W - (pad + 26) * 2, DESIGN_H - (pad + 26) * 2, 12);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255, 224, 120, 0.48)';
    ctx.stroke();

    // Top & Bottom Scalloped Gold Shields
    const drawShield = (y, flip) => {
      ctx.save();
      ctx.translate(DESIGN_W / 2, y);
      if (flip) ctx.scale(1, -1);
      ctx.beginPath();
      ctx.moveTo(-66, 0);
      ctx.lineTo(66, 0);
      ctx.lineTo(32, 34);
      ctx.quadraticCurveTo(0, 48, -32, 34);
      ctx.closePath();
      ctx.fillStyle = goldGrad;
      ctx.fill();
      ctx.restore();
    };
    drawShield(pad + 14, false);
    drawShield(DESIGN_H - pad - 14, true);

    // Crimson Crescent Moon
    ctx.save();
    ctx.translate(DESIGN_W / 2, DESIGN_H / 2 - 8);
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;

    const moonGrad = ctx.createLinearGradient(-110, -110, 110, 110);
    moonGrad.addColorStop(0, '#e32234');
    moonGrad.addColorStop(1, '#9b0d19');

    ctx.beginPath();
    ctx.arc(0, 0, 118, 0.45 * Math.PI, 1.85 * Math.PI, false);
    ctx.arc(44, -18, 96, 1.72 * Math.PI, 0.56 * Math.PI, true);
    ctx.closePath();
    ctx.fillStyle = moonGrad;
    ctx.fill();
    ctx.restore();

    // Crimson Sparkles around crescent (matching PDF card back)
    drawStar4(ctx, DESIGN_W / 2 + 52, DESIGN_H / 2 - 74, 16, 4.5, '#e32234');
    drawStar4(ctx, DESIGN_W / 2 + 94, DESIGN_H / 2 - 42, 12, 3.5, '#e32234');
    drawStar4(ctx, DESIGN_W / 2 - 44, DESIGN_H / 2 + 66, 11, 3, '#e32234');

    // Stylized Golden-Orange Diagonal "سكرو" Logo
    ctx.save();
    ctx.translate(DESIGN_W / 2, DESIGN_H / 2 + 6);
    ctx.rotate(-0.27);
    ctx.shadowColor = 'rgba(0,0,0,0.72)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.font = CARD_FONT(900, 116);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#6f0f15';
    ctx.strokeText('سكرو', 0, 0);

    const textGrad = ctx.createLinearGradient(-120, -40, 120, 40);
    textGrad.addColorStop(0, '#ffe88c');
    textGrad.addColorStop(0.5, '#f5b827');
    textGrad.addColorStop(1, '#e07a14');
    ctx.fillStyle = textGrad;
    ctx.fillText('سكرو', 0, 0);
    ctx.restore();

    ctx.restore();
    return canvas;
  }

  // --- SVG fallback helpers (for Rules modal & Node test compatibility) ---
  function renderCardFaceSvg(card) {
    const c = getThemeColors(card.theme);
    const badgeText = card.badge;
    const sub = card.subtitle ? `<text y="-25" text-anchor="middle" fill="#e5e9ef" font-size="7.5" font-weight="700" font-family="Tahoma, sans-serif">${card.subtitle}</text>` : '';
    const mainTxt = card.title;
    const fontSize = mainTxt.length > 5 ? 11.5 : (mainTxt.length >= 2 ? 22 : 29);
    return `<svg viewBox="0 0 100 148" xmlns="http://www.w3.org/2000/svg" class="card-svg">
      <rect x="2" y="2" width="96" height="144" rx="10" fill="${c.outer}" stroke="${c.frame}" stroke-width="2.5"/>
      <rect x="8" y="8" width="84" height="132" rx="7" fill="${c.mid}" stroke="${c.frame}" stroke-width="1.3"/>
      <circle cx="50" cy="14" r="7.5" fill="${c.frame}"/>
      <text x="50" y="17.2" text-anchor="middle" fill="${c.bottom}" font-size="9" font-weight="900" font-family="Tahoma, sans-serif">${badgeText}</text>
      <circle cx="50" cy="134" r="7.5" fill="${c.frame}"/>
      <text x="50" y="137.2" text-anchor="middle" fill="${c.bottom}" font-size="9" font-weight="900" font-family="Tahoma, sans-serif" transform="rotate(180 50 134)">${badgeText}</text>
      <g transform="translate(50 74)">
        ${sub}
        <circle r="22" fill="rgba(0,0,0,0.16)" stroke="${c.frame}" stroke-width="1.5"/>
        <text y="6" text-anchor="middle" fill="#ffffff" font-size="${fontSize}" font-weight="900" font-family="Tahoma, sans-serif">${mainTxt}</text>
      </g>
    </svg>`;
  }

  function renderCardBackSvg() {
    return `<svg viewBox="0 0 100 148" xmlns="http://www.w3.org/2000/svg" class="card-svg">
      <rect x="2" y="2" width="96" height="144" rx="10" fill="#470917" stroke="#eab930" stroke-width="2.5"/>
      <rect x="8" y="8" width="84" height="132" rx="7" fill="#520b1b" stroke="#eab930" stroke-width="1.5"/>
      <path d="M56,48 A22,22 0 1,0 64,92 A17,17 0 1,1 56,48 Z" fill="#c91c2b"/>
      <g transform="rotate(-16 50 74)">
        <text x="50" y="81" text-anchor="middle" fill="#f7c948" stroke="#851313" stroke-width="1.2" font-size="22" font-weight="900" font-family="Tahoma, sans-serif">سكرو</text>
      </g>
    </svg>`;
  }

  const api = {
    CARD_CATALOG,
    buildDeck,
    renderCardFaceSvg,
    renderCardBackSvg,
    renderCardFaceCanvas,
    renderCardBackCanvas
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    globalScope.SkrewCards = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
