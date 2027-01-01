/* AI 모델 API 단가 데이터 — 2027-01-02 확인(12-27 표 21개 유지, 추적 모델 단가 변동 없음; 1/1부터 Gemini 3.8 Flash·3.6 Flash 표준 단가 두 배: 입력 $0.75→$1.50·출력 $3.75→$7.50·컨텍스트 캐시 $0.075→$0.15·캐시 저장 시간당 $0.50→$1.00, 배치 50% 할인 유지로 새 배치 단가=옛 표준 단가, 3.8 Flash TTS·3.8 Flash-Lite TTS·Robotics ER 2 프리뷰도 두 배 — Gemini Helium·4 Neon·4 Carbon은 변동 없음; 1/1 DeepSeek V4 Pro $1.32/$3.96·V4.1 Flash $0.30/$1.20(피크, 비수기 절반) 유지; 12/31 Grok 5 베타(SpaceXSI, 표준 $2/$6·캐시 $0.20·베타 50% 할인·256K 초과 2배, 폐쇄형 베타)와 1/1 Apodex Flash 1.0($0.15/$0.60 고정)·River-1-Base(오픈웨이트, OpenRouter $1 입력)는 표 21개에 넣지 않고 브리핑에서 다룸), USD / 1M tokens, Standard(리스트) 단가
   · Google   https://ai.google.dev/gemini-api/docs/pricing  (Gemini Helium / 4 Neon / 4 Carbon / 3.8 Flash·3.6 Flash)
   · Anthropic https://platform.claude.com/docs/en/about-claude/pricing (Fable 5.2 / Opus 5.6 / Sonnet 5.6 / Opus 5.5 / Sonnet 5.5 / Haiku 5.5)
   · OpenAI   https://developers.openai.com/api/docs/pricing (GPT-6.3 Astra / 6.2 Cyber / 6.2 Sol / 6.1 Terra / 6 Luna)
   · DeepSeek https://api-docs.deepseek.com/quick_start/pricing (V4.1 Flash, 피크 단가, 비수기 50%)
   · Mistral / Prime Intellect / NVIDIA / Meta: 각 공식 발표·OpenRouter (확인일 2026-12-25)
   · Moonshot Kimi K3.2 Flash: Kimi API https://platform.moonshot.ai (12/28 자체 API 개통) · OpenRouter https://openrouter.ai/moonshotai/kimi-k3.2-flash (12/25 등록)
   · inclusionAI Ling 3.3 Flash: Ant Ling 가격·HF 모델 카드 https://huggingface.co/inclusionAI/Ling-3.3-flash (12/25)
   값이 바뀌면 이 파일만 고치면 모든 AI 비용 페이지·허브에 함께 반영됩니다. */
