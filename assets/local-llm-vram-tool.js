/* Local LLM GPU VRAM & Quantization Calculator (English page)
   Weights + KV cache + runtime overhead → required VRAM → GPU fit + rough bandwidth ceiling. */
(function () {
  'use strict';

  var GIB = 1073741824;

  var QUANTS = [
    { id: 'fp16', label: 'BF16 / FP16', bpp: 2.0, note: 'Full precision; reference quality, largest footprint.' },
    { id: 'fp8', label: 'FP8', bpp: 1.0, note: 'Native on Hopper/Blackwell (e.g. Cascade-3 weights >60GB at BF16 fit a 32GB workstation at FP8/NVFP4).' },
    { id: 'q8', label: 'INT8 / Q8_0', bpp: 1.06, note: 'Near-lossless GGUF quantization.' },
    { id: 'q6', label: 'Q6_K', bpp: 0.82, note: 'Very close to Q8 at ~20% smaller.' },
    { id: 'q5', label: 'Q5_K_M', bpp: 0.71, note: 'Good quality/size compromise.' },
    { id: 'q4km', label: 'Q4_K_M', bpp: 0.60, note: 'Default local pick — about 4.8–4.9 bits per weight.' },
    { id: 'int4', label: 'INT4 / AWQ / GPTQ', bpp: 0.55, note: 'Serving engines (vLLM, TensorRT-LLM); Muse Glimmer 1.5 is ~22GiB at INT4.' },
    { id: 'q3', label: 'Q3_K_M', bpp: 0.48, note: 'Noticeable quality loss; use only when memory-bound.' },
    { id: 'q2', label: 'Q2_K', bpp: 0.36, note: 'Last resort for very large models.' }
  ];

  var KV_PREC = [
    { id: 'fp16', label: 'FP16 KV cache', bytes: 2 },
    { id: 'fp8', label: 'FP8 / Q8 KV cache', bytes: 1 },
    { id: 'q4', label: 'Q4 KV cache', bytes: 0.5 }
  ];

  var PRESETS = {
    '8b':     { params: 8,   active: 8,   layers: 32, kv: 8, dim: 128, title: '8B dense (Llama 3.1 8B class)' },
    '14b':    { params: 14,  active: 14,  layers: 40, kv: 8, dim: 128, title: '14B dense (Qwen 3 14B class)' },
    '30b-moe':{ params: 30,  active: 3,   layers: 48, kv: 8, dim: 128, title: '30B MoE, ~3B active (Cascade-3-30B-A3B / Muse Glimmer 1.5)' },
    '32b':    { params: 32,  active: 32,  layers: 64, kv: 8, dim: 128, title: '32B dense (Qwen 3 32B class)' },
    '70b':    { params: 70,  active: 70,  layers: 80, kv: 8, dim: 128, title: '70B dense (Llama 3.3 70B class)' },
    '110b':   { params: 110, active: 110, layers: 64, kv: 8, dim: 128, title: '110B dense open weights (Noetra 110B class)' },
    '284b-moe':{ params: 284, active: 13, layers: 64, kv: 8, dim: 128, title: '284B MoE, 13B active (INTELLECT-4 class)' },
    '400b-moe':{ params: 400, active: 17, layers: 60, kv: 8, dim: 128, title: '400B MoE, ~17B active (Llama 4 Maverick class)' }
  };

  /* VRAM GiB, memory bandwidth GB/s, usable fraction of marketed memory */
  var GPUS = [
    { name: 'RTX 4060 Ti 16GB', vram: 16, bw: 288, use: 0.92, kind: 'dGPU', note: 'Entry 16GB card' },
    { name: 'RTX 4070 Ti SUPER 16GB', vram: 16, bw: 672, use: 0.92, kind: 'dGPU', note: 'Triple-fan partner cards common' },
    { name: 'RTX 5070 Ti 16GB', vram: 16, bw: 896, use: 0.92, kind: 'dGPU', note: 'Current 16GB sweet spot' },
    { name: 'RTX 5080 16GB', vram: 16, bw: 960, use: 0.92, kind: 'dGPU', note: 'Fast 16GB, still capped at 16GB' },
    { name: 'RTX 3090 24GB', vram: 24, bw: 936, use: 0.92, kind: 'dGPU', note: 'Used-market 24GB value' },
    { name: 'RTX 4090 24GB', vram: 24, bw: 1008, use: 0.92, kind: 'dGPU', note: '24GB, 3-fan coolers' },
    { name: 'RTX 5090 32GB', vram: 32, bw: 1792, use: 0.92, kind: 'dGPU', note: 'Largest consumer card; 3-fan 600W class' },
    { name: '2× RTX 3090 48GB', vram: 48, bw: 936, use: 0.92, kind: 'multi', note: 'Two cards, pipeline/tensor split' },
    { name: '2× RTX 4090 48GB', vram: 48, bw: 1008, use: 0.92, kind: 'multi', note: 'Faster split, same 48GB' },
    { name: 'RTX A6000 / 6000 Ada 48GB', vram: 48, bw: 960, use: 0.92, kind: 'dGPU', note: 'Workstation blower' },
    { name: 'RTX PRO 6000 Blackwell 96GB', vram: 96, bw: 1792, use: 0.92, kind: 'dGPU', note: 'Single-GPU 96GB' },
    { name: 'H100 80GB', vram: 80, bw: 3350, use: 0.92, kind: 'dGPU', note: 'Data-center PCIe/SXM' },
    { name: 'Mac mini M4 Pro 64GB (unified)', vram: 64, bw: 273, use: 0.70, kind: 'unified', note: 'Whole machine; ~70% usable by GPU' },
    { name: 'Mac Studio M3 Ultra 96GB (unified)', vram: 96, bw: 819, use: 0.72, kind: 'unified', note: 'High-bandwidth unified' },
    { name: 'Mac Studio M3 Ultra 256GB (unified)', vram: 256, bw: 819, use: 0.72, kind: 'unified', note: 'Fits 284B MoE at Q4' },
    { name: 'Mac Studio M3 Ultra 512GB (unified)', vram: 512, bw: 819, use: 0.72, kind: 'unified', note: 'Fits 400B+ class' },
    { name: 'Strix Halo 128GB (Ryzen AI Max+ 395)', vram: 128, bw: 256, use: 0.75, kind: 'unified', note: 'Unified memory, ~96GB GPU-usable' },
    { name: 'DGX Spark 128GB (unified)', vram: 128, bw: 273, use: 0.85, kind: 'unified', note: 'NVIDIA desktop AI box' }
  ];

  function $(id) { return document.getElementById(id); }
  function val(id, def) { var el = $(id); var v = el ? Number(el.value) : NaN; return isFinite(v) ? v : def; }
  function fmt(v, d) {
    if (!isFinite(v)) return '—';
    return new Intl.NumberFormat('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).format(v);
  }

  function currentState() {
    var presetKey = $('in-preset') ? $('in-preset').value : '8b';
    var p = PRESETS[presetKey] || PRESETS.custom || { params: 8, active: 8, layers: 32, kv: 8, dim: 128 };
    var params = val('in-params', p.params);
    var active = Math.min(params, val('in-active', p.active));
    var layers = Math.max(1, val('in-layers', p.layers));
    var kvHeads = Math.max(1, val('in-kvheads', p.kv));
    var headDim = Math.max(1, val('in-headdim', p.dim));
    var quantKey = $('in-quant') ? $('in-quant').value : 'q4km';
    var quant = QUANTS.filter(function (q) { return q.id === quantKey; })[0] || QUANTS[5];
    var ctx = Math.max(1024, val('in-ctx', 32768));
    var kvKey = $('in-kvquant') ? $('in-kvquant').value : 'fp16';
    var kvPrec = KV_PREC.filter(function (k) { return k.id === kvKey; })[0] || KV_PREC[0];
    var overhead = Math.max(0, val('in-overhead', 10));
    return { presetKey: presetKey, params: params, active: active, layers: layers, kvHeads: kvHeads, headDim: headDim, quant: quant, ctx: ctx, kvPrec: kvPrec, overhead: overhead };
  }

  function calc(s, quantOverride, ctxOverride) {
    var q = quantOverride || s.quant;
    var ctx = ctxOverride || s.ctx;
    var weightsGiB = (s.params * 1e9 * q.bpp) / GIB;
    var kvBytes = s.layers * s.kvHeads * s.headDim * 2 * s.kvPrec.bytes * ctx;
    var kvGiB = kvBytes / GIB;
    var overheadGiB = weightsGiB * s.overhead / 100;
    var totalGiB = weightsGiB + kvGiB + overheadGiB;
    var activeWeightGiB = (s.active * 1e9 * q.bpp) / GIB;
    return { weightsGiB: weightsGiB, kvGiB: kvGiB, overheadGiB: overheadGiB, totalGiB: totalGiB, activeWeightGiB: activeWeightGiB };
  }

  function gpuStatus(needGiB, g) {
    var usable = g.vram * g.use;
    if (needGiB <= usable * 0.88) return { fit: 'comfortable', usable: usable };
    if (needGiB <= usable) return { fit: 'tight', usable: usable };
    return { fit: 'no', usable: usable };
  }

  function render() {
    var s = currentState();
    var c = calc(s);

    /* KPIs */
    var k = $('vram-kpis');
    if (k) {
      var p = s.presetKey;
      k.innerHTML = ''
        + '<div class="hub-kpi"><span class="k-label">Required VRAM</span><span class="k-value">' + fmt(c.totalGiB, 1) + ' GiB</span><span class="k-sub">' + s.params + 'B × ' + s.quant.label + ' + KV + ' + s.overhead + '% overhead</span></div>'
        + '<div class="hub-kpi"><span class="k-label">Model weights</span><span class="k-value">' + fmt(c.weightsGiB, 1) + ' GiB</span><span class="k-sub">' + s.quant.bpp.toFixed(2) + ' bytes/param (all experts loaded)</span></div>'
        + '<div class="hub-kpi"><span class="k-label">KV cache</span><span class="k-value">' + fmt(c.kvGiB, 2) + ' GiB</span><span class="k-sub">' + fmt(s.ctx / 1024, 0) + 'K tokens · ' + s.kvPrec.label + '</span></div>'
        + '<div class="hub-kpi"><span class="k-label">Active weights / token</span><span class="k-value">' + fmt(c.activeWeightGiB, 2) + ' GiB</span><span class="k-sub">' + s.active + 'B active' + (s.active < s.params ? ' (MoE)' : ' (dense)') + '</span></div>';
    }

    /* GPU fit table */
    var rows = GPUS.map(function (g) {
      var st = gpuStatus(c.totalGiB, g);
      var tps = c.activeWeightGiB > 0 ? (g.bw * 0.6) / c.activeWeightGiB : 0;
      return { g: g, st: st, tps: tps };
    });

    var fits = rows.filter(function (r) { return r.st.fit !== 'no'; }).sort(function (a, b) {
      if (a.g.vram !== b.g.vram) return a.g.vram - b.g.vram;
      return b.g.bw - a.g.bw;
    });
    var noFit = rows.filter(function (r) { return r.st.fit === 'no'; }).sort(function (a, b) { return b.g.vram - a.g.vram; });

    var tb = $('gpu-rows');
    if (tb) {
      var html = '';
      var shown = fits.slice(0, 6);
      if (fits.length === 0) shown = noFit.slice(0, 3);
      shown.forEach(function (r, i) {
        var g = r.g;
        var label = r.st.fit === 'comfortable' ? 'Fits comfortably' : (r.st.fit === 'tight' ? 'Fits — tight' : 'Does not fit');
        var rowCls = r.st.fit === 'comfortable' && i === 0 ? ' class="best-row"' : '';
        html += '<tr' + rowCls + '>'
          + '<td class="sym">' + g.name + (i === 0 && r.st.fit !== 'no' ? '<span class="hub-badge-best">BEST FIT</span>' : '') + '<small>' + g.kind + ' · ' + g.note + '</small></td>'
          + '<td class="num">' + g.vram + ' GB' + (g.use < 0.9 ? ' <small>(' + fmt(g.vram * g.use, 0) + ' usable)</small>' : '') + '</td>'
          + '<td class="num">' + g.bw + ' GB/s</td>'
          + '<td>' + label + '</td>'
          + '<td class="num">~' + fmt(r.tps, r.tps < 10 ? 1 : 0) + ' tok/s</td>'
          + '</tr>';
      });
      if (fits.length > 0 && noFit.length > 0) {
        var small = noFit.sort(function (a, b) { return b.g.vram - a.g.vram; })[0];
        html += '<tr><td class="sym">' + small.g.name + '<small>next size down</small></td><td class="num">' + small.g.vram + ' GB</td><td class="num">' + small.g.bw + ' GB/s</td><td>Does not fit</td><td class="num">—</td></tr>';
      }
      tb.innerHTML = html;
    }

    var sum = $('vram-summary');
    if (sum) {
      if (fits.length) {
        var best = fits[0];
        sum.innerHTML = 'Your setup needs about <strong>' + fmt(c.totalGiB, 1) + ' GiB</strong> of VRAM. The smallest GPU that holds it is <strong>' + best.g.name + '</strong> (' + best.g.vram + ' GB), with a rough bandwidth ceiling of about <strong>' + fmt(best.tps, best.tps < 10 ? 1 : 0) + ' tokens/s</strong> for ' + s.active + 'B active weights.';
      } else {
        sum.innerHTML = 'No single listed GPU holds <strong>' + fmt(c.totalGiB, 1) + ' GiB</strong>. Lower the quantization (Q4_K_M or INT4), shorten the context, or use a multi-GPU / large unified-memory box.';
      }
    }

    /* Quantization ladder */
    var qb = $('quant-rows');
    if (qb) {
      var qh = '';
      QUANTS.forEach(function (q) {
        var x = calc(s, q, s.ctx);
        var smallest = fitsFor(x.totalGiB);
        qh += '<tr' + (q.id === s.quant.id ? ' class="best-row"' : '') + '>'
          + '<td class="sym">' + q.label + '<small>' + q.note + '</small></td>'
          + '<td class="num">' + q.bpp.toFixed(2) + '</td>'
          + '<td class="num">' + fmt(x.weightsGiB, 1) + ' GiB</td>'
          + '<td class="num">' + fmt(x.kvGiB, 2) + ' GiB</td>'
          + '<td class="num"><strong>' + fmt(x.totalGiB, 1) + ' GiB</strong></td>'
          + '<td>' + smallest + '</td>'
          + '</tr>';
      });
      qb.innerHTML = qh;
    }
  }

  function fitsFor(need) {
    var matches = GPUS.filter(function (g) { return need <= g.vram * g.use; })
      .sort(function (a, b) { return a.vram - b.vram || b.bw - a.bw; });
    if (!matches.length) return 'Multi-GPU / 512GB unified';
    return matches[0].name;
  }

  function applyPreset(key) {
    var p = PRESETS[key];
    if (!p) return;
    if ($('in-params')) $('in-params').value = p.params;
    if ($('in-active')) $('in-active').value = p.active;
    if ($('in-layers')) $('in-layers').value = p.layers;
    if ($('in-kvheads')) $('in-kvheads').value = p.kv;
    if ($('in-headdim')) $('in-headdim').value = p.dim;
  }

  function init() {
    var preset = $('in-preset');
    if (preset) {
      preset.addEventListener('change', function () {
        if (PRESETS[preset.value]) { applyPreset(preset.value); }
        render();
      });
    }
    ['in-params', 'in-active', 'in-layers', 'in-kvheads', 'in-headdim', 'in-quant', 'in-ctx', 'in-kvquant', 'in-overhead'].forEach(function (id) {
      var el = $(id);
      if (el) { el.addEventListener('input', render); el.addEventListener('change', render); }
    });
    var ctxButtons = document.querySelectorAll('[data-ctx]');
    for (var i = 0; i < ctxButtons.length; i++) {
      ctxButtons[i].addEventListener('click', function (ev) {
        var b = ev.currentTarget;
        if ($('in-ctx')) $('in-ctx').value = b.getAttribute('data-ctx');
        for (var j = 0; j < ctxButtons.length; j++) ctxButtons[j].setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-pressed', 'true');
        render();
      });
    }
    applyPreset(preset ? preset.value : '8b');
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
