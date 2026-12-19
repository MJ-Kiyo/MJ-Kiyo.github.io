/* 월가 & 코인 데일리 / WallSt & Coin Daily — 제휴(어필리에이트) 슬롯 렌더러
   - assets/affiliates.json 의 slots/programs 를 읽어 페이지의 .aff-slot[data-aff-slot] 에 카드를 그린다.
   - 프로그램의 url 이 비어 있으면 아무것도 렌더하지 않고 슬롯을 숨긴다(화면 공간을 차지하지 않음).
   - 링크: target="_blank", rel="sponsored noopener", 클릭 시 GA4 affiliate_click 이벤트 전송.
   - 링크를 받으면 affiliates.json 의 programs.<key>.url 만 채우면 된다. 이 파일은 손댈 필요 없다. */
(function () {
  'use strict';

  var currentScript = document.currentScript;
  var assetBase = (function () {
    try {
      if (currentScript && currentScript.src) {
        return new URL('.', currentScript.src).href;
      }
    } catch (e) { /* ignore */ }
    return location.origin + '/assets/';
  })();

  function hideSlot(slot) {
    while (slot.firstChild) slot.removeChild(slot.firstChild);
    slot.hidden = true;
    slot.setAttribute('data-aff-state', 'empty');
  }

  function pickLang(value, lang) {
    if (!value) return '';
    if (typeof value === 'string') return value;
    return value[lang] || value.ko || value.en || '';
  }

  function pickCopy(copyObj, lang) {
    if (!copyObj) return null;
    if (copyObj.title || copyObj.body) return copyObj;
    return copyObj[lang] || copyObj.ko || copyObj.en || null;
  }

  function programUrl(cfg, key) {
    var p = cfg.programs && cfg.programs[key];
    if (!p || p.enabled === false) return '';
    return typeof p.url === 'string' ? p.url.trim() : '';
  }

  function hasProgram(cfg, key) {
    return !!(key && programUrl(cfg, key));
  }

  function resolveCard(cfg, slotCfg) {
    if (hasProgram(cfg, slotCfg.program)) {
      return { key: slotCfg.program, fallback: false };
    }
    if (slotCfg.fallback && hasProgram(cfg, slotCfg.fallback)) {
      return { key: slotCfg.fallback, fallback: true };
    }
    return null;
  }

  function track(slotId, programKey, placement) {
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'affiliate_click', {
        slot: slotId,
        program: programKey,
        page: location.pathname,
        placement: placement
      });
    }
  }

  function makeEl(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function makeLink(url, programKey, ctaText, slotId, placement, extraClass) {
    var a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'sponsored noopener';
    a.textContent = ctaText;
    a.setAttribute('data-aff-program', programKey);
    if (extraClass) a.className = extraClass;
    a.addEventListener('click', function () {
      track(slotId, programKey, placement);
    });
    return a;
  }

  function badgeText(cfg, lang) {
    var badges = cfg.badges || {};
    return badges[lang] || badges.ko || (lang === 'en' ? 'Ad · Affiliate' : '광고 · 제휴');
  }

  function disclosureText(cfg, lang, programKeys) {
    var d = cfg.disclosures || {};
    var parts = [];
    var base = d[lang] || d.ko || '';
    if (base) parts.push(base);
    var seen = {};
    programKeys.forEach(function (key) {
      if (!key || seen[key]) return;
      seen[key] = true;
      var p = cfg.programs && cfg.programs[key];
      var dk = p && p.disclosureKey;
      if (dk && d[dk] && parts.indexOf(d[dk]) === -1) parts.push(d[dk]);
    });
    return parts.join(' ');
  }

  function placeSlot(slot, slotCfg) {
    var pos = slotCfg.position;
    if (!pos || pos === 'default' || pos === 'in-place') return;
    var article = document.querySelector('article') || document;
    if (pos === 'after-summary') {
      var summary = article.querySelector('.summary');
      if (summary && summary.parentNode) summary.insertAdjacentElement('afterend', slot);
    } else if (pos === 'before-disclaimer') {
      var disc = article.querySelector('.disclaimer');
      if (disc && disc.parentNode) disc.parentNode.insertBefore(slot, disc);
    }
  }

  function renderCard(cfg, slot, slotId, slotCfg, card, secondaryKey, lang) {
    var program = cfg.programs[card.key];
    var langForCopy = lang;
    var copy = pickCopy(slotCfg.copy, langForCopy);
    if (card.fallback && slotCfg.fallbackCopy) {
      var fbCopy = pickCopy(slotCfg.fallbackCopy, langForCopy);
      if (fbCopy) copy = fbCopy;
    }
    copy = copy || {};

    var cardEl = makeEl('div', 'aff-card');
    cardEl.setAttribute('role', 'note');
    cardEl.setAttribute('aria-label', badgeText(cfg, lang));

    cardEl.appendChild(makeEl('p', 'aff-badge', badgeText(cfg, lang)));

    var titleText = pickLang(copy.title, lang) || program.name;
    cardEl.appendChild(makeEl('p', 'aff-title', titleText));

    var bodyText = pickLang(copy.body, lang);
    if (bodyText) cardEl.appendChild(makeEl('p', 'aff-body', bodyText));

    var ctaWrap = makeEl('p', 'aff-cta');
    var ctaText = pickLang(program.cta, lang) || (lang === 'en' ? 'Learn more →' : '자세히 보기 →');
    ctaWrap.appendChild(makeLink(program.url.trim(), card.key, ctaText, slotId, 'primary'));
    cardEl.appendChild(ctaWrap);

    var noteText = pickLang(program.note, lang);
    if (noteText) cardEl.appendChild(makeEl('p', 'aff-note', noteText));

    var programKeys = [card.key];

    if (secondaryKey && secondaryKey !== card.key && hasProgram(cfg, secondaryKey)) {
      var secProgram = cfg.programs[secondaryKey];
      programKeys.push(secondaryKey);
      var secWrap = makeEl('p', 'aff-secondary');
      var secCopy = pickLang(slotCfg.secondaryCopy, lang);
      var secLabel = secCopy || pickLang(secProgram.cta, lang) || secProgram.name;
      secWrap.appendChild(makeLink(secProgram.url.trim(), secondaryKey, secLabel, slotId, 'secondary'));
      cardEl.appendChild(secWrap);
    }

    var disc = disclosureText(cfg, lang, programKeys);
    if (disc) cardEl.appendChild(makeEl('p', 'aff-disclosure', disc));

    slot.appendChild(cardEl);
    slot.hidden = false;
    slot.setAttribute('data-aff-state', 'card');
  }

  function renderInline(cfg, slot, slotId, slotCfg, secondaryKey, lang) {
    var program = cfg.programs[secondaryKey];
    var inlineEl = makeEl('div', 'aff-inline');
    inlineEl.setAttribute('role', 'note');
    inlineEl.setAttribute('aria-label', badgeText(cfg, lang));

    inlineEl.appendChild(makeEl('span', 'aff-badge', badgeText(cfg, lang)));
    inlineEl.appendChild(document.createTextNode(' '));

    var label = pickLang(slotCfg.secondaryCopy, lang) || pickLang(program.cta, lang) || program.name;
    inlineEl.appendChild(makeLink(program.url.trim(), secondaryKey, label, slotId, 'secondary', 'aff-inline-link'));

    var disc = disclosureText(cfg, lang, [secondaryKey]);
    if (disc) {
      inlineEl.appendChild(document.createTextNode(' '));
      inlineEl.appendChild(makeEl('span', 'aff-disclosure', disc));
    }

    slot.appendChild(inlineEl);
    slot.hidden = false;
    slot.setAttribute('data-aff-state', 'inline');
  }

  function processSlot(cfg, slot) {
    var slotId = slot.getAttribute('data-aff-slot') || '';
    var slotCfg = cfg.slots && cfg.slots[slotId];
    if (!slotCfg) { hideSlot(slot); return; }

    var lang = (slot.getAttribute('data-aff-lang') || slotCfg.lang || document.documentElement.lang || 'ko').toLowerCase().slice(0, 2);
    if (lang !== 'ko' && lang !== 'en') lang = slotCfg.lang || 'ko';

    var card = resolveCard(cfg, slotCfg);
    var secondaryKey = slotCfg.secondary && slotCfg.secondary !== (card && card.key) ? slotCfg.secondary : '';
    var hasSecondary = hasProgram(cfg, secondaryKey);

    if (!card && !hasSecondary) { hideSlot(slot); return; }

    while (slot.firstChild) slot.removeChild(slot.firstChild);
    placeSlot(slot, slotCfg);

    if (card) {
      renderCard(cfg, slot, slotId, slotCfg, card, hasSecondary ? secondaryKey : '', lang);
    } else {
      renderInline(cfg, slot, slotId, slotCfg, secondaryKey, lang);
    }
  }

  function init(cfg) {
    var slots = document.querySelectorAll('.aff-slot[data-aff-slot]');
    for (var i = 0; i < slots.length; i++) {
      if (!cfg || cfg.enabled === false || !cfg.slots) hideSlot(slots[i]);
      else processSlot(cfg, slots[i]);
    }
  }

  function failSafe() {
    var slots = document.querySelectorAll('.aff-slot[data-aff-slot]');
    for (var i = 0; i < slots.length; i++) hideSlot(slots[i]);
  }

  function boot() {
    var jsonUrl;
    try {
      jsonUrl = new URL('affiliates.json', assetBase).href;
    } catch (e) {
      failSafe();
      return;
    }
    if (typeof window.fetch !== 'function') { failSafe(); return; }
    fetch(jsonUrl, { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('affiliates.json ' + res.status);
        return res.json();
      })
      .then(function (cfg) { init(cfg); })
      .catch(function () { failSafe(); });
  }

  // 본문 인라인 웹툴 카드(.tool-box) 클릭을 GA4 tool_click 이벤트로 기록한다.
  // 카드의 링크 자체는 정적 HTML(내부 링크)이므로 자바스크립트가 없어도 이동한다.
  function trackToolClicks() {
    document.addEventListener('click', function (ev) {
      var target = ev.target;
      var link = target && target.closest ? target.closest('.tool-box a[data-tool-link]') : null;
      if (!link || typeof window.gtag !== 'function') return;
      window.gtag('event', 'tool_click', {
        tool: link.getAttribute('data-tool-link'),
        page: location.pathname,
        placement: 'post-inline'
      });
    });
  }

  // 디버그·검증용(콘솔에서 Affiliates.render(cfg) 로 특정 설정을 즉시 시험할 수 있다).
  window.Affiliates = {
    render: init,
    hideAll: failSafe,
    version: '2026-12-19-2'
  };

  function start() {
    boot();
    trackToolClicks();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
