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
    el_haramy: { key: 'el_haramy', title: 'الحرامي', badge: '10', value: 10, count: 1, theme: 'blue', category: 'action', ability: 'THIEF_STEAL', desc: 'في نسخة رمضان: كارت مقفل بقيمة 10 (أو يبطل المسحراتي عند التفعيل). في الوضع المفعّل: شوف ورقة خصم واسرقها.' },
    ala_kefak: { key: 'ala_kefak', title: 'على كيفك', badge: '10', value: 10, count: 1, theme: 'blue', category: 'action', ability: 'WILD_ACTION', desc: 'اختار أي قدرة أكشن تعجبك ونفذها فوراً!' },

    screwdriver: { key: 'screwdriver', title: 'سكرو درايفر', badge: '0', value: 0, count: 2, theme: 'green', category: 'special', ability: null, desc: 'كارت بمفك سكرو — قيمته صفر نقطة! حافظ عليه.' },
    minus_1: { key: 'minus_1', title: '-1', badge: '-1', value: -1, count: 1, theme: 'green', category: 'special', ability: null, desc: 'أقوى كارت نقطي في اللعبة — ينقص مجموعك نقطة كاملة (-1).' },
    plus_20: { key: 'plus_20', title: '+20', badge: '20', value: 20, count: 4, theme: 'red', category: 'penalty', ability: null, desc: 'كارت تقيل بـ 20 نقطة! حاول تتخلص منه بسرعة.' },
    red_skrew: { key: 'red_skrew', title: 'سكرو', badge: '25', value: 25, count: 2, theme: 'red', category: 'penalty', ability: null, desc: 'كارت سكرو الأحمر — أكبر عقوبة بـ 25 نقطة!' },

    ramadan_cannon: { key: 'ramadan_cannon', title: 'المدفع', subtitle: 'اختار لاعب يكشف كل ورقه', badge: '10', value: 10, count: 1, theme: 'ramadan', category: 'action', ability: 'REVEAL_PLAYER', ramadan: true, desc: 'كارت رمضان: اختر أي لاعب ليكشف جميع أوراقه أمام الجميع!' },
    ramadan_khoshaf: { key: 'ramadan_khoshaf', title: 'الخشاف', subtitle: 'اسحب ٤ واختار ١', badge: '10', value: 10, count: 1, theme: 'ramadan', category: 'action', ability: 'DRAW_4_PICK_1', ramadan: true, desc: 'كارت رمضان: اسحب 4 كروت سرية من الميدان واختار 1 تبدّله بورقة من عندك.' },
    ramadan_mesaharaty: { key: 'ramadan_mesaharaty', title: 'المسحراتي', subtitle: 'سكرو إجباري', badge: '10', value: 10, count: 1, theme: 'ramadan', category: 'action', ability: 'FORCED_SKREW', ramadan: true, desc: 'كارت رمضان: سكرو إجباري على الكل فوراً وتنتهي الجولة بدون دور أخير وبدون تدبيل عقوبة على أي لاعب!' }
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

  function renderCardFaceSvg(card) {
    return `<svg viewBox="0 0 100 148" xmlns="http://www.w3.org/2000/svg" class="card-svg"><image href="/assets/cards/${card.key}.png" width="100" height="148"/></svg>`;
  }

  function renderCardBackSvg() {
    return `<svg viewBox="0 0 100 148" xmlns="http://www.w3.org/2000/svg" class="card-svg"><image href="/assets/cards/back.png" width="100" height="148"/><title>سكرو</title></svg>`;
  }

  const api = {
    CARD_CATALOG,
    buildDeck,
    renderCardFaceSvg,
    renderCardBackSvg
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    globalScope.SkrewCards = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
