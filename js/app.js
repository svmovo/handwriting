/*! app.js — editor wiring, preview, export. */
(function () {
  'use strict';
  var HW = window.HW;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  var I18N = {
    ar: {
      'app.title': 'حوّل نصّك إلى خط يد',
      'app.sub': 'اكتب أو الصق النص، اختار الخط والحبر والورق، ونزّل الصفحة صورة أو PDF.',
      'btn.pdf': 'تحميل PDF', 'btn.png': 'صورة PNG', 'btn.zip': 'كل الصفحات',
      'btn.sampleAr': 'مثال عربي', 'btn.sampleEn': 'English sample', 'btn.clear': 'مسح',
      'btn.shuffle': 'شكل جديد لنفس النص',
      'g.text': 'النص', 'g.hand': 'الخط', 'g.ink': 'الحبر', 'g.paper': 'الورق',
      'g.layout': 'الصفحة', 'g.realism': 'الطبيعة',
      'f.title': 'عنوان (اختياري)', 'f.body': 'النص',
      'f.arabicHand': 'الخط العربي', 'f.latinHand': 'الخط الإنجليزي',
      'f.size': 'حجم الحرف', 'f.lineHeight': 'تباعد السطور', 'f.ownFont': 'ارفع خط بخط إيدك (اختياري)',
      'f.inkColor': 'لون القلم', 'f.inkFlow': 'تقليب الحبر',
      'f.paperType': 'نوع الورق', 'f.paperTint': 'لون الورق',
      'f.marginLine': 'خط الهامش', 'f.holes': 'خروم الكراسة', 'f.pageNumbers': 'أرقام الصفحات',
      'f.pageSize': 'مقاس الورق', 'f.align': 'محاذاة النص',
      'f.marginT': 'الهامش العلوي', 'f.marginB': 'الهامش السفلي',
      'f.marginL': 'هامش البداية', 'f.marginR': 'هامش النهاية',
      'f.slant': 'ميل الحروف', 'f.jitter': 'عشوائية الحروف', 'f.wobble': 'تعرّج السطر',
      'hint.chars': 'حرف', 'hint.font': 'الخط يفضل على جهازك، مفيش رفع لأي سيرفر.',
      'hint.arabic': 'العربي بيتكتب بخط الرقعة (Aref Ruqaa) وده نفس خط الإيد اليومي، والنص بيتظبط من اليمين للشمال لوحده. الإنجليزي والعربي ممكن يكونوا في نفس الصفحة.',
      'hint.offline': 'الموقع شغال كله في المتصفح، مفيش سيرفر ولا حساب، ومفيش حاجة بتترفع.',
      'link.licenses': 'تراخيص الخطوط',
      'paper.plain': 'سادة', 'paper.ruled': 'مسطر', 'paper.squared': 'مربعات',
      'paper.dotted': 'نقط', 'paper.notebook': 'كراسة', 'paper.pad': 'بلوك أصفر',
      'align.auto': 'تلقائي', 'align.right': 'يمين', 'align.left': 'شمال',
      'align.center': 'وسط', 'align.justify': 'ضبط',
      'page.count': '{n} صفحة', 'page.count1': 'صفحة واحدة',
      'status.rendering': 'بيترسم…', 'status.ready': '',
      'toast.pdf': 'الـ PDF اتحمّل', 'toast.png': 'الصورة اتحمّلت', 'toast.zip': 'الملف اتحمّل',
      'toast.fontOk': 'الخط اتحمّل، اختاره من قايمة الخط',
      'toast.fontErr': 'الملف مش خط صالح',
      'toast.busy': 'استنى شوية…',
      'toast.pngFirst': 'الصورة دي أول صفحة بس، لو عايز الكل نزّل ZIP'
    },
    en: {
      'app.title': 'Turn your text into handwriting',
      'app.sub': 'Type or paste text, pick a hand, ink and paper, then download the page as an image or PDF.',
      'btn.pdf': 'Download PDF', 'btn.png': 'PNG image', 'btn.zip': 'All pages',
      'btn.sampleAr': 'Arabic sample', 'btn.sampleEn': 'English sample', 'btn.clear': 'Clear',
      'btn.shuffle': 'New look, same text',
      'g.text': 'Text', 'g.hand': 'Handwriting', 'g.ink': 'Ink', 'g.paper': 'Paper',
      'g.layout': 'Page', 'g.realism': 'Realism',
      'f.title': 'Title (optional)', 'f.body': 'Text',
      'f.arabicHand': 'Arabic hand', 'f.latinHand': 'Latin hand',
      'f.size': 'Letter size', 'f.lineHeight': 'Line spacing', 'f.ownFont': 'Upload your own hand (optional)',
      'f.inkColor': 'Pen colour', 'f.inkFlow': 'Ink flow',
      'f.paperType': 'Paper', 'f.paperTint': 'Paper tint',
      'f.marginLine': 'Margin line', 'f.holes': 'Punch holes', 'f.pageNumbers': 'Page numbers',
      'f.pageSize': 'Page size', 'f.align': 'Alignment',
      'f.marginT': 'Top margin', 'f.marginB': 'Bottom margin',
      'f.marginL': 'Start margin', 'f.marginR': 'End margin',
      'f.slant': 'Slant', 'f.jitter': 'Letter randomness', 'f.wobble': 'Line wobble',
      'hint.chars': 'characters', 'hint.font': 'Your font stays on your device. Nothing is uploaded.',
      'hint.arabic': 'Arabic is set in Aref Ruqaa, a real ruq\'ah hand, and laid out right to left automatically. Arabic and English can share a page.',
      'hint.offline': 'Everything runs in your browser. No server, no account, nothing uploaded.',
      'link.licenses': 'Font licences',
      'paper.plain': 'Plain', 'paper.ruled': 'Ruled', 'paper.squared': 'Squared',
      'paper.dotted': 'Dotted', 'paper.notebook': 'Notebook', 'paper.pad': 'Yellow pad',
      'align.auto': 'Auto', 'align.right': 'Right', 'align.left': 'Left',
      'align.center': 'Centre', 'align.justify': 'Justify',
      'page.count': '{n} pages', 'page.count1': '1 page',
      'status.rendering': 'rendering…', 'status.ready': '',
      'toast.pdf': 'PDF downloaded', 'toast.png': 'Image downloaded', 'toast.zip': 'Download ready',
      'toast.fontOk': 'Font loaded — pick it in the hand list',
      'toast.fontErr': 'That file is not a valid font',
      'toast.busy': 'One moment…',
      'toast.pngFirst': 'PNG is the first page only — use All pages for the rest'
    }
  };

  function t(k) {
    var d = I18N[state.lang] || I18N.ar;
    return d[k] != null ? d[k] : (I18N.en[k] != null ? I18N.en[k] : k);
  }

  var SAMPLES = {
    ar: 'النهاردة راجعنا القطع الناقص:\n\n(x+2)²/9 + (y−1)²/25 = 1\n\nالمركز C(−2, 1)، المحور الأكبر رأسي طوله 10، والأصغر أفقي طوله 6.\n\nالخطوات اللي مش بغلط فيها:\n1) نرتب حدود x مع بعض وحدود y مع بعض.\n2) ناخد المعامل عامل مشترك.\n3) نكمل المربع (نزوّد ونقص (نص المعامل)²).\n4) نقسم على الطرف الأيمن عشان يبقى = 1.\n\nملحوظة: لو المقامين اتساووا تبقى دايرة مش قطع ناقص.',
    en: 'Revision notes — Saturday 13:00, room A-1-S2\n\n1. Finish the Sudoku report and re-read the complexity section.\n2. The three tables make each digit check O(1), but findEmpty still walks N x N cells on every call.\n3. Agree the work split with the team before the session.\n\nBring the printed draft and a pen.'
  };

  var STORE = 'handwriting.settings.v1';
  var state = Object.assign({}, HW.DEFAULTS, {
    lang: 'ar', dpi: 200, customFonts: [], handLatin: 'Caveat', handArabic: 'Aref Ruqaa'
  });
  state.text = SAMPLES.ar;

  var PAGE_MM = { a4: [210, 297], letter: [215.9, 279.4], a5: [148, 210] };

  /* ---------------- persistence ---------------- */
  function save() {
    try {
      var copy = Object.assign({}, state);
      copy.customFonts = (state.customFonts || []).map(function (f) { return { id: f.id, en: f.en, ar: f.ar, dataUrl: f.dataUrl }; });
      localStorage.setItem(STORE, JSON.stringify(copy));
    } catch (e) { /* quota — keep running in memory */ }
  }
  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return;
      var s = JSON.parse(raw);
      Object.keys(HW.DEFAULTS).forEach(function (k) { if (s[k] !== undefined) state[k] = s[k]; });
      if (s.lang) state.lang = s.lang;
      if (Array.isArray(s.customFonts)) state.customFonts = s.customFonts;
    } catch (e) { }
  }

  /* ---------------- helpers ---------------- */
  var toastEl = $('#toast'), toastTimer = null;
  function toast(msg) {
    if (!msg) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }
  function setStatus(txt) { $('#statusMsg').textContent = txt || ''; }
  function stamp() {
    var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  }
  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  /* ---------------- chips ---------------- */
  function chip(label, value, current, onPick, dot) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'chip';
    b.setAttribute('aria-pressed', String(value === current));
    if (dot) {
      var s = document.createElement('span');
      s.className = 'swatch-dot'; s.style.background = dot;
      b.appendChild(s);
    }
    b.appendChild(document.createTextNode(label));
    b.addEventListener('click', function () { onPick(value); });
    b.dataset.value = value;
    return b;
  }

  function rebuildHandChips() {
    var customs = (state.customFonts || []).map(function (f) {
      return { id: f.id, en: f.en, ar: f.ar };
    });

    var arBox = $('#arabicHands'); arBox.innerHTML = '';
    window.HANDS.arabic.concat(customs).forEach(function (h) {
      arBox.appendChild(chip(state.lang === 'ar' ? h.ar : h.en, h.id, state.handArabic, function (v) {
        state.handArabic = v; rebuildHandChips(); schedule();
      }));
    });

    var laBox = $('#latinHands'); laBox.innerHTML = '';
    window.HANDS.latin.concat(customs).forEach(function (h) {
      laBox.appendChild(chip(state.lang === 'ar' ? h.ar : h.en, h.id, state.handLatin, function (v) {
        state.handLatin = v; rebuildHandChips(); schedule();
      }));
    });
  }

  var PAPERS = ['plain', 'ruled', 'squared', 'dotted', 'notebook', 'pad'];
  var ALIGNS = ['auto', 'right', 'left', 'center', 'justify'];
  var INKS = ['#16224f', '#101418', '#1f4fbf', '#b3261e', '#14683c', '#5b2d8e'];
  var TINTS = ['#ffffff', '#fdfbf3', '#fbf6e7', '#f2f6fb', '#f6f2ea'];

  function buildStaticControls() {
    var pBox = $('#paperTypes'); pBox.innerHTML = '';
    PAPERS.forEach(function (p) {
      pBox.appendChild(chip(t('paper.' + p), p, state.paper, function (v) { state.paper = v; syncAll(); schedule(); }));
    });

    var aBox = $('#aligns'); aBox.innerHTML = '';
    ALIGNS.forEach(function (a) {
      aBox.appendChild(chip(t('align.' + a), a, state.align, function (v) { state.align = v; syncAll(); schedule(); }));
    });

    var iBox = $('#inkSwatches'); iBox.innerHTML = '';
    INKS.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sw'; b.style.background = c;
      b.setAttribute('aria-pressed', String(state.inkColor.toLowerCase() === c));
      b.title = c;
      b.addEventListener('click', function () { state.inkColor = c; syncAll(); schedule(); });
      iBox.appendChild(b);
    });
    var custom = document.createElement('label');
    custom.className = 'sw custom';
    custom.title = 'custom';
    custom.textContent = '+';
    var ci = document.createElement('input');
    ci.type = 'color'; ci.value = state.inkColor;
    ci.addEventListener('input', function () { state.inkColor = ci.value; syncAll(); schedule(); });
    custom.appendChild(ci);
    iBox.appendChild(custom);

    var tBox = $('#tintSwatches'); tBox.innerHTML = '';
    TINTS.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sw'; b.style.background = c;
      b.setAttribute('aria-pressed', String(state.paperTint.toLowerCase() === c));
      b.title = c;
      b.addEventListener('click', function () { state.paperTint = c; syncAll(); schedule(); });
      tBox.appendChild(b);
    });
  }

  /* ---------------- sync UI from state ---------------- */
  function syncAll() {
    rebuildHandChips();
    $$('#paperTypes .chip').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.value === state.paper)); });
    $$('#aligns .chip').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.value === state.align)); });
    $$('#inkSwatches .sw').forEach(function (b) {
      if (b.classList.contains('custom')) return;
      b.setAttribute('aria-pressed', String((b.title || '').toLowerCase() === state.inkColor.toLowerCase()));
    });
    $$('#tintSwatches .sw').forEach(function (b) { b.setAttribute('aria-pressed', String((b.title || '').toLowerCase() === state.paperTint.toLowerCase())); });

    $('#title').value = state.title || '';
    $('#text').value = state.text || '';
    $('#charCount').textContent = (state.text || '').length;
    $('#pageSize').value = state.pageSize;

    ['fontSize', 'lineHeight', 'inkFlow', 'slant', 'jitter', 'wobble', 'marginT', 'marginB', 'marginL', 'marginR'].forEach(function (k) {
      var el = $('#' + k); if (el) el.value = state[k];
      var out = $('#' + k + 'Out'); if (out) out.textContent = fmt(k, state[k]);
    });
    $('#marginLine').checked = !!state.marginLine;
    $('#holes').checked = !!state.holes;
    $('#pageNumbers').checked = !!state.pageNumbers;
  }

  function fmt(k, v) {
    if (k === 'lineHeight') return Number(v).toFixed(2) + '×';
    if (k === 'slant') return Number(v).toFixed(1) + '°';
    if (k === 'fontSize') return Number(v).toFixed(1) + 'pt';
    if (k === 'inkFlow' || k === 'jitter' || k === 'wobble') return Math.round(Number(v) * 100) + '%';
    return Math.round(v) + 'mm';
  }

  /* ---------------- render ---------------- */
  var renderToken = 0, timer = null, lastFit = 0;
  function schedule() {
    save();
    clearTimeout(timer);
    timer = setTimeout(render, 200);
  }

  function fitPxPerMm() {
    var host = $('#pages');
    var pad = 24;
    var avail = Math.max(240, host.clientWidth - pad);
    var pw = (PAGE_MM[state.pageSize] || PAGE_MM.a4)[0];
    var cssPerMm = Math.min(avail / pw, 2.6);
    return cssPerMm;
  }

  async function render() {
    var token = ++renderToken;
    setStatus(t('status.rendering'));
    await HW.ensureFonts(state);
    if (token !== renderToken) return;

    var cssPerMm = fitPxPerMm();
    lastFit = cssPerMm;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var pxPerMm = cssPerMm * dpr;

    var layout = HW.paginate(state);
    var host = $('#pages');
    host.innerHTML = '';
    var pw = layout.pageW;

    for (var i = 0; i < layout.pages.length; i++) {
      var c = HW.renderPage(state, layout, i, pxPerMm);
      c.className = 'page';
      c.style.width = (pw * cssPerMm).toFixed(1) + 'px';
      host.appendChild(c);
      if (token !== renderToken) return;
      if (i % 3 === 2) await new Promise(function (r) { requestAnimationFrame(r); });
    }
    if (token !== renderToken) return;

    var n = layout.pages.length;
    $('#pageInfo').textContent = n === 1 ? t('page.count1') : t('page.count').replace('{n}', n);
    setStatus('');
  }

  /* ---------------- exports ---------------- */
  function busy(on) {
    ['#pdfBtn', '#pngBtn', '#zipBtn'].forEach(function (s) { $(s).disabled = on; });
  }

  async function exportPDF() {
    busy(true); toast(t('toast.busy'));
    try {
      await HW.ensureFonts(state);
      var pxPerMm = state.dpi / 25.4;
      var layout = HW.paginate(state);
      var size = PAGE_MM[state.pageSize] || PAGE_MM.a4;
      var jsPDF = window.jspdf.jsPDF;
      var pdf = new jsPDF({ unit: 'mm', format: [size[0], size[1]], orientation: 'portrait', compress: true });
      for (var i = 0; i < layout.pages.length; i++) {
        if (i) pdf.addPage([size[0], size[1]], 'portrait');
        var c = HW.renderPage(state, layout, i, pxPerMm);
        pdf.addImage(c.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, size[0], size[1], undefined, 'FAST');
      }
      pdf.save('handwriting-' + stamp() + '.pdf');
      toast(t('toast.pdf'));
    } catch (e) {
      console.error(e); toast('PDF error: ' + e.message);
    } finally { busy(false); }
  }

  async function exportPNG() {
    busy(true);
    try {
      await HW.ensureFonts(state);
      var pxPerMm = state.dpi / 25.4;
      var layout = HW.paginate(state);
      var c = HW.renderPage(state, layout, 0, pxPerMm);
      c.toBlob(function (b) {
        download(b, 'handwriting-' + stamp() + '-p1.png');
        toast(layout.pages.length > 1 ? t('toast.pngFirst') : t('toast.png'));
        busy(false);
      }, 'image/png');
    } catch (e) { console.error(e); toast('PNG error: ' + e.message); busy(false); }
  }

  async function exportZIP() {
    busy(true); toast(t('toast.busy'));
    try {
      await HW.ensureFonts(state);
      var pxPerMm = state.dpi / 25.4;
      var layout = HW.paginate(state);
      var zip = new window.JSZip();
      var folder = zip.folder('handwriting-' + stamp());
      for (var i = 0; i < layout.pages.length; i++) {
        var c = HW.renderPage(state, layout, i, pxPerMm);
        var data = c.toDataURL('image/png').split(',')[1];
        folder.file('page-' + (i + 1) + '.png', data, { base64: true });
      }
      var blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      download(blob, 'handwriting-' + stamp() + '.zip');
      toast(t('toast.zip'));
    } catch (e) { console.error(e); toast('ZIP error: ' + e.message); }
    finally { busy(false); }
  }

  /* ---------------- language ---------------- */
  function applyLang() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    $$('[data-i18n]').forEach(function (el) {
      var k = el.dataset.i18n, v = I18N[state.lang][k];
      if (v != null) el.textContent = v;
    });
    $('#langBtn').textContent = state.lang === 'ar' ? 'EN' : 'ع';
    buildStaticControls();
    syncAll();
    render();
  }

  /* ---------------- events ---------------- */
  function bind() {
    $('#text').addEventListener('input', function (e) { state.text = e.target.value; $('#charCount').textContent = state.text.length; schedule(); });
    $('#title').addEventListener('input', function (e) { state.title = e.target.value; schedule(); });

    ['fontSize', 'lineHeight', 'inkFlow', 'slant', 'jitter', 'wobble', 'marginT', 'marginB', 'marginL', 'marginR'].forEach(function (k) {
      var el = $('#' + k);
      el.addEventListener('input', function (e) {
        state[k] = parseFloat(e.target.value);
        var out = $('#' + k + 'Out'); if (out) out.textContent = fmt(k, state[k]);
        schedule();
      });
    });

    $('#pageSize').addEventListener('change', function (e) { state.pageSize = e.target.value; schedule(); });
    $('#marginLine').addEventListener('change', function (e) { state.marginLine = e.target.checked; schedule(); });
    $('#holes').addEventListener('change', function (e) { state.holes = e.target.checked; schedule(); });
    $('#pageNumbers').addEventListener('change', function (e) { state.pageNumbers = e.target.checked; schedule(); });

    $('#sampleAr').addEventListener('click', function () { state.text = SAMPLES.ar; state.title = ''; syncAll(); schedule(); });
    $('#sampleEn').addEventListener('click', function () { state.text = SAMPLES.en; state.title = ''; syncAll(); schedule(); });
    $('#clearBtn').addEventListener('click', function () { state.text = ''; state.title = ''; syncAll(); schedule(); });
    $('#shuffleBtn').addEventListener('click', function () { state.seed = Math.floor(Math.random() * 1e9); save(); render(); });

    $('#pdfBtn').addEventListener('click', exportPDF);
    $('#pngBtn').addEventListener('click', exportPNG);
    $('#zipBtn').addEventListener('click', exportZIP);

    $('#langBtn').addEventListener('click', function () {
      state.lang = state.lang === 'ar' ? 'en' : 'ar';
      save(); applyLang();
    });

    $('#fontFile').addEventListener('change', async function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        var dataUrl = await new Promise(function (res, rej) {
          var fr = new FileReader();
          fr.onload = function () { res(fr.result); };
          fr.onerror = rej;
          fr.readAsDataURL(f);
        });
        var id = 'Own hand ' + ((state.customFonts || []).length + 1);
        var face = new FontFace(id, 'url(' + dataUrl + ')');
        await face.load();
        document.fonts.add(face);
        state.customFonts = (state.customFonts || []).concat([{ id: id, en: f.name.replace(/\.[^.]+$/, ''), ar: f.name.replace(/\.[^.]+$/, ''), dataUrl: dataUrl }]);
        state.handLatin = id;
        save(); syncAll(); schedule();
        toast(t('toast.fontOk'));
      } catch (err) {
        console.error(err); toast(t('toast.fontErr'));
      }
    });

    var ro = new ResizeObserver(function () {
      var fit = fitPxPerMm();
      if (Math.abs(fit - lastFit) / (lastFit || 1) > 0.03) { clearTimeout(timer); timer = setTimeout(render, 150); }
    });
    ro.observe($('#pages'));
  }

  /* ---------------- boot ---------------- */
  async function restoreCustomFonts() {
    var list = state.customFonts || [];
    for (var i = 0; i < list.length; i++) {
      try {
        var face = new FontFace(list[i].id, 'url(' + list[i].dataUrl + ')');
        await face.load();
        document.fonts.add(face);
      } catch (e) { }
    }
  }

  async function boot() {
    load();
    await restoreCustomFonts();
    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (e) { } }
    buildStaticControls();
    syncAll();
    bind();
    applyLang();
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
