/*! handwriting.js — text-to-handwriting canvas renderer. No dependencies. */
(function (global) {
  'use strict';

  var U = 10;                        // internal units per millimetre
  var PTS = 25.4 / 72;               // mm per point
  var PAGES = { a4: [210, 297], letter: [215.9, 279.4], a5: [148, 210] };

  var AR_CHAR = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  var RTL_CHAR = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
  var LTR_CHAR = /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF]/;

  function isRtl(text) {
    for (var i = 0; i < text.length; i++) {
      var c = text.charAt(i);
      if (RTL_CHAR.test(c)) return true;
      if (LTR_CHAR.test(c)) return false;
    }
    return false;
  }

  function mulberry32(a) {
    return function () {
      a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  var measureCtx = document.createElement('canvas').getContext('2d');

  function stackOf(s) {
    return '"' + s.handLatin + '","' + s.handArabic + '",cursive';
  }
  function fontOf(s, sizeU, weight) {
    return (weight || 400) + ' ' + sizeU.toFixed(2) + 'px ' + stackOf(s);
  }

  /* ---------- colour helpers ---------- */
  function hexToRgb(h) {
    h = (h || '#000').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) {
    var A = hexToRgb(a), B = hexToRgb(b);
    return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' +
      Math.round(A[1] + (B[1] - A[1]) * t) + ',' +
      Math.round(A[2] + (B[2] - A[2]) * t) + ')';
  }

  /* ---------- text measuring / wrapping ---------- */
  function tokenize(text) {
    var out = [], re = /\S+/g, m;
    while ((m = re.exec(text))) out.push({ start: m.index, end: m.index + m[0].length, text: m[0] });
    return out;
  }

  function splitLong(word, maxW, ctx) {
    var parts = [], cur = '';
    for (var i = 0; i < word.length; i++) {
      var test = cur + word.charAt(i);
      if (cur && ctx.measureText(test).width > maxW) { parts.push(cur); cur = word.charAt(i); }
      else cur = test;
    }
    if (cur) parts.push(cur);
    return parts;
  }

  function wrap(text, maxW, ctx) {
    var words = text.split(/\s+/).filter(function (w) { return w.length; });
    var lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (!cur) {
        if (ctx.measureText(w).width > maxW) {
          var parts = splitLong(w, maxW, ctx);
          for (var j = 0; j < parts.length - 1; j++) lines.push(parts[j]);
          cur = parts[parts.length - 1];
        } else cur = w;
        continue;
      }
      var test = cur + ' ' + w;
      if (ctx.measureText(test).width <= maxW) cur = test;
      else { lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    return lines.length ? lines : [''];
  }

  /* ---------- layout ---------- */
  function paginate(s) {
    var size = PAGES[s.pageSize] || PAGES.a4;
    var pageW = size[0], pageH = size[1];
    var hasArabic = AR_CHAR.test(s.text || '') || AR_CHAR.test(s.title || '');
    var scale = hasArabic ? (s.arabicScale || 1) : (s.latinScale || 1.14);
    var bodySize = s.fontSize * PTS * U * scale;
    var bodyLH = bodySize * s.lineHeight;
    var areaW = (pageW - s.marginL - s.marginR) * U;
    var top = s.marginT * U;
    var bottom = (pageH - s.marginB) * U;
    var ctx = measureCtx;

    var blocks = [];
    var titleTxt = (s.title || '').trim();
    if (titleTxt) {
      var tSize = bodySize * (s.titleScale || 1.4);
      var tLH = tSize * 1.45;
      ctx.font = fontOf(s, tSize, 700);
      wrap(titleTxt, areaW, ctx).forEach(function (t) {
        blocks.push({ text: t, sizeU: tSize, lh: tLH, weight: 700, align: 'center', last: true });
      });
    }

    var paras = (s.text || '').replace(/\r/g, '').split('\n');
    ctx.font = fontOf(s, bodySize, 400);
    for (var p = 0; p < paras.length; p++) {
      var para = paras[p];
      if (!para.trim()) {
        blocks.push({ text: '', sizeU: bodySize, lh: bodyLH, weight: 400, align: 'left', blank: true });
        continue;
      }
      var ls = wrap(para, areaW, ctx);
      var paraRtl = isRtl(para);
      for (var i = 0; i < ls.length; i++) {
        var t = ls[i];
        var align = s.align === 'auto' ? (paraRtl ? 'right' : 'left') : s.align;
        blocks.push({
          text: t, sizeU: bodySize, lh: bodyLH, weight: 400,
          align: align, paraRtl: paraRtl, last: (i === ls.length - 1)
        });
      }
    }

    var pages = [], cur = { lines: [], firstBodyBaseline: null }, y = top;
    function flush() { pages.push(cur); cur = { lines: [], firstBodyBaseline: null }; y = top; }

    for (var b = 0; b < blocks.length; b++) {
      var blk = blocks[b];
      var baseline = y + blk.sizeU * 0.82;
      if (baseline > bottom && (cur.lines.length || y > top)) flush();
      baseline = y + blk.sizeU * 0.82;
      if (!blk.blank) {
        if (cur.firstBodyBaseline === null && blk.sizeU === bodySize) cur.firstBodyBaseline = baseline;
        cur.lines.push({
          text: blk.text, sizeU: blk.sizeU, weight: blk.weight, align: blk.align,
          last: blk.last, paraRtl: blk.paraRtl, baseline: baseline
        });
      }
      y += blk.lh;
    }
    if (cur.lines.length || !pages.length) pages.push(cur);

    var hasTitle = !!titleTxt;
    pages.forEach(function (pg) {
      pg.ruleStart = pg.firstBodyBaseline;
      if (!hasTitle) {
        while (pg.ruleStart - bodyLH > 9 * U) pg.ruleStart -= bodyLH;
      }
    });

    // every page but the first starts on the body grid
    pages.forEach(function (pg, idx) {
      if (pg.firstBodyBaseline === null) pg.firstBodyBaseline = top + bodySize * 0.82;
      if (idx > 0 && pg.lines.length && pg.lines[0].sizeU === bodySize) {
        pg.firstBodyBaseline = pg.lines[0].baseline;
      }
    });

    return { pages: pages, pageW: pageW, pageH: pageH, bodySize: bodySize, bodyLH: bodyLH };
  }

  /* ---------- paper ---------- */
  var noiseTile = null;
  function getNoise(seed) {
    if (noiseTile && noiseTile.seed === seed) return noiseTile.canvas;
    var c = document.createElement('canvas');
    c.width = c.height = 160;
    var g = c.getContext('2d');
    var R = mulberry32(seed || 7);
    for (var i = 0; i < 1600; i++) {
      var a = 0.015 + R() * 0.05;
      g.fillStyle = 'rgba(90,80,60,' + a.toFixed(3) + ')';
      g.fillRect(R() * 160, R() * 160, 1 + (R() < 0.15 ? 1 : 0), 1);
    }
    noiseTile = { seed: seed, canvas: c };
    return c;
  }

  function drawPaper(ctx, s, layout, pg, canvas, pxPerMm, R) {
    var W = layout.pageW * U, H = layout.pageH * U;
    ctx.fillStyle = s.paperTint;
    ctx.fillRect(0, 0, W, H);

    // paper fibre
    var pat = ctx.createPattern(getNoise(s.seed % 97 + 3), 'repeat');
    if (pat) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = s.paperTexture === false ? 0 : 0.55;
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }

    var rtl = s.align === 'rtl' || (s.align === 'auto' && isRtl((s.text || '') + (s.title || '')));
    var pad = 6 * U;
    var ruleL = pad, ruleR = W - pad;
    var marginX = rtl ? W - s.marginR * U + 3 * U : s.marginL * U - 3 * U;

    var paper = s.paper;
    if (paper === 'squared' || paper === 'dotted') {
      var step = (s.gridSize || 5) * U;
      ctx.strokeStyle = s.ruleColor;
      ctx.lineWidth = paper === 'squared' ? 0.16 * U : 0;
      if (paper === 'squared') {
        ctx.beginPath();
        for (var x = pad; x <= W - pad; x += step) { ctx.moveTo(x, pad); ctx.lineTo(x, H - pad); }
        for (var yy = pad; yy <= H - pad; yy += step) { ctx.moveTo(pad, yy); ctx.lineTo(W - pad, yy); }
        ctx.stroke();
      } else {
        ctx.fillStyle = s.ruleColor;
        for (var x2 = pad; x2 <= W - pad; x2 += step)
          for (var y2 = pad; y2 <= H - pad; y2 += step) {
            ctx.beginPath(); ctx.arc(x2, y2, 0.42 * U, 0, 6.2832); ctx.fill();
          }
      }
    }

    if (paper === 'ruled' || paper === 'notebook' || paper === 'pad') {
      ctx.strokeStyle = s.ruleColor;
      ctx.lineWidth = 0.12 * U;
      ctx.beginPath();
      var startY = pg.ruleStart || pg.firstBodyBaseline || (s.marginT * U + layout.bodySize);
      for (var ry = startY; ry < H - pad * 0.8; ry += layout.bodyLH) {
        ctx.moveTo(ruleL, ry); ctx.lineTo(ruleR, ry);
      }
      ctx.stroke();
    }

    if ((paper === 'ruled' || paper === 'notebook') && s.marginLine) {
      ctx.strokeStyle = s.marginColor || '#e3a8a8';
      ctx.lineWidth = 0.16 * U;
      ctx.beginPath();
      ctx.moveTo(marginX, pad * 0.7); ctx.lineTo(marginX, H - pad * 0.8);
      ctx.stroke();
    }

    if (paper === 'notebook' && s.holes !== false) {
      var hx = rtl ? W - 7 * U : 7 * U;
      [0.2, 0.5, 0.8].forEach(function (f) {
        ctx.beginPath();
        ctx.arc(hx, H * f, 3.2 * U, 0, 6.2832);
        ctx.fillStyle = 'rgba(0,0,0,0.06)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.lineWidth = 0.2 * U;
        ctx.stroke();
      });
    }

    // soft edge shading so the page reads as paper
    var g2 = ctx.createLinearGradient(0, 0, W, 0);
    g2.addColorStop(0, 'rgba(0,0,0,0.05)');
    g2.addColorStop(0.04, 'rgba(0,0,0,0)');
    g2.addColorStop(0.96, 'rgba(0,0,0,0)');
    g2.addColorStop(1, 'rgba(0,0,0,0.05)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);
  }

  /* ---------- bidi runs (simplified UAX#9, enough for ar/en mixing) ---------- */
  function classify(ch) {
    var c = ch.charCodeAt(0);
    if (c >= 0xD800 && c <= 0xDFFF) return 'N';
    if (c >= 0x0590 && c <= 0x05FF) return 'R';
    if (c >= 0x0600 && c <= 0x06FF) {
      if (c >= 0x0660 && c <= 0x0669) return 'EN';
      if (c >= 0x06F0 && c <= 0x06F9) return 'EN';
      if (c === 0x060C || c === 0x061B || c === 0x061F) return 'N';
      return 'R';
    }
    if (c >= 0x0750 && c <= 0x077F) return 'R';
    if (c >= 0x08A0 && c <= 0x08FF) return 'R';
    if (c >= 0xFB50 && c <= 0xFDFF) return 'R';
    if (c >= 0xFE70 && c <= 0xFEFF) return 'R';
    if ((c >= 0x41 && c <= 0x5A) || (c >= 0x61 && c <= 0x7A)) return 'L';
    if (c >= 0x00C0 && c <= 0x024F) return 'L';
    if (c >= 0x0370 && c <= 0x04FF) return 'L';
    if (c >= 0x30 && c <= 0x39) return 'EN';
    return 'N';
  }
  function strongDir(c) { return c === 'R' ? 'R' : 'L'; }

  function resolveRuns(text, baseRtl) {
    var n = text.length, cls = new Array(n), dir = new Array(n), i, j;
    for (i = 0; i < n; i++) cls[i] = classify(text.charAt(i));
    var lastStrong = null;
    for (i = 0; i < n; i++) {
      var c = cls[i];
      if (c !== 'N') { dir[i] = strongDir(c); lastStrong = dir[i]; continue; }
      var ch = text.charAt(i);
      if (!/\s/.test(ch) && lastStrong) { dir[i] = lastStrong; continue; }
      var pd = lastStrong;
      var q = i + 1, qd = null;
      while (q < n && cls[q] === 'N') q++;
      if (q < n) qd = strongDir(cls[q]);
      var d;
      if (pd && qd) d = (pd === qd) ? pd : (baseRtl ? 'R' : 'L');
      else d = pd || qd || (baseRtl ? 'R' : 'L');
      dir[i] = d;
      if (!/\s/.test(ch)) lastStrong = d;
    }
    var out = [], start = 0;
    for (i = 1; i <= n; i++) {
      if (i === n || dir[i] !== dir[start]) { out.push({ start: start, end: i, rtl: dir[start] === 'R' }); start = i; }
    }
    return out;
  }

  /* ---------- text drawing ---------- */
  function drawLine(ctx, s, line, layout, R) {
    var text = line.text;
    if (!text) return;
    var fs = line.sizeU;
    var baseRtl = isRtl(text);
    ctx.font = fontOf(s, fs, line.weight);
    ctx.direction = baseRtl ? 'rtl' : 'ltr';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    var W = ctx.measureText(text).width;
    var areaL = s.marginL * U, areaR = (layout.pageW - s.marginR) * U, areaW = areaR - areaL;
    var align = line.align, x0;
    if (align === 'center') x0 = areaL + (areaW - W) / 2;
    else if (align === 'right') x0 = areaR - W;
    else if (align === 'justify') x0 = (line.paraRtl != null ? line.paraRtl : baseRtl) ? areaR - W : areaL;
    else x0 = areaL;

    var runs = resolveRuns(text, baseRtl), i, j;
    var nTok = 0;
    for (i = 0; i < runs.length; i++) {
      var r = runs[i];
      r.wb = ctx.measureText(text.slice(0, r.start)).width;
      r.wa = ctx.measureText(text.slice(0, r.end)).width;
      r.left = baseRtl ? (x0 + W - r.wa) : (x0 + r.wb);
      r.right = baseRtl ? (x0 + W - r.wb) : (x0 + r.wa);
      r.text = text.slice(r.start, r.end);
      r.tokens = tokenize(r.text);
      ctx.direction = r.rtl ? 'rtl' : 'ltr';
      for (j = 0; j < r.tokens.length; j++) {
        var tk = r.tokens[j];
        tk.off = ctx.measureText(r.text.slice(0, tk.start)).width;
        tk.w = ctx.measureText(tk.text).width;
        tk.index = nTok++;
      }
    }

    var gap = 0;
    if (align === 'justify' && nTok > 1 && !line.last) {
      gap = (areaW - W) / (nTok - 1);
      if (gap < 0 || gap > fs * 0.45) gap = 0;
    }

    var ph1 = R() * 6.283, ph2 = R() * 6.283;
    var wobAmp = (s.wobble || 0) * fs * 0.085;
    function wob(x) { return (Math.sin(x * 0.0129 + ph1) * 0.62 + Math.sin(x * 0.0311 + ph2) * 0.38) * wobAmp; }

    var jit = s.jitter == null ? 0.5 : s.jitter;
    var flow = s.inkFlow == null ? 0.4 : s.inkFlow;
    var lineTilt = (R() - 0.5) * jit * 0.5 * Math.PI / 180;

    ctx.save();
    if (s.slant) {
      var tn = Math.tan(s.slant * Math.PI / 180);
      ctx.translate(0, line.baseline);
      ctx.transform(1, 0, -tn, 1, 0, 0);
      ctx.translate(0, -line.baseline);
    }
    if (lineTilt) {
      ctx.translate(areaL, line.baseline);
      ctx.rotate(lineTilt);
      ctx.translate(-areaL, -line.baseline);
    }

    for (i = 0; i < runs.length; i++) {
      var run = runs[i];
      ctx.direction = run.rtl ? 'rtl' : 'ltr';
      ctx.textAlign = run.rtl ? 'right' : 'left';
      for (j = 0; j < run.tokens.length; j++) {
        var t = run.tokens[j];
        var shift = gap ? (baseRtl ? -t.index * gap : t.index * gap) : 0;
        var wordDy = (R() - 0.5) * 2 * jit * fs * 0.055;
        var wordRot = (R() - 0.5) * 2 * jit * 0.011;
        var wordScale = 1 + (R() - 0.5) * 2 * jit * 0.022;
        var anchor = run.rtl ? (run.right - t.off + shift) : (run.left + t.off + shift);

        if (run.rtl || AR_CHAR.test(t.text)) {
          paint(ctx, t.text, anchor, line.baseline + wordDy + wob(anchor), wordRot, wordScale, wordScale, s, R, flow, run.rtl);
        } else {
          var chars = t.text;
          for (var c = 0; c < chars.length; c++) {
            var ch = chars.charAt(c);
            var dx = c === 0 ? 0 : ctx.measureText(chars.slice(0, c)).width;
            var cx = anchor + dx;
            var cdy = (R() - 0.5) * 2 * jit * fs * 0.06;
            var crot = (R() - 0.5) * 2 * jit * 0.06;
            var csc = 1 + (R() - 0.5) * 2 * jit * 0.05;
            paint(ctx, ch, cx, line.baseline + wordDy + cdy + wob(cx), crot, csc, wordScale, s, R, flow, false);
          }
        }
      }
    }
    ctx.restore();
  }

  function paint(ctx, str, x, y, rot, sx, sy, s, R, flow, rtl) {
    var ink = s.inkColor;
    var shade = (R() - 0.5) * flow;
    var color = mix(ink, s.paperTint, Math.max(0, shade) * 0.45);
    var alpha = 1 - Math.abs(shade) * 0.35 * flow;
    if (flow > 0 && shade < 0) color = mix(ink, '#000000', -shade * 0.18);
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    ctx.fillText(str, 0, 0);
    ctx.restore();
  }

  /* ---------- public ---------- */
  function renderPage(s, layout, index, pxPerMm) {
    var c = document.createElement('canvas');
    c.width = Math.round(layout.pageW * pxPerMm);
    c.height = Math.round(layout.pageH * pxPerMm);
    var ctx = c.getContext('2d');
    ctx.setTransform(pxPerMm / U, 0, 0, pxPerMm / U, 0, 0);
    var R = mulberry32(((s.seed | 0) * 2654435761 + index * 7919) >>> 0);
    var pg = layout.pages[index];
    drawPaper(ctx, s, layout, pg, c, pxPerMm, R);
    ctx.font = fontOf(s, layout.bodySize, 400);
    for (var i = 0; i < pg.lines.length; i++) drawLine(ctx, s, pg.lines[i], layout, R);
    if (s.pageNumbers && layout.pages.length > 1) {
      ctx.save();
      ctx.font = fontOf(s, layout.bodySize * 0.55, 400);
      ctx.direction = 'ltr';
      ctx.textAlign = 'center';
      ctx.fillStyle = s.inkColor;
      ctx.globalAlpha = 0.6;
      ctx.fillText(String(index + 1), layout.pageW * U / 2, (layout.pageH - s.marginB * 0.45) * U);
      ctx.restore();
    }
    return c;
  }

  function renderAll(s, pxPerMm) {
    var layout = paginate(s);
    var out = [];
    for (var i = 0; i < layout.pages.length; i++) out.push(renderPage(s, layout, i, pxPerMm));
    return { canvases: out, layout: layout };
  }

  function ensureFonts(s) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var jobs = [];
    ['400 40px', '700 40px'].forEach(function (spec) {
      jobs.push(document.fonts.load(spec + ' "' + s.handLatin + '"'));
      jobs.push(document.fonts.load(spec + ' "' + s.handArabic + '"'));
    });
    return Promise.all(jobs).catch(function () { });
  }

  global.HW = {
    DEFAULTS: {
      text: '',
      title: '',
      handLatin: 'Caveat',
      handArabic: 'Aref Ruqaa',
      fontSize: 17,
      lineHeight: 1.8,
      slant: 1.5,
      jitter: 0.55,
      wobble: 0.5,
      inkFlow: 0.45,
      inkColor: '#16224f',
      paper: 'ruled',
      paperTint: '#fdfbf3',
      ruleColor: '#c9d4e4',
      marginColor: '#e0a5a5',
      marginLine: true,
      holes: true,
      paperTexture: true,
      gridSize: 5,
      pageSize: 'a4',
      marginT: 20, marginR: 18, marginB: 18, marginL: 22,
      align: 'auto',
      seed: 20261212,
      pageNumbers: true,
      titleScale: 1.45
    },
    paginate: paginate,
    renderAll: renderAll,
    renderPage: renderPage,
    ensureFonts: ensureFonts,
    __drawLineTest: drawLine,
    isRtl: isRtl
  };
})(window);