(function () {
  'use strict';

  var MODELS = {
    'gemini-helium': {
      vendor: 'Google', name: 'Gemini Helium', short: 'Helium',
      input: 1.50, cached: 0.075, output: 7.50,
      context: '1,048,576', aa: 55, batch: true, longAt: 0,
      note: 'Hydrogen과 같은 가격. 무료 API 티어, 암시적 캐싱만. 출력 토큰 40% 절감(구글 주장). Helium for cyber(Fairwind, 12/23 개방)도 같은 단가.'
    },
    'gemini-4-neon': {
      vendor: 'Google', name: 'Gemini 4 Neon', short: '4 Neon',
      input: 3.00, cached: 0.15, output: 15.00,
      context: '1M', aa: 59, batch: true, longAt: 0,
      note: '1M 컨텍스트, 범용 플래그십 티어.'
    },
    'gemini-4-carbon': {
      vendor: 'Google', name: 'Gemini 4 Carbon', short: '4 Carbon',
      input: 4.00, cached: 0.20, output: 20.00,
      context: '1M', aa: 55, batch: true, longAt: 0,
      note: '상위 추론, 암시적 캐싱만.'
    },
    'claude-fable-5.2': {
      vendor: 'Anthropic', name: 'Claude Fable 5.2', short: 'Fable 5.2',
      input: 8.00, cached: 0.20, output: 40.00,
      context: '1M', aa: 62, batch: true, longAt: 0,
      note: '장기 추론·에이전트 최상위. 5분 캐시 쓰기 $10, 1시간 $16.'
    },
    'claude-opus-5.6': {
      vendor: 'Anthropic', name: 'Claude Opus 5.6', short: 'Opus 5.6',
      input: 4.00, cached: 0.20, output: 20.00,
      context: '1M', aa: 65, batch: true, longAt: 0,
      note: 'AA 지능지수 65 1위. 5분 캐시 쓰기 $5, 1시간 $8. 사고 상시 켜짐.'
    },
    'claude-sonnet-5.6': {
      vendor: 'Anthropic', name: 'Claude Sonnet 5.6', short: 'Sonnet 5.6',
      input: 2.00, cached: 0.10, output: 10.00,
      context: '1M', aa: 59, batch: true, longAt: 0,
      note: '무료 플랜 기본 모델·고빈도 작업. 5분 캐시 쓰기 $2.50, 1시간 $4.'
    },
    'claude-opus-5.5': {
      vendor: 'Anthropic', name: 'Claude Opus 5.5', short: 'Opus 5.5',
      input: 4.00, cached: 0.20, output: 20.00,
      context: '1M', aa: 55, batch: true, longAt: 0,
      note: '에이전트 코딩·지식 작업. 5분 캐시 쓰기 $5, 1시간 $8.'
    },
    'claude-sonnet-5.5': {
      vendor: 'Anthropic', name: 'Claude Sonnet 5.5', short: 'Sonnet 5.5',
      input: 2.00, cached: 0.10, output: 10.00,
      context: '1M', aa: null, batch: true, longAt: 0,
      note: '속도·품질 균형. 5분 캐시 쓰기 $2.50, 1시간 $4.'
    },
    'claude-haiku-5.5': {
      vendor: 'Anthropic', name: 'Claude Haiku 5.5', short: 'Haiku 5.5',
      input: 0.10, cached: 0.01, output: 0.50,
      context: '200K(추정)', aa: null, batch: true, longAt: 100000,
      longRate: { input: 0.50, cached: 0.05, output: 2.50 },
      note: '입력 100K 초과 시 $0.50/$2.50.'
    },
    'gpt-6.3-astra': {
      vendor: 'OpenAI', name: 'GPT-6.3 Astra', short: '6.3 Astra',
      input: 8.00, cached: 0.40, output: 40.00,
      context: '1.05M(최대 입력 922K)', aa: 61, batch: true, longAt: 272000, longMul: 2,
      note: '플래그십. 입력 272K 초과 시 요청 전체 $16/$60(2배).'
    },
    'gpt-6.2-cyber': {
      vendor: 'OpenAI', name: 'GPT-6.2 Cyber', short: '6.2 Cyber',
      input: 40.00, cached: 2.00, output: 200.00,
      context: '272K 기준 · 승인제', aa: null, batch: true, longAt: 272000,
      longRate: { input: 80.00, cached: 4.00, output: 300.00 },
      note: 'Daybreak Red 승인제 보안 모델. 272K 초과 시 요청 전체 $80/$300, 아마존 베드록 제공.'
    },
    'gpt-6.2-sol': {
      vendor: 'OpenAI', name: 'GPT-6.2 Sol', short: '6.2 Sol',
      input: 2.00, cached: 0.10, output: 10.00,
      context: '1M', aa: 54, batch: true, longAt: 272000, longMul: 2,
      note: '입력 272K 초과 시 2배.'
    },
    'gpt-6.1-terra': {
      vendor: 'OpenAI', name: 'GPT-6.1 Terra', short: '6.1 Terra',
      input: 1.00, cached: 0.05, output: 5.00,
      context: '1M', aa: 47, batch: true, longAt: 272000, longMul: 2,
      note: '입력 272K 초과 시 2배.'
    },
    'gpt-6-luna': {
      vendor: 'OpenAI', name: 'GPT-6 Luna', short: '6 Luna',
      input: 0.10, cached: 0.01, output: 0.50,
      context: '1M(추정)', aa: null, batch: true, longAt: 272000, longMul: 2,
      note: '대량 작업용 저가 모델.'
    },
    'deepseek-v4.1-flash': {
      vendor: 'DeepSeek', name: 'DeepSeek V4.1 Flash', short: 'V4.1 Flash',
      input: 0.30, cached: 0.006, output: 1.20,
      context: '1M', aa: 41, batch: false, longAt: 0,
      offPeak: { input: 0.15, cached: 0.003, output: 0.60 },
      note: '피크 $0.30/$1.20, 비수기 50%. 피크는 UTC 01–04·06–10시(한국 10–13·15–19시, 평일).'
    },
    'intellect-4': {
      vendor: 'Prime Intellect', name: 'INTELLECT-4', short: 'INTELLECT-4',
      input: 0.10, cached: 0.01, output: 0.40,
      context: '1M', aa: null, batch: false, longAt: 0,
      note: '284B(활성 13B) MIT 오픈웨이트. OpenRouter·Prime Intellect $0.10/$0.40.'
    },
    'mistral-5-flash': {
      vendor: 'Mistral', name: 'Mistral 5 Flash', short: 'Mistral 5 Flash',
      input: 0.21, cached: null, output: 0.60,
      context: '1M', aa: 40, batch: false, longAt: 0,
      note: '422B(활성 24B) 오픈웨이트. OpenRouter 기여 티어는 $0.084/$0.24.'
    },
    'kimi-k3.2-flash': {
      vendor: 'Moonshot', name: 'Kimi K3.2 Flash', short: 'Kimi K3.2 Flash',
      input: 0.30, cached: 0.006, output: 1.20,
      context: '1M', aa: null, batch: false, longAt: 0,
      note: '이미지·영상 네이티브. Moonshot 자체 API는 영업 문의(셀프서브 전), OpenRouter 12/25 등록($0.30/$1.20/캐시 $0.006). 가중치는 향후 몇 주. 출력이 길어 과제당 비용 주의.'
    },
    'ling-3.3-flash': {
      vendor: 'inclusionAI', name: 'Ling 3.3 Flash', short: 'Ling 3.3 Flash',
      input: 0.35, cached: 0.035, output: 1.40,
      context: '1M', aa: 41, batch: false, longAt: 0,
      note: '560B(활성 25B) MIT 오픈웨이트. AA 지능지수 v5.1.1 41(모델 카드 인용). OpenRouter·ZenMux $0.35/$1.40/캐시 $0.035. 과제당 출력 19.5만 토큰.'
    },
    'cascade-3-30b': {
      vendor: 'NVIDIA', name: 'Nemotron-Labs Cascade-3-30B-A3B', short: 'Cascade-3-30B',
      input: null, cached: null, output: null,
      context: '1M', aa: null, batch: false, longAt: 0, openWeights: true,
      note: '31.6B(활성 약 3B) 오픈웨이트(OpenMDW 1.1). SWE-bench Verified 75.7%. BF16 60GB+.'
    },
    'muse-glimmer-1.5': {
      vendor: 'Meta', name: 'Muse Glimmer 1.5', short: 'Muse Glimmer 1.5',
      input: null, cached: null, output: null,
      context: '1M+', aa: null, batch: false, longAt: 0, openWeights: true,
      note: '30B Apache 2.0 오픈웨이트. INT4 약 22GiB.'
    }
  };

  function baseRates(model) {
    return {
      input: model.input,
      cached: (model.cached === null || model.cached === undefined) ? model.input : model.cached,
      output: model.output
    };
  }

  /* 한 요청의 단가를 워크로드 조건에 맞춰 조정 */
  function ratesFor(key, w) {
    var m = MODELS[key];
    if (!m || m.input === null) return null;
    var r = baseRates(m);

    if (m.offPeak && w.offPeakShare !== undefined && w.offPeakShare !== null && !isNaN(w.offPeakShare)) {
      var peak = Math.min(100, Math.max(0, Number(w.offPeakShare))) / 100;
      r.input = m.input * peak + m.offPeak.input * (1 - peak);
      r.cached = (m.cached === null ? m.input : m.cached) * peak + m.offPeak.cached * (1 - peak);
      r.output = m.output * peak + m.offPeak.output * (1 - peak);
    }

    if (m.longAt && w.inTok > m.longAt) {
      if (m.longRate) {
        r = { input: m.longRate.input, cached: m.longRate.cached, output: m.longRate.output };
      } else if (m.longMul) {
        r.input *= m.longMul; r.cached *= m.longMul; r.output *= m.longMul;
      }
    }

    if (w.batch && m.batch) {
      r.input *= 0.5; r.cached *= 0.5; r.output *= 0.5;
    }
    return r;
  }

  /* 한 모델의 월 비용
     w = { req, inTok, outTok, cache (0~100), batch (bool), offPeakShare (0~100, DeepSeek 피크 비중),
           helOut (bool, Helium 출력 40% 절감 반영) } */
  function cost(key, w) {
    var m = MODELS[key];
    if (!m || m.input === null) return null;
    var r = ratesFor(key, w);
    var req = Math.max(0, Number(w.req) || 0);
    var inTok = Math.max(0, Number(w.inTok) || 0);
    var outTok = Math.max(0, Number(w.outTok) || 0);
    var cachePct = Math.min(100, Math.max(0, Number(w.cache) || 0));
    var effOut = outTok;
    if (w.helOut && key === 'gemini-helium') effOut = outTok * 0.6;

    var cachedTokens = inTok * cachePct / 100;
    var freshTokens = inTok - cachedTokens;

    var perReq = (freshTokens / 1e6) * r.input
      + (cachedTokens / 1e6) * r.cached
      + (effOut / 1e6) * r.output;

    var noCachePerReq = (inTok / 1e6) * r.input + (effOut / 1e6) * r.output;

    return {
      key: key,
      rates: r,
      perReq: perReq,
      per1k: perReq * 1000,
      monthly: perReq * req,
      yearly: perReq * req * 12,
      daily: perReq * req / 30,
      noCacheMonthly: noCachePerReq * req,
      cacheSaving: (noCachePerReq - perReq) * req
    };
  }

  function blended(key) {
    var m = MODELS[key];
    if (!m || m.input === null) return null;
    return (3 * m.input + m.output) / 4;
  }

  window.AI_MODELS = MODELS;
  window.AIPricing = {
    models: MODELS,
    ratesFor: ratesFor,
    cost: cost,
    blended: blended,
    checked: '2027-01-02'
  };
})();
