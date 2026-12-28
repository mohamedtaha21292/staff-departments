/* ملف الزملاء — الأقسام
   شاشة دخول بأيقونة لكل قسم + باسورد خاص لكل قسم + لوحة إدارة لصاحب الملف.
   تصميم وتطوير: محمد طه · جميع الحقوق محفوظة */
(function () {
  'use strict';

  var DK = 'deptapp_depts_v1';   /* الأقسام: الاسم والأيقونة والباسورد المشفّر */
  var AK = 'deptapp_admin_v1';   /* باسورد الإدارة المشفّر */
  var SK = 'deptapp_session';
  var SRCDATA = 'endo_sys_v4';   /* بيانات ملف الزملاء الأصلي — تُقرأ فقط عند الاستيراد */

  var DEPS = { list: [] }, ADM = false, SESS = {}, CUR = null, BASE = null, NEWICON = '🏥', NEWIMG = '';

  function byId(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function iconHTML(d) {
    if (d && d.img) return '<img class="dpimg" src="' + d.img + '" alt="">';
    return '<span class="dpi">' + E((d && d.icon) || '🏥') + '</span>';
  }
  function find(id) { for (var i = 0; i < DEPS.list.length; i++) if (DEPS.list[i].id === id) return DEPS.list[i]; return null; }

  var CSS = ''
    + '.dgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:6px}'
    + '.dpc{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;padding:18px 8px 14px;border:1px solid var(--bd);background:var(--card);border-radius:16px;font:inherit;color:var(--tx);box-shadow:var(--sh);cursor:pointer}'
    + '.dpc .dpi{font-size:32px;line-height:1}'
    + '.dpc .dpn{font-size:14px;font-weight:700;text-align:center}'
    + '.dpc .dpl{font-size:11px;color:var(--mut)}'
    + '.adm{position:fixed;inset:0;z-index:70;background:var(--bg);color:var(--tx);overflow:auto;padding:calc(16px + env(safe-area-inset-top,0px)) 14px 40px;direction:rtl}'
    + '.adm .wrap{max-width:560px;margin:0 auto}'
    + '.admh{display:flex;align-items:center;gap:10px;margin-bottom:12px}'
    + '.admh b{flex:1;font-size:17px}'
    + '.drow{display:flex;align-items:center;gap:6px;padding:10px 0;border-top:1px solid var(--bd)}'
    + '.drow:first-child{border-top:0}'
    + '.drow .di{font-size:22px;flex:none;width:28px;text-align:center}'
    + '.drow .dn{flex:1;min-width:0}'
    + '.drow .dn b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.drow .dn span{font-size:12px;color:var(--mut)}'
    + '.drow .mini{flex:none;padding:8px 9px}'
    + '.ico{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}'
    + '.ico button{width:46px;height:46px;font-size:22px;border-radius:12px;border:1px solid var(--bd);background:var(--bg);cursor:pointer}'
    + '.ico button.on{border:2px solid var(--pri);background:var(--card)}'
    + '.err{color:var(--bad);font-size:13px;margin-top:8px}'
    + '.hint{color:var(--mut);font-size:12px;line-height:1.6}'
    + '.dpc{cursor:pointer}'
    + '.dpimg{width:56px;height:56px;border-radius:14px;object-fit:cover;border:1px solid var(--bd)}'
    + '.drimg{width:26px;height:26px;border-radius:8px;object-fit:cover}'
    + '.prev{display:flex;align-items:center;gap:8px;margin-top:8px}'
    + '.prev img{width:56px;height:56px;border-radius:14px;object-fit:cover;border:1px solid var(--bd)}'
    + 'input[type=file]{font-size:13px;padding:9px}'
    + '.cvh .ar-t{letter-spacing:0;direction:rtl}'
    + '.cvh .ct.ar-t{font-size:33px}'
    + '.cvh .sp.ar-t{font-size:19px;color:var(--pri)}';

  function css() {
    if (byId('dpcss')) return;
    var s = document.createElement('style'); s.id = 'dpcss'; s.textContent = CSS; document.head.appendChild(s);
  }

  /* ---------- تخزين ---------- */
  function loadD() {
    var o = null;
    try { o = JSON.parse(localStorage.getItem(DK) || 'null'); } catch (e) { o = null; }
    if (o && Array.isArray(o.list)) DEPS = o; else DEPS = { list: [] };
  }
  function saveD() { try { localStorage.setItem(DK, JSON.stringify(DEPS)); } catch (e) { } }
  function dk(id) { return 'deptapp_d_' + id; }
  function readData(id) {
    try { var o = JSON.parse(localStorage.getItem(dk(id)) || 'null'); if (o && Array.isArray(o.staff)) return o; } catch (e) { }
    return null;
  }
  function countOf(id) { var o = readData(id); return o ? o.staff.length : 0; }

  async function hsh(v) {
    var s = 'dpt|' + String(v || '');
    try {
      var b = new TextEncoder().encode(s);
      var h = await crypto.subtle.digest('SHA-256', b);
      var a = new Uint8Array(h), out = '';
      for (var i = 0; i < a.length; i++) out += ('0' + a[i].toString(16)).slice(-2);
      return out;
    } catch (e) { return 'h' + hp(s); }
  }

  /* ---------- بيانات الأقسام ---------- */
  function blank() {
    var o = BASE ? JSON.parse(JSON.stringify(BASE)) : { staff: [], att: [], ev: [], notes: [] };
    o.staff = []; o.trStaff = []; o.att = []; o.ev = []; o.notes = [];
    return o;
  }
  function noStaff(src) {
    var o = JSON.parse(JSON.stringify(src));
    o.staff = []; o.trStaff = []; o.att = []; o.ev = []; o.notes = [];
    return o;
  }

  function setHead(d) {
    try { var e = document.querySelector('#shell .hd .dp'); if (e) e.textContent = d.name; } catch (x) { }
  }

  function openDept(d) {
    K = dk(d.id);
    var o = readData(d.id);
    if (!o) { o = blank(); try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) { } }
    S = o;
    if (!S.notes) S.notes = [];
    if (!S.pts && BASE && BASE.pts) S.pts = BASE.pts.slice();
    if (!S.enc && BASE && BASE.enc) S.enc = BASE.enc.slice();
    try { lastJ = localStorage.getItem(K); } catch (e) { lastJ = null; }
    SESS = {}; CUR = d; SESS[d.id] = true;
    try { window.__deptName = d.name || ''; } catch (e) { }
    entered = false; cur = null; pf = null; rp = null; tab = 'day';
    setHead(d);
    try { sessionStorage.setItem(SK, d.id); } catch (e) { }
    closeAdm();
    enter();
    try { cloudOpen(d, cloud.lastPw); } catch (e) { }
  }

  /* ---------- شاشة الدخول ---------- */
  function dCover() {
    var curId = CUR ? CUR.id : '';
    var cards = DEPS.list.map(function (d) {
      return '<div class="dpc" role="button" tabindex="0" onclick="__dPick(\'' + d.id + '\')">'
        + iconHTML(d)
        + '<span class="dpn">' + E(d.name) + '</span>'
        + '<span class="dpl">🔒 باسورد</span></div>';
    }).join('');
    var b = byId('cvb'); if (!b) return;
    b.innerHTML = '<div class="card" style="margin-top:14px">'
      + '<div class="q" style="margin-top:0">اختر القسم</div>'
      + '<div class="sub" style="margin-bottom:10px">كل قسم بباسورده الخاص</div>'
      + '<div class="dgrid">' + (cards || '<div class="empty" style="grid-column:1/-1">مفيش أقسام بعد.<br>ادخل ⚙️ الإدارة وأضف قسم.</div>') + '</div>'
      + '<button class="mini" style="margin-top:14px;width:100%" onclick="__dAdmin()">⚙️ الإدارة</button>'
      + '</div><div id="dpp"></div>';
  }

  function setCoverHead() {
    try {
      var c = document.querySelector('#cv .cvh');
      if (c) c.innerHTML = '<div class="ct ar-t">أقسام المستشفى</div><div class="sp ar-t">Staff Profile</div><div class="cs">مستشفى العربي · كل قسم بباسورده الخاص</div>';
    } catch (e) { }
  }

  window.__dPick = function (id) {
    var d = find(id); if (!d) return;
    lockNow(); /* القسم يقفل أول ما تسيبه — الباسورد كل مرة */
    var box = byId('dpp'); if (!box) return;
    box.innerHTML = '<div class="card" style="margin-top:12px">'
      + '<div class="q" style="margin-top:0">' + E(d.icon || '🏥') + ' ' + E(d.name) + '</div>'
      + '<div class="sub" style="margin-bottom:8px">اكتب باسورد القسم</div>'
      + '<input id="dpw" type="password" autocomplete="off" placeholder="الباسورد">'
      + '<div id="dpe" class="err"></div>'
      + '<div class="row" style="margin-top:10px">'
      + '<button class="btn" onclick="__dTry(\'' + id + '\')">دخول</button>'
      + '<button class="btn gh" onclick="document.getElementById(\'dpp\').innerHTML=\'\'">إلغاء</button></div></div>';
    var inp = byId('dpw');
    if (inp) { inp.focus(); inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') window.__dTry(id); }); }
  };

  window.__dTry = async function (id) {
    var d = find(id); if (!d) return;
    var el = byId('dpw'), er = byId('dpe');
    var v = el ? el.value : '';
    if (!d.hash) { if (er) er.textContent = 'القسم ده لسه ملهوش باسورد — حدده من ⚙️ الإدارة'; return; }
    var h = await hsh(v);
    if (h !== d.hash) { if (er) er.textContent = 'الباسورد غلط'; if (el) { el.value = ''; el.focus(); } return; }
    cloud.lastPw = v;
    openDept(d);
  };

  /* ---------- الإدارة ---------- */
  function admHost() {
    var e = byId('adm');
    if (!e) { e = document.createElement('div'); e.id = 'adm'; e.className = 'adm'; document.body.appendChild(e); }
    return e;
  }
  function closeAdm() { var e = byId('adm'); if (e) e.remove(); ADM = false; try { if (typeof entered !== 'undefined' && !entered) dCover(); } catch (x) { } }
  window.__dAdmClose = closeAdm;

  window.__dAdmin = function () {
    loadD();
    if (!localStorage.getItem(AK)) admSetup(); else admAsk();
  };

  function admSetup() {
    admHost().innerHTML = '<div class="wrap">'
      + '<div class="admh"><b>⚙️ الإدارة — أول مرة</b><button class="mini" onclick="__dAdmClose()">✕</button></div>'
      + '<div class="card"><div class="sub" style="margin-bottom:8px">اعمل باسورد الإدارة. بيه تضيف الأقسام وتحدد باسورد كل قسم وتغيّره.</div>'
      + '<input id="ap1" type="password" autocomplete="off" placeholder="باسورد الإدارة">'
      + '<input id="ap2" type="password" autocomplete="off" placeholder="تأكيد الباسورد" style="margin-top:8px">'
      + '<div id="aerr" class="err"></div>'
      + '<button class="btn" style="margin-top:10px" onclick="__dAdmSet()">حفظ</button>'
      + '<div class="hint" style="margin-top:10px">الباسورد محفوظ على جهازك مشفّر، ومش بيطلع في الصفحة. لو نسيته مفيش استرجاع — بس تقدر تمسح بيانات التطبيق من المتصفح وتبدأ من جديد.</div></div></div>';
    var i = byId('ap1'); if (i) i.focus();
  }

  window.__dAdmSet = async function () {
    var a = (byId('ap1') || {}).value || '', b = (byId('ap2') || {}).value || '';
    var er = byId('aerr');
    if (a.length < 4) { if (er) er.textContent = 'الباسورد لازم ٤ حروف على الأقل'; return; }
    if (a !== b) { if (er) er.textContent = 'الباسوردين مش زي بعض'; return; }
    localStorage.setItem(AK, await hsh(a));
    ADM = true; admPanel();
  };

  function admAsk() {
    admHost().innerHTML = '<div class="wrap">'
      + '<div class="admh"><b>⚙️ الإدارة</b><button class="mini" onclick="__dAdmClose()">✕</button></div>'
      + '<div class="card"><div class="sub" style="margin-bottom:8px">باسورد الإدارة</div>'
      + '<input id="apw" type="password" autocomplete="off" placeholder="الباسورد">'
      + '<div id="aerr" class="err"></div>'
      + '<button class="btn" style="margin-top:10px" onclick="__dAdmGo()">دخول</button></div></div>';
    var i = byId('apw');
    if (i) { i.focus(); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') window.__dAdmGo(); }); }
  }

  window.__dAdmGo = async function () {
    var h = localStorage.getItem(AK) || '';
    var v = (byId('apw') || {}).value || '';
    var got = await hsh(v);
    if (got !== h) { var er = byId('aerr'); if (er) er.textContent = 'الباسورد غلط'; return; }
    ADM = true; admPanel();
  };

  window.__dAdmBack = function () { admPanel(); };

  function afterAdm() { admPanel(); }

  var ICONS = ['🔬', '🏥', '💉', '🛏️', '🫀', '🩺', '🔪', '🧪', '🩻', '🚑', '👨‍⚕️', '👩‍⚕️', '📋', '🧼', '🩸', '⚗️'];

  function admPanel() {
    ADM = true;
    var rows = DEPS.list.map(function (d) {
      return '<div class="drow"><div class="di">' + (d.img ? '<img class="drimg" src="' + d.img + '" alt="">' : E(d.icon || '🏥')) + '</div>'
        + '<div class="dn"><b>' + E(d.name) + '</b><span>' + countOf(d.id) + ' زميل · ' + (d.hash ? 'باسورد محدد ✓' : '⚠️ مفيش باسورد') + '</span></div>'
        + '<button class="mini" onclick="__dAdmEnter(\'' + d.id + '\')">دخول</button>'
        + '<button class="mini" onclick="__dEdit(\'' + d.id + '\')">✏️</button>'
        + '<button class="mini" style="color:var(--bad)" onclick="__dDel(\'' + d.id + '\')">🗑️</button></div>';
    }).join('');

    var opts = DEPS.list.map(function (d) { return '<option value="' + d.id + '">' + E(d.name) + '</option>'; }).join('');
    var ico = ICONS.map(function (e) {
      return '<button type="button" class="' + (e === NEWICON ? 'on' : '') + '" onclick="__dIco(this)">' + e + '</button>';
    }).join('');

    admHost().innerHTML = '<div class="wrap">'
      + '<div class="admh"><b>⚙️ إدارة الأقسام</b><button class="mini" onclick="__dAdmClose()">✕</button></div>'

      + '<div class="card"><div class="q" style="margin-top:0">الأقسام (' + DEPS.list.length + ')</div>'
      + (rows || '<div class="empty">مفيش أقسام — ضيف أول قسم من تحت</div>')
      + '<button class="mini" style="margin-top:10px;width:100%" onclick="__dPwAdminScreen()">🔑 تغيير باسورد الإدارة</button></div>'

      + '<div class="card"><div class="q" style="margin-top:0">➕ قسم جديد</div>'
      + '<input id="ndn" placeholder="اسم القسم (مثال: العمليات)">'
      + '<div class="sub" style="margin:10px 0 0">الأيقونة</div><div class="ico" id="nico">' + ico + '</div>'
      + '<input id="ndemo" placeholder="أو اكتب إيموجي من عندك (مثال: 🫘)" style="margin-top:8px" oninput="__dTypeIco(\'new\',this.value)">'
      + '<input id="ndimg" type="file" accept="image/*" style="margin-top:8px" onchange="__dPickImg(\'new\',this)">'
      + '<div id="ndprev" class="prev"><span class="hint">أو اختار صورة من جهازك تبقى أيقونة القسم</span></div>'
      + '<input id="ndp" type="password" autocomplete="off" placeholder="باسورد القسم" style="margin-top:10px">'
      + '<div class="sub" style="margin:10px 0 4px">المحتوى</div>'
      + '<select id="ndc"><option value="">قسم فاضي</option>' + opts + '</select>'
      + '<div class="hint" style="margin-top:6px">لو اخترت قسم موجود، هياخد نفس الجمل الجاهزة والإعدادات بدون الأسماء.</div>'
      + '<div id="aderr" class="err"></div>'
      + '<button class="btn" style="margin-top:10px" onclick="__dAdd()">إضافة القسم</button></div>'

      + '<div class="sub" style="text-align:center;margin:10px 0 4px;opacity:.75">إصدار التطبيق: ' + (window.APPVER || '—') + '</div>'

      + '<div class="card"><div class="q" style="margin-top:0">📥 استيراد من ملف الزملاء الحالي</div>'
      + '<div class="hint">بينسخ الزملاء والحضور والتقييمات والملاحظات من تطبيق Staff Profile اللي على الجهاز ده، جوه القسم اللي تختاره. الأصل مش بيتغيّر.</div>'
      + '<select id="imd" style="margin-top:8px"><option value="">اختار القسم</option>' + opts + '</select>'
      + '<div id="ierr" class="err"></div>'
      + '<button class="btn gh" style="margin-top:10px" onclick="__dImport()">استيراد</button></div>'

      + '</div>';
  }

  window.__dIco = function (el) {
    NEWICON = el.textContent; NEWIMG = ''; prevBox('new');
    var p = byId('nico');
    if (p) for (var i = 0; i < p.children.length; i++) p.children[i].className = (p.children[i] === el ? 'on' : '');
  };

  window.__dAdd = async function () {
    var n = ((byId('ndn') || {}).value || '').trim();
    var pw = (byId('ndp') || {}).value || '';
    var cp = (byId('ndc') || {}).value || '';
    var er = byId('aderr');
    if (!n) { if (er) er.textContent = 'اكتب اسم القسم'; return; }
    if (pw.length < 3) { if (er) er.textContent = 'باسورد القسم لازم ٣ حروف على الأقل'; return; }
    var id = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    var d = { id: id, name: n, icon: NEWICON || '🏥', img: NEWIMG || '', hash: await hsh(pw) };
    DEPS.list.push(d); saveD();
    var src = cp ? readData(cp) : null;
    var data = src ? noStaff(src) : blank();
    try { localStorage.setItem(dk(id), JSON.stringify(data)); } catch (e) { }
    NEWICON = '🏥'; NEWIMG = '';
    try { cloudPushRegistry(); } catch (e) { }
    toast('✓ تم إضافة ' + n);
    admPanel();
  };

  window.__dAdmEnter = function (id) {
    var d = find(id); if (!d) return;
    SESS[id] = true;
    openDept(d);
  };

  var EDITICON = '🏥', EDITIMG = '';

  window.__dEditIco = function (el) {
    EDITICON = el.textContent; EDITIMG = ''; prevBox('edit');
    var p = byId('eico');
    if (p) for (var i = 0; i < p.children.length; i++) p.children[i].className = (p.children[i] === el ? 'on' : '');
  };

  function shrink(file, cb) {
    try {
      var fr = new FileReader();
      fr.onload = function () {
        var im = new Image();
        im.onload = function () {
          var s = Math.min(1, 200 / Math.max(im.width, im.height));
          var w = Math.max(1, Math.round(im.width * s)), h = Math.max(1, Math.round(im.height * s));
          var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(im, 0, 0, w, h);
          cb(cv.toDataURL('image/jpeg', 0.82));
        };
        im.onerror = function () { cb(null); };
        im.src = fr.result;
      };
      fr.onerror = function () { cb(null); };
      fr.readAsDataURL(file);
    } catch (e) { cb(null); }
  }

  function prevBox(kind) {
    var box = byId(kind === 'new' ? 'ndprev' : 'edprev'); if (!box) return;
    var img = kind === 'new' ? NEWIMG : EDITIMG;
    var emo = kind === 'new' ? NEWICON : EDITICON;
    box.innerHTML = img
      ? '<img src="' + img + '" alt=""><span class="hint">هتظهر كأيقونة القسم</span>'
      : '<span class="hint">الأيقونة الحالية: ' + E(emo) + '</span>';
  }

  window.__dTypeIco = function (kind, v) {
    v = String(v || '').trim(); if (!v) return;
    if (kind === 'new') { NEWICON = v; NEWIMG = ''; } else { EDITICON = v; EDITIMG = ''; }
    prevBox(kind);
  };

  window.__dPickImg = function (kind, inp) {
    var f = inp && inp.files && inp.files[0]; if (!f) return;
    shrink(f, function (url) {
      if (!url) { toast('⚠️ مش قادر أقرا الصورة'); return; }
      if (kind === 'new') NEWIMG = url; else EDITIMG = url;
      prevBox(kind);
      toast('✓ الصورة اتحولت لأيقونة');
    });
  };

  window.__dEdit = function (id) {
    var d = find(id); if (!d) return;
    EDITICON = d.icon || '🏥'; EDITIMG = d.img || '';
    var ico = ICONS.map(function (e) {
      return '<button type="button" class="' + (e === EDITICON ? 'on' : '') + '" onclick="__dEditIco(this)">' + e + '</button>';
    }).join('');
    admHost().innerHTML = '<div class="wrap">'
      + '<div class="admh"><b>' + (d.img ? '🖼️' : E(d.icon || '')) + ' تعديل ' + E(d.name) + '</b><button class="mini" onclick="__dAdmBack()">✕</button></div>'
      + '<div class="card">'
      + '<div class="q" style="margin-top:0">اسم القسم</div>'
      + '<input id="edn" value="' + E(d.name) + '">'
      + '<div class="sub" style="margin:10px 0 0">الأيقونة</div><div class="ico" id="eico">' + ico + '</div>'
      + '<input id="edemo" placeholder="أو اكتب إيموجي من عندك" style="margin-top:8px" oninput="__dTypeIco(\'edit\',this.value)">'
      + '<input id="eimg" type="file" accept="image/*" style="margin-top:8px" onchange="__dPickImg(\'edit\',this)">'
      + '<div id="edprev" class="prev"></div>'
      + '<div class="q">باسورد القسم</div><div class="hint">انت اللي بتديه للناس. سيبه فاضي لو مش عايز تغيّره.</div>'
      + '<input id="edp" type="password" autocomplete="off" placeholder="باسورد جديد" style="margin-top:6px">'
      + '<input id="edp2" type="password" autocomplete="off" placeholder="تأكيد الباسورد" style="margin-top:8px">'
      + '<div id="ederr" class="err"></div>'
      + '<button class="btn" style="margin-top:10px" onclick="__dSaveEdit(\'' + id + '\')">حفظ التعديل</button>'
      + '<button class="mini" style="margin-top:10px;width:100%;color:var(--bad)" onclick="__dDel(\'' + id + '\')">🗑️ حذف القسم وكل بياناته</button>'
      + '</div></div>';
    var i = byId('edn'); if (i) i.focus();
    prevBox('edit');
  };

  window.__dSaveEdit = async function (id) {
    var d = find(id); if (!d) return;
    var n = ((byId('edn') || {}).value || '').trim();
    var a = (byId('edp') || {}).value || '', b = (byId('edp2') || {}).value || '';
    var er = byId('ederr');
    if (!n) { if (er) er.textContent = 'اكتب اسم القسم'; return; }
    if (a || b) {
      if (a.length < 3) { if (er) er.textContent = 'الباسورد لازم ٣ حروف على الأقل'; return; }
      if (a !== b) { if (er) er.textContent = 'الباسوردين مش زي بعض'; return; }
    }
    d.name = n; d.icon = EDITICON || '🏥'; d.img = EDITIMG || '';
    if (a) { d.hash = await hsh(a); delete SESS[id]; }
    saveD();
    try { cloudPushRegistry(); } catch (e) { }
    if (CUR && CUR.id === id) setHead(d);
    toast('✓ تم حفظ ' + n);
    admPanel();
  };

  window.__dPwAdminScreen = function () {
    admHost().innerHTML = '<div class="wrap">'
      + '<div class="admh"><b>🔑 باسورد الإدارة</b><button class="mini" onclick="__dAdmBack()">✕</button></div>'
      + '<div class="card"><div class="sub" style="margin-bottom:8px">باسورد الإدارة الجديد</div>'
      + '<input id="mp1" type="password" autocomplete="off" placeholder="الباسورد الجديد">'
      + '<input id="mp2" type="password" autocomplete="off" placeholder="تأكيد الباسورد" style="margin-top:8px">'
      + '<div id="mperr" class="err"></div>'
      + '<button class="btn" style="margin-top:10px" onclick="__dSetAdminPw()">حفظ</button></div></div>';
    var i = byId('mp1'); if (i) i.focus();
  };

  window.__dSetAdminPw = async function () {
    var a = (byId('mp1') || {}).value || '', b = (byId('mp2') || {}).value || '';
    var er = byId('mperr');
    if (a.length < 4) { if (er) er.textContent = 'الباسورد لازم ٤ حروف على الأقل'; return; }
    if (a !== b) { if (er) er.textContent = 'الباسوردين مش زي بعض'; return; }
    localStorage.setItem(AK, await hsh(a));
    toast('✓ اتغيّر باسورد الإدارة');
    admPanel();
  };

  window.__dDel = function (id) {
    var d = find(id); if (!d) return;
    ask('حذف قسم ' + d.name + ' وكل بياناته (الزملاء والحضور والتقييمات)؟', function () {
      DEPS.list = DEPS.list.filter(function (x) { return x.id !== id; });
      saveD();
      try { localStorage.removeItem(dk(id)); } catch (e) { }
      delete SESS[id];
      if (CUR && CUR.id === id) CUR = null;
      addRm(id);
      try { if (CLOUD_CFG && cloud.db) { deptRef(id).delete().catch(function () { }); } } catch (e) { }
      try { cloudPushRegistry(); } catch (e) { }
      toast('✓ اتحذف ' + d.name);
      admPanel();
    });
  };

  window.__dImport = function () {
    var target = (byId('imd') || {}).value || '';
    var er = byId('ierr');
    if (!target) { if (er) er.textContent = 'اختار القسم الأول'; return; }
    var o = null;
    try { o = JSON.parse(localStorage.getItem(SRCDATA) || 'null'); } catch (e) { o = null; }
    if (!o || !Array.isArray(o.staff) || !o.staff.length) { if (er) er.textContent = 'مفيش بيانات ملف الزملاء على الجهاز ده'; return; }
    var d = find(target);
    ask('استيراد ' + o.staff.length + ' زميل جوه ' + (d ? d.name : 'القسم') + '؟ ده بيستبدل بيانات القسم الحالية.', function () {
      try { localStorage.setItem(dk(target), JSON.stringify(o)); } catch (e) { }
      toast('✓ تم استيراد ' + o.staff.length + ' زميل');
      admPanel();
    });
  };

  /* ---------- الإقلاع ---------- */
  /* ---- إرجاع تبويب «الرسالة» (Daily Team Message) وكارتة في الرئيسية ---- */
  function patchTabs() {
    try {
      if (typeof TABS !== 'undefined' && TABS && !TABS.some(function (t) { return t[0] === 'tm'; })) {
        TABS.push(['tm', '📨 الرسالة']);
      }
    } catch (e) { }
  }

  function patchHome() {
    try {
      if (typeof entered === 'undefined' || !entered) return;
      if (typeof tab === 'undefined' || tab !== 'day') return;
      if (typeof cur !== 'undefined' && cur) return;
      var app = byId('app'); if (!app || byId('tmb')) return;
      var d = document.createElement('div');
      d.id = 'tmb'; d.className = 'card';
      d.style.cssText = 'cursor:pointer;display:flex;align-items:center;gap:10px';
      d.innerHTML = '<span style="font-size:30px">📨</span><div style="flex:1"><b>Daily Team Message</b>'
        + '<div class="sub">جهّز رسالة اليوم وشاركها مع جروب الزملاء</div></div><span class="ar2">‹</span>';
      d.onclick = function () { try { tab = 'tm'; render(); window.scrollTo(0, 0); } catch (e) { } };
      app.insertBefore(d, app.firstChild);
    } catch (e) { }
  }


  /* ================= مزامنة سحابية مشفّرة (مشروع Firebase منفصل) ================= */
  var CLOUD_CFG = {
    apiKey: 'AIzaSyC8rCt8rxbhpb6Jm_0LdgSaFRechTsiHGs',
    authDomain: 'departments-app-474ba.firebaseapp.com',
    projectId: 'departments-app-474ba',
    storageBucket: 'departments-app-474ba.firebasestorage.app',
    messagingSenderId: '524775111354',
    appId: '1:524775111354:web:e5a37f22747d01ee366083'
  };
  var cloud = { db: null, key: null, id: null, ready: null, timer: null, lastPw: '' };

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var sc = document.createElement('script');
      sc.src = src; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc);
    });
  }

  function cloudInit() {
    if (!CLOUD_CFG) return Promise.reject(new Error('no-cloud'));
    if (cloud.ready) return cloud.ready;
    var base = 'https://www.gstatic.com/firebasejs/10.12.0/';
    cloud.ready = loadScript(base + 'firebase-app-compat.js')
      .then(function () { return loadScript(base + 'firebase-auth-compat.js'); })
      .then(function () { return loadScript(base + 'firebase-firestore-compat.js'); })
      .then(function () {
        if (!firebase.apps.length) firebase.initializeApp(CLOUD_CFG);
        cloud.db = firebase.firestore();
        return firebase.auth().signInAnonymously();
      })
      .then(function () { return cloud.db; });
    return cloud.ready;
  }

  function b64(buf) { var a = new Uint8Array(buf), out = ''; for (var i = 0; i < a.length; i++) out += String.fromCharCode(a[i]); return btoa(out); }
  function ub64(str) { var b = atob(str), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function newSalt() { return b64(crypto.getRandomValues(new Uint8Array(16))); }

  async function deriveKey(pw, salt) {
    var base = await crypto.subtle.importKey('raw', new TextEncoder().encode('dpt|' + pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: ub64(salt), iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  async function seal(key, obj) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(JSON.stringify(obj)));
    return { iv: b64(iv), ct: b64(ct) };
  }

  async function unseal(key, box) {
    var pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(box.iv) }, key, ub64(box.ct));
    return JSON.parse(new TextDecoder().decode(pt));
  }

  /* الأقسام الممسوحة: تُسجَّل عشان متترجعش من جهاز تاني */
  function rmList() { try { var a = JSON.parse(localStorage.getItem('deptapp_removed_v1') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function setRm(a) { try { localStorage.setItem('deptapp_removed_v1', JSON.stringify(a)); } catch (e) { } }
  function addRm(id) { var a = rmList(); if (a.indexOf(String(id)) < 0) { a.push(String(id)); setRm(a); } }
  function purgeRm(list) {
    var rm = rmList(); var hit = [];
    (list || []).forEach(function (x) { if (rm.indexOf(String(x)) < 0) rm.push(String(x)); });
    setRm(rm);
    DEPS.list = DEPS.list.filter(function (d) {
      if (rm.indexOf(String(d.id)) < 0) return true;
      hit.push(d.id);
      try { localStorage.removeItem(dk(d.id)); } catch (e) { }
      try { delete SESS[d.id]; } catch (e) { }
      return false;
    });
    if (hit.length) { saveD(); }
    try { if (CUR && rm.indexOf(String(CUR.id)) >= 0) { lockNow(); if (window.home) window.home(true); } } catch (e) { }
    return hit;
  }

  function regRef() { return cloud.db.collection('deptapp').doc('registry'); }
  function deptRef(id) { return cloud.db.collection('deptapp').doc('d-' + id); }

  /* سحب قائمة الأقسام من السحابة: جهاز جديد يشوف الأقسام أول ما يفتح من غير ما يضغط حاجة */
  function cloudPullRegistry(quiet) {
    if (!CLOUD_CFG) return Promise.resolve();
    return cloudInit().then(function () { return regRef().get(); }).then(function (reg) {
      if (!reg.exists || !reg.data()) return;
      var d = reg.data();
      if (Array.isArray(d.removed)) purgeRm(d.removed);
      if (Array.isArray(d.depts)) {
        var changed = false;
        d.depts.forEach(function (c) {
          if (!c || !c.id || rmList().indexOf(String(c.id)) >= 0) return;
          var l = find(c.id);
          if (!l) { DEPS.list.push({ id: c.id, name: c.name, icon: c.icon || '', img: c.img || '', salt: c.salt || '', hash: c.hash || '' }); changed = true; }
          else {
            if (c.name && c.name !== l.name) { l.name = c.name; changed = true; }
            if (c.icon && c.icon !== l.icon) { l.icon = c.icon; changed = true; }
            if (c.img && c.img !== l.img) { l.img = c.img; changed = true; }
            if (c.salt && c.salt !== l.salt) { l.salt = c.salt; changed = true; }
            if (c.hash && c.hash !== l.hash) { l.hash = c.hash; changed = true; }
          }
        });
        if (changed) saveD();
      }
      try { if (!ADM && (typeof entered === 'undefined' || !entered)) render(); } catch (e) { }
      if (!quiet) toast('✓ تم التحديث');
    }).catch(function () { if (!quiet) toast('⚠️ التحديث مش ناجح دلوقتي'); });
  }

  function cloudPushRegistry() {
    if (!CLOUD_CFG) return Promise.resolve();
    return cloudInit().then(function () {
      var mine = DEPS.list.map(function (d) {
        return { id: d.id, name: d.name, icon: d.icon || '', img: d.img || '', salt: d.salt || '', hash: d.hash || '' };
      });
      return regRef().get().then(function (doc) {
        var data = (doc.exists && doc.data()) ? doc.data() : {};
        var rm = rmList();
        (Array.isArray(data.removed) ? data.removed : []).forEach(function (x) { if (rm.indexOf(String(x)) < 0) rm.push(String(x)); });
        setRm(rm);
        purgeRm(rm);
        mine = mine.filter(function (c) { return rm.indexOf(String(c.id)) < 0; });
        if (Array.isArray(data.depts)) {
          var byId = {};
          data.depts.forEach(function (c) { if (c && c.id && rm.indexOf(String(c.id)) < 0) byId[c.id] = c; });
          mine.forEach(function (c) { byId[c.id] = c; });
          mine = Object.keys(byId).map(function (k) { return byId[k]; });
        }
        return regRef().set({ depts: mine, removed: rm, updated: Date.now() });
      });
    }).catch(function () { });
  }

  function cloudPushDept() {
    if (!CLOUD_CFG || !cloud.key || !cloud.id) return;
    clearTimeout(cloud.timer);
    cloud.timer = setTimeout(function () {
      seal(cloud.key, S).then(function (box) {
        return deptRef(cloud.id).set({ iv: box.iv, ct: box.ct, updated: Date.now() });
      }).then(function () { window.__syncState = 'ok'; }).catch(function (e) {
        window.__syncState = 'fail';
        if (!window.__syncWarn) { window.__syncWarn = 1; try { toast('\u26a0\ufe0f \u0627\u0644\u0645\u0632\u0627\u0645\u0646\u0629 \u0645\u0634 \u0634\u063a\u0627\u0644\u0629 \u2014 \u0627\u062a\u0623\u0643\u062f \u0645\u0646 \u0627\u0644\u0646\u062a'); } catch (x) { } }
      });
    }, 1200);
  }

  function cloudOpen(d, pw) {
    if (!CLOUD_CFG || !pw) return;
    cloud.id = d.id;
    if (!d.salt) { d.salt = newSalt(); saveD(); cloudPushRegistry(); }
    deriveKey(pw, d.salt).then(function (key) {
      cloud.key = key;
      return cloudInit().then(function () { return deptRef(d.id).get(); });
    }).then(function (doc) {
      if (!doc.exists) { cloudPushDept(); return null; }
      return unseal(cloud.key, doc.data() || {}).then(function (data) {
        if (!data || !Array.isArray(data.staff)) return null;
        if (!data.notes) data.notes = [];
        S = data; window.__syncState = 'ok';
        try { localStorage.setItem(K, JSON.stringify(S)); lastJ = localStorage.getItem(K); } catch (e) { }
        render();
        toast('✓ اتحدّث من السحابة');
        return true;
      });
    }).catch(function () { toast('⚠️ مش قادر أزامن القسم ده دلوقتي'); });
  }

  window.__cloudRefresh = async function () {
    if (!CLOUD_CFG) { toast('المزامنة لسه مش متظبطة'); return; }
    try {
      await cloudInit();
      await cloudPullRegistry(true);
      if (cloud.id && cloud.key) {
        var doc = await deptRef(cloud.id).get();
        if (doc.exists) {
          var data = await unseal(cloud.key, doc.data() || {});
          if (data && Array.isArray(data.staff)) {
            if (!data.notes) data.notes = [];
            S = data;
            try { localStorage.setItem(K, JSON.stringify(S)); lastJ = localStorage.getItem(K); } catch (e) { }
          }
        }
      }
      render();
      toast('✓ تم التحديث');
    } catch (e) { toast('⚠️ التحديث مش ناجح دلوقتي'); }
  };

  function patchRefresh() {
    try {
      if (!CLOUD_CFG) return;
      if (typeof entered === 'undefined' || !entered) return;
      if (byId('clr')) return;
      var b = document.createElement('button');
      b.id = 'clr'; b.type = 'button'; b.textContent = '🔄 تحديث';
      b.style.cssText = 'position:fixed;bottom:calc(14px + env(safe-area-inset-bottom,0px));inset-inline-start:12px;z-index:60;'
        + 'border:0;border-radius:22px;padding:10px 14px;font:inherit;font-size:13px;font-weight:700;'
        + 'background:var(--pri);color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.22)';
      b.onclick = function () { window.__cloudRefresh(); };
      document.body.appendChild(b);
    } catch (e) { }
  }

  /* قفل القسم: أول ما يخرج منه يتقفل ويرجع يطلب الباسورد — مفيش جلسة محفوظة */
  function lockNow() {
    try { SESS = {}; } catch (e) { }
    try { if (window.vioPickNone) window.vioPickNone(); } catch (e) { }
    try { window.__deptName = ''; } catch (e) { }
    try { cloud.key = null; cloud.id = null; cloud.lastPw = ''; } catch (e) { }
    try { sessionStorage.removeItem(SK); } catch (e) { }
  }
  window.__deptLock = lockNow;

  window.__deptBoot = function () {
    try { css(); } catch (e) { }
    try {
      var _home = window.home;
      if (typeof _home === 'function' && !_home.__deptLocked) {
        var wh = function () { lockNow(); return _home.apply(null, arguments); };
        wh.__deptLocked = true; window.home = wh;
      }
    } catch (e) { }
    try { document.title = 'أقسام المستشفى | مستشفى العربي'; } catch (e) { }
    try { patchTabs(); } catch (e) { }
    try {
      var _r = window.render;
      if (_r && !_r.__deptWrapped) {
        var w = function () {
          var out = _r.apply(null, arguments);
          try { patchHome(); } catch (e) { }
          try { patchRefresh(); } catch (e) { }
          try { if (entered) cloudPushDept(); } catch (e) { }
          return out;
        };
        w.__deptWrapped = true; window.render = w;
      }
    } catch (e) { }
    try { BASE = JSON.parse(JSON.stringify(S)); } catch (e) { BASE = null; }
    loadD();
    try { if (CLOUD_CFG) { cloudPullRegistry(true).then(function () { try { cloudPushRegistry(); } catch (e) { } }); } } catch (e) { }
    setCoverHead();
    window.cover = dCover;
    render();
  };
})();
