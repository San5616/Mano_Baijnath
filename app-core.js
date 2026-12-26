/* ===== MBHS KULHARIA — SHARED CORE ENGINE v11 (MASTER/CO-ADMIN AUTH, STAFF MIRROR, TEACHER SELF-PORTAL, MOBILE AUTO-FIT) ===== */
(function (global) {
  'use strict';

  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyDlEaweKvxRhiI5mDegsb3yxlJ3GCfll1s",
    authDomain: "mano-baijnath-absentee.firebaseapp.com",
    projectId: "mano-baijnath-absentee",
    storageBucket: "mano-baijnath-absentee.firebasestorage.app",
    messagingSenderId: "137676567911",
    appId: "1:137676567911:web:f1b30e5b183a041363abc2",
    measurementId: "G-DXTQWRW49K"
  };

  const CLOUDINARY = {
    cloudName: "lejmuzv4",
    uploadPreset: "mbhs_teachers"
  };

  if (!firebase.apps.length) {
    firebase.initializeApp(FIREBASE_CONFIG);
  }
  const db = firebase.firestore();
  db.enablePersistence({ synchronizeTabs: true }).catch(() => {});
  const auth = (typeof firebase.auth === 'function') ? firebase.auth() : null;

  const SESSION_KEY = 'mbhs_session_v4';
  const REMEMBER_KEY = 'mbhs_remember_v4';
  const CACHE_KEY = 'mbhs_cache_v4';
  const CLIENT_ID = 'dev_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now();

  const DEFAULT_STAFF_CONFIG = {
    staffPin: '',
    permissions: {
      viewAbsenty: true,
      allowStaffEditAbsenty: true,
      allowStaffDraftSave: false,
      viewDirectory: false,
      viewPrintBuilder: false,
      viewArrear: false,
      viewArchive: false
    },
    visibleFields: {
      name: true,
      teacherClass: true,
      subType: true,
      teacherId: true,
      employeeId: true,
      pran: true,
      dojService: true,
      dojExclusive: true,
      dojCurrent: true,
      mobile: true,
      basicPay: true,
      hraPct: true,
      hra: false,
      absenty: true,
      remarks: true,
      designation: false,
      subject: false,
      bankDetails: false,
      pan: false,
      personalInfo: false,
      photo: false,
      documents: false,
      customFields: false
    }
  };

  const DEFAULT_COADMIN_CONFIG = {
    masterEmail: '',
    coAdminEmail: '',
    coAdminName: 'Co-Admin',
    enabled: false,
    permissions: {
      absentyView: true,
      absentyEdit: true,
      directoryView: true,
      directoryEdit: false,
      directoryDelete: false,
      arrearView: true,
      arrearEdit: true,
      printBuilderView: true,
      teacherApprovalsView: true,
      teacherApprovalsApprove: false,
      publicMonitorView: false
    }
  };

  const DEFAULT_SETTINGS = {
    schoolName: 'मानो बैजनाथ +2 उच्च विद्यालय, कुल्हड़िया',
    sankulName: 'CRC MANO BAIJNATH HIGH (+2) SCHOOL KULHARIA',
    blockName: 'कोईलवर',
    districtName: 'भोजपुर',
    hmName: 'Manoj Kumar Mishra',
    hmMobile: '7654330876',
    month: 'दिसम्बर',
    year: '26',
    syncLetter: true,
    letterBpsc: '',
    dateBpsc: '21.12.2026',
    letterExc: '',
    dateExc: '21.12.2026',
    fontSize: 9.0,
    headerSize: 12.5,
    rowHeight: 28,
    rowsPerPage: 10,
    paperSize: 'A4',
    leftMarginCm: 1.5,
    rightMarginCm: 0.6,
    topMarginCm: 0.6,
    bottomMarginCm: 0.5,
    signTopGapPx: 22,
    signBottomGapPx: 0,
    notesTopGapPx: 7,
    hraMode: 'pct',
    notesMode: 'every',
    nameCase: 'upper',
    padBlankRows: true,
    masterLock: 'OFF',
    orderBpsc: [],
    orderExc: [],
    customFields: [],
    hraOrderPresets: [],
    arrearFormatSettings: {},
    arrearLayoutPresets: [],
    staffConfig: JSON.parse(JSON.stringify(DEFAULT_STAFF_CONFIG)),
    coAdminConfig: JSON.parse(JSON.stringify(DEFAULT_COADMIN_CONFIG))
  };

  const MBHS = {
    FIREBASE_CONFIG,
    db,
    auth,
    CLOUDINARY,
    CLIENT_ID,
    DEFAULT_SETTINGS,
    DEFAULT_STAFF_CONFIG,
    DEFAULT_COADMIN_CONFIG,
    role: null,
    pin: '',
    actorEmail: '',
    actorName: '',
    activePage: '',
    staffPreviewMode: false,
    isApplyingRemote: false,
    saveTimer: null,
    mirrorTimer: null,
    unsubs: [],
    undoStack: [],
    redoStack: [],
    onUpdateCb: null,
    mobileFitMode: true,
    state: {
      settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
      teachers: [],
      presets: [],
      archives: [],
      reports: [],
      arrears: {},
      activityLogs: [],
      teacherSelfDocs: [],
      publicUsers: [],
      staffDraft: null,
      staffPermissions: JSON.parse(JSON.stringify(DEFAULT_STAFF_CONFIG.permissions)),
      staffVisibleFields: JSON.parse(JSON.stringify(DEFAULT_STAFF_CONFIG.visibleFields))
    }
  };

  /* ===== UTILITIES ===== */
  MBHS.esc = function (str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  };

  MBHS.toISODate = function (ddmmyyyy) {
    if (!ddmmyyyy) return '';
    const s = String(ddmmyyyy).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const m = s.match(/^(\d{1,2})[.\-\/](\d{1,2})[.\-\/](\d{2,4})$/);
    if (!m) return '';
    const y = m[3].length === 2 ? ('20' + m[3]) : m[3];
    return `${y}-${String(m[2]).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`;
  };

  MBHS.fromISODate = function (yyyymmdd) {
    if (!yyyymmdd) return '';
    const m = String(yyyymmdd).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return String(yyyymmdd).trim();
    return `${m[3]}.${m[2]}.${m[1]}`;
  };

  MBHS.parseIndianDate = function (str) {
    if (!str) return 99999999;
    const m = String(str).match(/(\d{1,2})[.\-\/](\d{1,2})[.\-\/](\d{2,4})/);
    if (!m) return 99999999;
    const y = m[3].length === 2 ? Number('20' + m[3]) : Number(m[3]);
    return y * 10000 + Number(m[2]) * 100 + Number(m[1]);
  };

  MBHS.hashPin = async function (salt, pin) {
    const raw = `${String(salt || '').trim().toUpperCase()}::${String(pin || '').trim()}`;
    if (global.crypto && global.crypto.subtle) {
      const enc = new TextEncoder().encode(raw);
      const buf = await global.crypto.subtle.digest('SHA-256', enc);
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 2166136261;
    for (let i = 0; i < raw.length; i++) {
      h ^= raw.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'fb_' + (h >>> 0).toString(16).padStart(8, '0');
  };

  MBHS.getDefaultTeacherPin = function (t) {
    const digits = s => String(s || '').replace(/\D/g, '');
    const pranD = digits(t && t.pran);
    if (pranD.length >= 4) return { pin: pranD.slice(-4), hint: 'PRAN के अंतिम 4 अंक' };
    const esksD = digits(t && t.teacherId);
    if (esksD.length >= 4) return { pin: esksD.slice(-4), hint: 'ESKS / Teacher ID के अंतिम 4 अंक' };
    const mobD = digits(t && t.mobile);
    if (mobD.length >= 4) return { pin: mobD.slice(-4), hint: 'Mobile नंबर के अंतिम 4 अंक' };
    return { pin: '1234', hint: 'डिफ़ॉल्ट 1234' };
  };

  MBHS.showToast = function (msg) {
    let el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast no-print';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2900);
  };

  MBHS.setSyncPill = function (mode, text) {
    const el = document.getElementById('sync-pill');
    if (!el) return;
    el.className = 'sync-pill ' + mode;
    el.textContent = text;
  };

  MBHS.downloadBlob = function (blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  };

  MBHS.numberToWords = function (num) {
    const n = Math.round(Math.abs(Number(num) || 0));
    if (n === 0) return 'Zero Only';
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
      'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    function twoDigit(v) {
      if (v < 20) return ones[v];
      return tens[Math.floor(v / 10)] + (v % 10 ? ' ' + ones[v % 10] : '');
    }
    function threeDigit(v) {
      const h = Math.floor(v / 100);
      const r = v % 100;
      return (h ? ones[h] + ' Hundred' + (r ? ' ' : '') : '') + (r ? twoDigit(r) : '');
    }
    let out = '';
    const cr = Math.floor(n / 10000000);
    const lk = Math.floor((n % 10000000) / 100000);
    const th = Math.floor((n % 100000) / 1000);
    const hu = n % 1000;
    if (cr) out += twoDigit(cr) + ' Crore ';
    if (lk) out += twoDigit(lk) + ' Lakh ';
    if (th) out += twoDigit(th) + ' Thousand ';
    if (hu) out += threeDigit(hu);
    return (num < 0 ? 'Minus ' : '') + out.trim() + ' Only';
  };

  /* ===== MOBILE AUTO-FIT PRINT PREVIEW SCALER ===== */
  MBHS.fitSheetsToViewport = function (containerOrSel, force100) {
    const vp = typeof containerOrSel === 'string'
      ? document.querySelector(containerOrSel)
      : (containerOrSel || document.querySelector('.sheets-viewport'));
    if (!vp) return;
    const wantFit = force100 !== undefined ? !force100 : MBHS.mobileFitMode;

    const directSheets = Array.from(vp.children).filter(el => el.classList && el.classList.contains('pdf-sheet'));
    directSheets.forEach(sh => {
      const wrap = document.createElement('div');
      wrap.className = 'sheet-scale-wrap';
      sh.parentNode.insertBefore(wrap, sh);
      wrap.appendChild(sh);
    });

    const wraps = Array.from(vp.querySelectorAll(':scope > .sheet-scale-wrap'));
    const availW = Math.max(260, (vp.clientWidth || window.innerWidth) - 10);
    let anyScaled = false;

    wraps.forEach(wrap => {
      const sh = wrap.querySelector('.pdf-sheet');
      if (!sh) return;
      sh.style.transform = 'none';
      wrap.style.height = 'auto';
      if (!wantFit || document.body.classList.contains('pdf-capturing')) return;

      const sheetW = sh.offsetWidth;
      const sheetH = sh.offsetHeight;
      if (sheetW > availW + 4) {
        const scale = Math.max(0.24, Math.min(1, availW / sheetW));
        sh.style.transform = `scale(${scale.toFixed(4)})`;
        wrap.style.height = Math.ceil(sheetH * scale) + 'px';
        anyScaled = true;
      }
    });
    vp.classList.toggle('fit-mobile-active', anyScaled);
  };

  global.addEventListener('resize', () => {
    clearTimeout(MBHS._fitT);
    MBHS._fitT = setTimeout(() => {
      document.querySelectorAll('.sheets-viewport').forEach(vp => MBHS.fitSheetsToViewport(vp));
    }, 120);
  });

  global.addEventListener('beforeprint', () => {
    document.querySelectorAll('.sheets-viewport').forEach(vp => MBHS.fitSheetsToViewport(vp, true));
  });
  global.addEventListener('afterprint', () => {
    setTimeout(() => {
      document.querySelectorAll('.sheets-viewport').forEach(vp => MBHS.fitSheetsToViewport(vp));
    }, 150);
  });

  /* ===== ROLE & PERMISSIONS ===== */
  MBHS.isMasterAdmin = function () { return MBHS.role === 'admin'; };
  MBHS.isAdminOrCoAdmin = function () { return MBHS.role === 'admin' || MBHS.role === 'coadmin'; };

  MBHS.can = function (permKey) {
    if (MBHS.role === 'admin') return true;
    if (MBHS.role === 'coadmin') {
      const cc = MBHS.state.settings.coAdminConfig || DEFAULT_COADMIN_CONFIG;
      if (!cc.enabled) return false;
      return !!(cc.permissions && cc.permissions[permKey]);
    }
    return false;
  };

  MBHS.isFieldLocked = function (teacher, field) {
    if (MBHS.role === 'staff') {
      const allowAbs = MBHS.state.staffPermissions && MBHS.state.staffPermissions.allowStaffEditAbsenty;
      if (allowAbs && (field === 'absenty' || field === 'remarks')) return false;
      return true;
    }
    if (MBHS.role === 'coadmin') {
      if (field === 'absenty' || field === 'remarks') return !MBHS.can('absentyEdit');
      if (!MBHS.can('directoryEdit')) return true;
    }
    const ml = MBHS.state.settings.masterLock || 'OFF';
    if (ml === 'FULL') return true;
    if (field === 'absenty' || field === 'remarks') return false;
    if (teacher && teacher.locked) return true;
    if (ml === 'ABSENTY_ONLY') return true;
    return false;
  };

  MBHS.isIncomplete = function (t) {
    if (!t || t.pdfTarget === 'TRANSFERRED') return false;
    return !t.teacherClass || !t.pran || !t.dojService || !t.basicPay || !t.teacherId;
  };

  MBHS.getSmartAlerts = function (t) {
    if (!t || t.pdfTarget === 'TRANSFERRED') return [];
    const alerts = [];
    const missing = [];
    if (!t.teacherClass) missing.push('Class');
    if (!t.teacherId) missing.push('ESKS ID');
    if (!t.pran) missing.push('PRAN');
    if (!t.dojService) missing.push('DOJ Service');
    if (!t.basicPay) missing.push('Basic Pay');
    if (missing.length) alerts.push({ type: 'missing', text: 'खाली फ़ील्ड: ' + missing.join(', '), dismissible: false });
    if (t.note && !t.noteDismissed) {
      const isNewNote = t.note.includes('नया जुड़ा') || t.note.includes('नए Excel से जुड़ा');
      if (!isNewNote || missing.length > 0) alerts.push({ type: 'note', text: t.note, dismissible: true });
    }
    return alerts;
  };

  /* ===== ORDERING ===== */
  MBHS.ensureOrderArrays = function () {
    const s = MBHS.state.settings;
    if (!Array.isArray(s.orderBpsc)) s.orderBpsc = [];
    if (!Array.isArray(s.orderExc)) s.orderExc = [];
    const bpscIds = MBHS.state.teachers.filter(t => t.pdfTarget === 'BPSC').map(t => t.id);
    const excIds = MBHS.state.teachers.filter(t => t.pdfTarget === 'EXC').map(t => t.id);
    const bSet = new Set(bpscIds);
    s.orderBpsc = s.orderBpsc.filter(id => bSet.has(id));
    bpscIds.forEach(id => { if (!s.orderBpsc.includes(id)) s.orderBpsc.push(id); });
    const eSet = new Set(excIds);
    s.orderExc = s.orderExc.filter(id => eSet.has(id));
    excIds.forEach(id => { if (!s.orderExc.includes(id)) s.orderExc.push(id); });
  };

  MBHS.getMasterTeachers = function () {
    return [...MBHS.state.teachers].sort((a, b) => {
      if ((a.pdfTarget === 'TRANSFERRED') !== (b.pdfTarget === 'TRANSFERRED')) {
        return a.pdfTarget === 'TRANSFERRED' ? 1 : -1;
      }
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  };

  MBHS.getOrderedTeachers = function (type, sourceTeachers, sourceSettings) {
    const listSrc = sourceTeachers || MBHS.state.teachers;
    const setSrc = sourceSettings || MBHS.state.settings;
    if (!sourceTeachers) MBHS.ensureOrderArrays();
    const filtered = listSrc.filter(t => t.pdfTarget === type);
    const orderArr = type === 'EXC' ? (setSrc.orderExc || []) : (setSrc.orderBpsc || []);
    const rank = new Map();
    orderArr.forEach((id, i) => rank.set(id, i));
    return [...filtered].sort((a, b) => {
      const ra = rank.has(a.id) ? rank.get(a.id) : 99999;
      const rb = rank.has(b.id) ? rank.get(b.id) : 99999;
      if (ra !== rb) return ra - rb;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  };

  MBHS.moveInGroup = function (type, teacherId, delta) {
    if (!MBHS.can('absentyEdit')) return false;
    MBHS.ensureOrderArrays();
    const key = type === 'EXC' ? 'orderExc' : 'orderBpsc';
    const arr = MBHS.state.settings[key];
    const idx = arr.indexOf(teacherId);
    const swapIdx = idx + delta;
    if (idx < 0 || swapIdx < 0 || swapIdx >= arr.length) return false;
    MBHS.pushUndo('क्रम बदलाव');
    const tmp = arr[idx]; arr[idx] = arr[swapIdx]; arr[swapIdx] = tmp;
    MBHS.saveAdminState(true);
    MBHS.logActivity({ module: 'absenty', action: `${type} क्रम बदलाव`, targetId: teacherId });
    return true;
  };

  MBHS.sortGroup = function (type, mode) {
    if (!MBHS.can('absentyEdit') || !mode) return false;
    MBHS.pushUndo('ऑटो सॉर्ट');
    const classRank = (c, elevenFirst) => {
      const order = elevenFirst ? ['11-12', '9-10', '6-8', '1-8', '1-5', ''] : ['1-5', '1-8', '6-8', '9-10', '11-12', ''];
      const i = order.indexOf(c || '');
      return i === -1 ? 99 : i;
    };
    const items = MBHS.getOrderedTeachers(type);
    items.sort((a, b) => {
      if (mode === 'name') return String(a.name || '').localeCompare(String(b.name || ''));
      if (mode === 'doj_service') {
        const d = MBHS.parseIndianDate(a.dojService) - MBHS.parseIndianDate(b.dojService);
        return d !== 0 ? d : String(a.name || '').localeCompare(String(b.name || ''));
      }
      if (mode === 'doj_current') {
        const d = MBHS.parseIndianDate(a.dojCurrent || a.dojService) - MBHS.parseIndianDate(b.dojCurrent || b.dojService);
        return d !== 0 ? d : String(a.name || '').localeCompare(String(b.name || ''));
      }
      if (mode === 'class_9') {
        const d = classRank(a.teacherClass, false) - classRank(b.teacherClass, false);
        return d !== 0 ? d : String(a.name || '').localeCompare(String(b.name || ''));
      }
      if (mode === 'class_11') {
        const d = classRank(a.teacherClass, true) - classRank(b.teacherClass, true);
        return d !== 0 ? d : String(a.name || '').localeCompare(String(b.name || ''));
      }
      if (mode === 'subtype') {
        const d = String(a.subType || 'ZZ').localeCompare(String(b.subType || 'ZZ'));
        return d !== 0 ? d : String(a.name || '').localeCompare(String(b.name || ''));
      }
      return 0;
    });
    const key = type === 'EXC' ? 'orderExc' : 'orderBpsc';
    MBHS.state.settings[key] = items.map(t => t.id);
    MBHS.saveAdminState(true);
    MBHS.logActivity({ module: 'absenty', action: `${type} ऑटो सॉर्ट (${mode})` });
    return true;
  };

  /* ===== UNDO / REDO ===== */
  MBHS.pushUndo = function (label) {
    if (!MBHS.isAdminOrCoAdmin()) return;
    if (MBHS.state.settings.masterLock === 'FULL') return;
    MBHS.undoStack.push({
      label: label || 'बदलाव',
      snapshot: JSON.stringify({ settings: MBHS.state.settings, teachers: MBHS.state.teachers, presets: MBHS.state.presets })
    });
    if (MBHS.undoStack.length > 25) MBHS.undoStack.shift();
    MBHS.redoStack = [];
    MBHS.refreshUndoButtons();
  };

  MBHS.undo = function () {
    if (!MBHS.isAdminOrCoAdmin() || !MBHS.undoStack.length) return;
    if (MBHS.state.settings.masterLock === 'FULL') { MBHS.showToast('🔒 पूर्ण लॉक चालू है — Undo से पहले लॉक खोलें'); return; }
    const prev = MBHS.undoStack.pop();
    MBHS.redoStack.push({ label: prev.label, snapshot: JSON.stringify({ settings: MBHS.state.settings, teachers: MBHS.state.teachers, presets: MBHS.state.presets }) });
    const parsed = JSON.parse(prev.snapshot);
    MBHS.state.settings = parsed.settings; MBHS.state.teachers = parsed.teachers; MBHS.state.presets = parsed.presets;
    MBHS.saveAdminState(true);
    MBHS.refreshUndoButtons();
    if (MBHS.onUpdateCb) MBHS.onUpdateCb('undo');
    MBHS.showToast(`↩️ Undo किया गया (${prev.label})`);
  };

  MBHS.redo = function () {
    if (!MBHS.isAdminOrCoAdmin() || !MBHS.redoStack.length) return;
    if (MBHS.state.settings.masterLock === 'FULL') { MBHS.showToast('🔒 पूर्ण लॉक चालू है — Redo से पहले लॉक खोलें'); return; }
    const next = MBHS.redoStack.pop();
    MBHS.undoStack.push({ label: next.label, snapshot: JSON.stringify({ settings: MBHS.state.settings, teachers: MBHS.state.teachers, presets: MBHS.state.presets }) });
    const parsed = JSON.parse(next.snapshot);
    MBHS.state.settings = parsed.settings; MBHS.state.teachers = parsed.teachers; MBHS.state.presets = parsed.presets;
    MBHS.saveAdminState(true);
    MBHS.refreshUndoButtons();
    if (MBHS.onUpdateCb) MBHS.onUpdateCb('redo');
    MBHS.showToast(`↪️ Redo किया गया (${next.label})`);
  };

  MBHS.refreshUndoButtons = function () {
    const uBtn = document.getElementById('btn-global-undo');
    const rBtn = document.getElementById('btn-global-redo');
    if (uBtn) uBtn.disabled = MBHS.undoStack.length === 0;
    if (rBtn) rBtn.disabled = MBHS.redoStack.length === 0;
  };

  /* ===== FIRESTORE REFS ===== */
  MBHS.adminMainRef = () => db.collection('mbhs_absentee').doc(MBHS.pin).collection('portal').doc('main');
  MBHS.adminNonceRef = () => db.collection('mbhs_absentee').doc(MBHS.pin).collection('portal').doc('sync_nonce');
  MBHS.adminArchivesCol = () => db.collection('mbhs_absentee').doc(MBHS.pin).collection('archives');
  MBHS.adminReportsCol = () => db.collection('mbhs_absentee').doc(MBHS.pin).collection('reports');
  MBHS.adminArrearsCol = () => db.collection('mbhs_absentee').doc(MBHS.pin).collection('arrears');
  MBHS.adminActivityCol = () => db.collection('mbhs_absentee').doc(MBHS.pin).collection('activity_logs');
  MBHS.staffMirrorRef = (sPin) => db.collection('mbhs_staff').doc(sPin || MBHS.pin).collection('mirror').doc('data');
  MBHS.staffDraftRef = (sPin) => db.collection('mbhs_staff').doc(sPin || MBHS.pin).collection('draft').doc('monthly');
  MBHS.teacherSelfCol = () => db.collection('mbhs_school_self');
  MBHS.teacherSelfIdxCol = () => db.collection('mbhs_school_self_idx');
  MBHS.publicArrearCol = () => db.collection('public_arrear_users');

  /* ===== IMMUTABLE ACTIVITY LOGGER ===== */
  MBHS.logActivity = async function (entry) {
    if (!MBHS.pin || !entry) return;
    try {
      const id = 'log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      await MBHS.adminActivityCol().doc(id).set({
        actorRole: entry.actorRole || MBHS.role || 'admin',
        actorName: entry.actorName || MBHS.actorName || (MBHS.role === 'coadmin' ? (MBHS.state.settings.coAdminConfig?.coAdminName || 'Co-Admin') : 'Master Admin'),
        actorEmail: entry.actorEmail || MBHS.actorEmail || (auth && auth.currentUser ? auth.currentUser.email : ''),
        module: entry.module || MBHS.activePage || 'portal',
        action: entry.action || 'अपडेट',
        targetId: entry.targetId || '',
        targetName: entry.targetName || '',
        field: entry.field || '',
        oldVal: entry.oldVal !== undefined ? String(entry.oldVal) : '',
        newVal: entry.newVal !== undefined ? String(entry.newVal) : '',
        revertable: !!entry.revertable,
        createdAt: Date.now()
      });
    } catch (err) {
      console.warn('Activity log write skipped:', err.message || err);
    }
  };


  /* ===== DYNAMIC AUTO-URL & WHATSAPP PORTAL LINK SHARER (WORKS ON ANY GITHUB REPO / DOMAIN!) ===== */
  MBHS.getBaseUrl = function () {
    try {
      return new URL('.', global.location.href).href.replace(/\/+$/, '');
    } catch (e) {
      return global.location.origin + global.location.pathname.replace(/\/[^/]*$/, '');
    }
  };

  const WA_PREF_KEY = 'mbhs_wa_pref_v1';
  let activeShareTarget = { mode: 'general', teacherId: '', teacherName: '', mobile10: '' };

  MBHS.getWaPref = function () {
    try {
      const v = localStorage.getItem(WA_PREF_KEY) || 'ask';
      return ['ask', 'wa', 'wab', 'native'].includes(v) ? v : 'ask';
    } catch (e) { return 'ask'; }
  };

  MBHS.setWaPref = function (val) {
    const clean = ['ask', 'wa', 'wab', 'native'].includes(val) ? val : 'ask';
    try { localStorage.setItem(WA_PREF_KEY, clean); } catch (e) {}
    const sel = document.getElementById('wa-pref-sel');
    if (sel) sel.value = clean;
    const labels = {
      ask: 'हमेशा पूछें (पॉपअप खुलेगा)',
      wa: 'डिफ़ॉल्ट: WhatsApp (Normal / Clone)',
      wab: 'डिफ़ॉल्ट: WhatsApp Business',
      native: 'डिफ़ॉल्ट: सभी ऐप्स (System Share)'
    };
    MBHS.showToast(`⚙️ शेयर मोड सेव: ${labels[clean]}`);
  };

  MBHS.markTeacherWaSent = function (teacherId) {
    if (!teacherId || !MBHS.isAdminOrCoAdmin()) return;
    if (!MBHS.state.settings.waSentLog || typeof MBHS.state.settings.waSentLog !== 'object') {
      MBHS.state.settings.waSentLog = {};
    }
    MBHS.state.settings.waSentLog[teacherId] = Date.now();
    MBHS.saveAdminState(true);
    if (typeof global.renderTeacherSelfPanel === 'function') {
      try { global.renderTeacherSelfPanel(); } catch (e) {}
    }
  };

  MBHS.buildShareMessage = function (kind, teacherObj) {
    const base = MBHS.getBaseUrl();
    const sName = (MBHS.state.settings && MBHS.state.settings.schoolName) || 'मानो बैजनाथ +2 उच्च विद्यालय, कुल्हड़िया';
    if (kind === 'teacher_single' && teacherObj) {
      const sd = (MBHS.state.teacherSelfDocs || []).find(x => x.id === teacherObj.id);
      const pinChanged = !!(sd && sd.pinChanged);
      const defObj = MBHS.getDefaultTeacherPin(teacherObj);
      const pinLine = pinChanged
        ? `🔑 *आपका PIN:* आपका बनाया हुआ 4-अंकों का पर्सनल PIN`
        : `🔑 *पहला PIN:* ${defObj.hint} (पहले लॉग-इन पर नया 4-अंकों का PIN सेट करना होगा)`;
      return `नमस्ते ${teacherObj.name || 'सर/मैम'},\n\n${sName} का *शिक्षक सेल्फ-पोर्टल* शुरू हो गया है। यहाँ आप अपना प्रोफ़ाइल, मासिक अनुपस्थिति विवरणी, Pay Slip PDF और DA/HRA एरियर व शपथ पत्र खुद तैयार कर सकते हैं:\n\n🔗 *पोर्टल लिंक:* ${base}/teacher.html\n📱 *लॉग-इन ID:* ${teacherObj.mobile || teacherObj.teacherId || 'आपका मोबाइल नंबर / ESKS ID'}\n${pinLine}\n\nधन्यवाद!`;
    }
    if (kind === 'teacher') {
      return `नमस्ते सभी शिक्षकगण,\n\n*${sName}* का *ऑनलाइन शिक्षक सेल्फ-पोर्टल* तैयार हो गया है। अब हर शिक्षक खुद लॉग-इन करके अपना प्रोफ़ाइल, मासिक अनुपस्थिति सारांश, दस्तावेज़ अपलोड और DA/HRA एरियर व शपथ पत्र PDF बना सकते हैं:\n\n🔗 *पोर्टल लिंक:* ${base}/teacher.html\n\n*लॉग-इन कैसे करें:*\n1️⃣ अपना 10-अंकों का मोबाइल नंबर (या ESKS ID) डालें\n2️⃣ पहली बार PIN में अपने *PRAN के अंतिम 4 अंक* डालें\n3️⃣ लॉग-इन के बाद अपना नया 4-अंकों का पर्सनल PIN सेट कर लें\n\n🔒 हर शिक्षक को केवल अपना ही डेटा दिखेगा।`;
    }
    if (kind === 'public') {
      return `नमस्ते शिक्षक साथियों,\n\nबिहार के किसी भी विद्यालय के शिक्षक अब अपनी HRMS Pay Slip PDF अपलोड करके मिनटों में *DA, HRA (स्वीकृत्यादेश सहित), 29-कॉलम एरियर शीट और नोटरी शपथ पत्र* बिल्कुल निःशुल्क तैयार कर सकते हैं:\n\n🔗 *ऑनलाइन एरियर टूल:* ${base}/bihar-arrear.html\n\n✅ Pay Slip PDF केवल आपके ब्राउज़र में पढ़ी जाती है (100% सुरक्षित)\n✅ All-in-One मर्ज PDF डाउनलोड व WhatsApp शेयर\n✅ Employee ID + Mobile + 4-अंकों के PIN से डेटा कभी भी रिकवर करें`;
    }
    return `नमस्ते,\n\n*${sName}* का स्टाफ अनुपस्थिति एवं रिपोर्ट पोर्टल:\n🔗 *पोर्टल लिंक:* ${base}/staff.html\n🔑 कृपया एडमिन द्वारा दिया गया 6-अंकों का स्टाफ PIN डालकर लॉग-इन करें।`;
  };

  MBHS.dispatchShareChannel = async function (channel, msg, mobile10, teacherId) {
    const cleanMsg = String(msg || '').trim();
    if (!cleanMsg) return;
    const mob = String(mobile10 || '').replace(/\D/g, '').slice(-10);
    const isAndroid = /Android/i.test(navigator.userAgent || '');

    if (teacherId) MBHS.markTeacherWaSent(teacherId);

    if (channel === 'copy') {
      try {
        await navigator.clipboard.writeText(cleanMsg);
        MBHS.showToast('📋 पूरा मैसेज कॉपी हो गया!');
      } catch (e) {
        MBHS.showToast('कृपया टेक्स्ट चुनकर कॉपी करें');
      }
      return;
    }

    if (channel === 'sms') {
      const sep = /iPhone|iPad|iPod/i.test(navigator.userAgent || '') ? '&' : '?';
      const smsUrl = mob.length === 10
        ? `sms:+91${mob}${sep}body=${encodeURIComponent(cleanMsg)}`
        : `sms:${sep}body=${encodeURIComponent(cleanMsg)}`;
      global.location.href = smsUrl;
      return;
    }

    if (channel === 'native') {
      if (navigator.share) {
        try {
          await navigator.share({ title: 'MBHS स्कूल पोर्टल लिंक', text: cleanMsg });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      // Fallback if desktop browser does not support navigator.share
      const webUrl = mob.length === 10
        ? `https://api.whatsapp.com/send?phone=91${mob}&text=${encodeURIComponent(cleanMsg)}`
        : `https://api.whatsapp.com/send?text=${encodeURIComponent(cleanMsg)}`;
      global.open(webUrl, '_blank', 'noopener');
      return;
    }

    // Specific WhatsApp app intent on Android so WhatsApp Business NEVER hijacks Normal/Clone WhatsApp!
    const pkg = channel === 'wab' ? 'com.whatsapp.w4b' : 'com.whatsapp';
    const query = (mob.length === 10 ? `phone=91${mob}&` : '') + `text=${encodeURIComponent(cleanMsg)}`;
    if (isAndroid) {
      const fallbackUrl = encodeURIComponent(`https://api.whatsapp.com/send?${query}`);
      global.location.href = `intent://send?${query}#Intent;scheme=whatsapp;package=${pkg};S.browser_fallback_url=${fallbackUrl};end`;
    } else {
      global.open(`https://api.whatsapp.com/send?${query}`, '_blank', 'noopener');
    }
  };

  MBHS.ensureShareModal = function () {
    let modal = document.getElementById('mbhs-wa-share-modal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'mbhs-wa-share-modal';
    modal.className = 'modal-backdrop no-print';
    modal.onclick = e => { if (e.target === modal) modal.classList.remove('open'); };
    modal.innerHTML = `
      <div class="modal modal-sm">
        <div class="modal-hdr">
          <h3 id="wa-modal-title">📲 WhatsApp / SMS शेयर करें</h3>
          <button type="button" class="btn btn-light btn-sm" onclick="document.getElementById('mbhs-wa-share-modal').classList.remove('open')">✕</button>
        </div>

        <div id="wa-general-header">
          <div style="background:#ecfdf5; border:1px solid #6ee7b7; color:#065f46; border-radius:8px; padding:7px 9px; font-size:0.73rem; font-weight:700; margin-bottom:9px;">
            🌐 लाइव सर्वर URL: <span id="wa-live-base-url" style="text-decoration:underline; word-break:break-all;"></span>
          </div>
          <div class="auth-tabs" style="margin-bottom:9px;">
            <button type="button" class="auth-tab-btn active" id="watab-teacher" onclick="MBHS.selectShareKind('teacher')">👨‍🏫 स्कूल शिक्षक</button>
            <button type="button" class="auth-tab-btn" id="watab-public" onclick="MBHS.selectShareKind('public')">🌐 अन्य विद्यालय</button>
            <button type="button" class="auth-tab-btn" id="watab-staff" onclick="MBHS.selectShareKind('staff')">🔐 स्टाफ पोर्टल</button>
          </div>
          <div class="field" style="margin-bottom:8px;">
            <label>सीधा लिंक</label>
            <div style="display:flex; gap:5px;">
              <input type="text" id="wa-direct-link" readonly style="flex:1; background:#f8fafc; font-weight:700; font-size:0.78rem;" />
              <button type="button" class="btn btn-light btn-sm" onclick="MBHS.copyShareText('link')">📋 लिंक</button>
            </div>
          </div>
        </div>

        <div id="wa-single-banner" class="hidden" style="background:#eff6ff; border:1px solid #93c5fd; color:#1e3a8a; border-radius:9px; padding:8px 10px; margin-bottom:9px; font-size:0.79rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
            <strong id="wa-single-name">👨‍🏫 शिक्षक</strong>
            <span class="badge badge-blue" id="wa-single-pin-tag">PIN</span>
          </div>
          <div style="font-size:0.74rem; color:#334155; margin-top:3px;">📱 मोबाइल नंबर: <strong id="wa-single-mob">—</strong></div>
        </div>

        <div class="field" style="margin-bottom:9px;">
          <label>मैसेज प्रीव्यू (भेजने से पहले एडिट कर सकते हैं)</label>
          <textarea id="wa-share-msg" rows="7" style="font-size:0.79rem; line-height:1.45;"></textarea>
        </div>

        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:9px; padding:8px; margin-bottom:10px;">
          <div style="font-size:0.73rem; font-weight:800; color:#334155; margin-bottom:6px;">📲 किस ऐप से भेजना है चुनें (तीनों WhatsApp का सपोर्ट):</div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
            <button type="button" class="btn btn-exc btn-sm" style="background:#16a34a; padding:8px 6px;" onclick="MBHS.launchWhatsAppShare('wa')">🟢 WhatsApp (Normal / Clone)</button>
            <button type="button" class="btn btn-dark btn-sm" style="background:#075e54; border-color:#064e3b; padding:8px 6px;" onclick="MBHS.launchWhatsAppShare('wab')">💼 WhatsApp Business</button>
            <button type="button" class="btn btn-primary btn-sm" style="padding:8px 6px;" onclick="MBHS.launchWhatsAppShare('native')">📤 सभी ऐप्स चुनें (3 WA)</button>
            <button type="button" class="btn btn-light btn-sm" id="btn-wa-sms" style="padding:8px 6px;" onclick="MBHS.launchWhatsAppShare('sms')">💬 सीधा SMS भेजें</button>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; border-top:1px solid #e2e8f0; padding-top:9px;">
          <div style="display:flex; align-items:center; gap:5px; font-size:0.73rem; font-weight:700; color:#475569;">
            <span>⚙️ 1-क्लिक मोड:</span>
            <select id="wa-pref-sel" class="inline-select" style="width:auto; font-size:0.72rem; padding:3px 6px;" onchange="MBHS.setWaPref(this.value)">
              <option value="ask">हमेशा पूछें (प्रीव्यू)</option>
              <option value="wa">सीधा WhatsApp (Normal/Clone)</option>
              <option value="wab">सीधा WhatsApp Business</option>
              <option value="native">सीधा सभी ऐप्स (System)</option>
            </select>
          </div>
          <button type="button" class="btn btn-light btn-sm" onclick="MBHS.launchWhatsAppShare('copy')">📋 पूरा मैसेज कॉपी</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    return modal;
  };

  MBHS.shareTeacherWhatsApp = function (t, forceModal) {
    if (!t) return;
    const msg = MBHS.buildShareMessage('teacher_single', t);
    const mob = String(t.mobile || '').replace(/\D/g, '').slice(-10);
    const pref = MBHS.getWaPref();
    if (!forceModal && pref !== 'ask') {
      MBHS.dispatchShareChannel(pref, msg, mob, t.id);
      return;
    }
    const modal = MBHS.ensureShareModal();
    activeShareTarget = { mode: 'single', teacherId: t.id, teacherName: t.name || '', mobile10: mob };
    document.getElementById('wa-modal-title').textContent = '📲 शिक्षक क्रेडेंशियल शेयर करें';
    document.getElementById('wa-general-header').classList.add('hidden');
    document.getElementById('wa-single-banner').classList.remove('hidden');
    document.getElementById('wa-single-name').textContent = `👨‍🏫 ${t.name || 'शिक्षक'}`;
    document.getElementById('wa-single-mob').textContent = mob ? `+91 ${mob}` : 'मोबाइल दर्ज नहीं (कॉन्टैक्ट चुनें)';
    const sd = (MBHS.state.teacherSelfDocs || []).find(x => x.id === t.id);
    const pinTag = document.getElementById('wa-single-pin-tag');
    if (pinTag) {
      pinTag.textContent = (sd && sd.pinChanged) ? '✅ कस्टम PIN सेट' : '🔑 डिफ़ॉल्ट PIN हिंट';
      pinTag.className = 'badge ' + ((sd && sd.pinChanged) ? 'badge-green' : 'badge-blue');
    }
    document.getElementById('wa-share-msg').value = msg;
    const sel = document.getElementById('wa-pref-sel');
    if (sel) sel.value = pref;
    modal.classList.add('open');
  };

  MBHS.openShareLinksModal = function (defaultKind) {
    const modal = MBHS.ensureShareModal();
    activeShareTarget = { mode: 'general', teacherId: '', teacherName: '', mobile10: '' };
    document.getElementById('wa-modal-title').textContent = '📲 WhatsApp पर पोर्टल लिंक शेयर करें';
    document.getElementById('wa-general-header').classList.remove('hidden');
    document.getElementById('wa-single-banner').classList.add('hidden');
    const baseEl = document.getElementById('wa-live-base-url');
    if (baseEl) baseEl.textContent = MBHS.getBaseUrl();
    const sel = document.getElementById('wa-pref-sel');
    if (sel) sel.value = MBHS.getWaPref();
    MBHS.selectShareKind(defaultKind || 'teacher');
    modal.classList.add('open');
  };

  MBHS.selectShareKind = function (kind) {
    ['teacher', 'public', 'staff'].forEach(k => {
      const b = document.getElementById('watab-' + k);
      if (b) b.classList.toggle('active', k === kind);
    });
    const base = MBHS.getBaseUrl();
    const page = kind === 'public' ? 'bihar-arrear.html' : (kind === 'staff' ? 'staff.html' : 'teacher.html');
    const linkEl = document.getElementById('wa-direct-link');
    const msgEl = document.getElementById('wa-share-msg');
    if (linkEl) linkEl.value = `${base}/${page}`;
    if (msgEl) msgEl.value = MBHS.buildShareMessage(kind);
  };

  MBHS.copyShareText = function (which) {
    const val = document.getElementById(which === 'link' ? 'wa-direct-link' : 'wa-share-msg')?.value || '';
    navigator.clipboard.writeText(val)
      .then(() => MBHS.showToast(which === 'link' ? '📋 लिंक कॉपी हो गया!' : '📋 पूरा मैसेज कॉपी हो गया!'))
      .catch(() => MBHS.showToast('कृपया टेक्स्ट चुनकर कॉपी करें'));
  };

  MBHS.launchWhatsAppShare = function (channel) {
    const msg = document.getElementById('wa-share-msg')?.value || '';
    if (!msg.trim()) return;
    const ch = channel || 'wa';
    const mob = activeShareTarget.mode === 'single' ? activeShareTarget.mobile10 : '';
    const tid = activeShareTarget.mode === 'single' ? activeShareTarget.teacherId : '';
    MBHS.dispatchShareChannel(ch, msg, mob, tid);
    if (ch !== 'copy') {
      const m = document.getElementById('mbhs-wa-share-modal');
      if (m) m.classList.remove('open');
    }
  };

  /* ===== SYNC ADMIN LAYOUT & ABSENTY HISTORY TO SCHOOL TEACHER SELF-PORTAL ===== */
  MBHS.buildTeacherAbsentyHistory = function (teacherId) {
    const hist = [];
    const s = MBHS.state.settings || {};
    const curT = (MBHS.state.teachers || []).find(x => x.id === teacherId);
    if (curT) {
      const isBpsc = curT.pdfTarget === 'BPSC';
      hist.push({
        label: `${s.month || 'वर्तमान माह'} 20${s.year || ''}`.trim() + ' (वर्तमान)',
        absenty: curT.absenty || '—',
        remarks: curT.remarks || '',
        letterNo: isBpsc ? (s.letterBpsc || '') : (s.syncLetter ? (s.letterBpsc || '') : (s.letterExc || '')),
        date: isBpsc ? (s.dateBpsc || '') : (s.syncLetter ? (s.dateBpsc || '') : (s.dateExc || '')),
        savedAt: Date.now(),
        isCurrent: true
      });
    }
    (MBHS.state.archives || []).forEach(a => {
      const at = (a.teachers || []).find(x => x.id === teacherId || (curT && x.name && curT.name && x.name.toUpperCase() === curT.name.toUpperCase()));
      if (!at) return;
      const as = a.settings || {};
      const isBpsc = at.pdfTarget === 'BPSC';
      hist.push({
        label: a.label || `${as.month || ''} 20${as.year || ''}`.trim(),
        absenty: at.absenty || '—',
        remarks: at.remarks || '',
        letterNo: isBpsc ? (as.letterBpsc || '') : (as.syncLetter ? (as.letterBpsc || '') : (as.letterExc || '')),
        date: isBpsc ? (as.dateBpsc || '') : (as.syncLetter ? (as.dateBpsc || '') : (as.dateExc || '')),
        savedAt: a.savedAt || 0,
        isCurrent: false
      });
    });
    return hist;
  };

  MBHS.syncSchoolConfigToSelfPortal = async function () {
    if (!MBHS.isMasterAdmin()) return;
    try {
      const s = MBHS.state.settings || {};
      await MBHS.teacherSelfIdxCol().doc('school_config').set({
        schoolMeta: {
          schoolName: s.schoolName || '',
          blockName: s.blockName || 'कोईलवर',
          districtName: s.districtName || 'भोजपुर',
          hmName: s.hmName || '',
          hraOrderPresets: s.hraOrderPresets || []
        },
        arrearFormatSettings: s.arrearFormatSettings || {},
        updatedAt: Date.now()
      }, { merge: true });
    } catch (e) {}
  };

  MBHS.syncAbsentyHistoryToTeachers = async function () {
    if (!MBHS.isMasterAdmin()) return;
    try {
      const active = (MBHS.state.teachers || []).filter(t => t.pdfTarget !== 'TRANSFERRED');
      const batch = db.batch();
      active.forEach(t => {
        batch.set(MBHS.teacherSelfCol().doc(t.id), { absentyHistory: MBHS.buildTeacherAbsentyHistory(t.id) }, { merge: true });
      });
      await batch.commit();
    } catch (e) {}
  };

  /* ===== SCHOOL TEACHER SELF-PORTAL PUBLISHER ===== */
  MBHS.publishTeacherSelfPortals = async function (showAlert) {
    if (!MBHS.isMasterAdmin()) return;
    const activeTeachers = MBHS.state.teachers.filter(t => t.pdfTarget !== 'TRANSFERRED');
    if (!activeTeachers.length) {
      if (showAlert) MBHS.showToast('कोई सक्रिय शिक्षक नहीं मिला');
      return;
    }
    try {
      const s = MBHS.state.settings;
      const schoolMeta = {
        schoolName: s.schoolName || '',
        blockName: s.blockName || 'कोईलवर',
        districtName: s.districtName || 'भोजपुर',
        hmName: s.hmName || '',
        hraOrderPresets: s.hraOrderPresets || []
      };

      const existingMap = new Map();
      try {
        const snap = await MBHS.teacherSelfCol().get();
        snap.forEach(doc => existingMap.set(doc.id, doc.data()));
      } catch (e) {}

      let synced = 0;
      for (const t of activeTeachers) {
        const ex = existingMap.get(t.id) || {};
        const defPinObj = MBHS.getDefaultTeacherPin(t);
        const defHash = await MBHS.hashPin(t.id, defPinObj.pin);
        const pinChanged = !!ex.pinChanged;
        const activePinHash = (pinChanged && ex.pinHash) ? ex.pinHash : defHash;
        const enabled = ex.enabled !== false;

        const selfDoc = {
          teacherId: t.id,
          enabled,
          pinChanged,
          pinHash: activePinHash,
          defaultPinHint: defPinObj.hint,
          schoolMeta,
          profile: {
            id: t.id, name: t.name || '', pdfTarget: t.pdfTarget || 'BPSC',
            teacherClass: t.teacherClass || '', subType: t.subType || '',
            designation: t.designation || '', subject: t.subject || '',
            teacherId: t.teacherId || '', employeeId: t.employeeId || '',
            pran: t.pran || '', dojService: t.dojService || '',
            dojExclusive: t.dojExclusive || '', dojCurrent: t.dojCurrent || '',
            mobile: t.mobile || '', basicPay: t.basicPay || '',
            hraPct: t.hraPct || '10%', hra: t.hra || '',
            bankName: t.bankName || '', bankAccount: t.bankAccount || '',
            ifsc: t.ifsc || '', pan: t.pan || '',
            fatherName: t.fatherName || '', address: t.address || '',
            dob: t.dob || '', retirementDate: t.retirementDate || '',
            photoUrl: t.photoUrl || '',
            documents: Array.isArray(t.documents) ? t.documents : []
          },
          arrearData: ex.arrearData || (MBHS.state.arrears && MBHS.state.arrears[t.id]) || null,
          absentyHistory: MBHS.buildTeacherAbsentyHistory(t.id),
          autoFillPatch: ex.autoFillPatch || null,
          pendingApproval: ex.pendingApproval || null,
          adminSyncedAt: Date.now()
        };

        const batch = db.batch();
        batch.set(MBHS.teacherSelfCol().doc(t.id), selfDoc, { merge: true });
        const idxPayload = { teacherId: t.id, enabled, pinChanged, pinHash: activePinHash, defaultPinHint: defPinObj.hint, updatedAt: Date.now() };
        const mobClean = String(t.mobile || '').replace(/\D/g, '');
        if (mobClean.length >= 10) batch.set(MBHS.teacherSelfIdxCol().doc('mob_' + mobClean.slice(-10)), idxPayload);
        const esksClean = String(t.teacherId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
        if (esksClean.length >= 4) batch.set(MBHS.teacherSelfIdxCol().doc('esks_' + esksClean), idxPayload);
        await batch.commit();
        synced++;
      }
      await MBHS.syncSchoolConfigToSelfPortal();
      if (showAlert) MBHS.showToast(`✅ ${synced} शिक्षकों का सेल्फ-पोर्टल व प्रिंट लेआउट सिंक हो गया!`);
    } catch (err) {
      console.error('publishTeacherSelfPortals error:', err);
      if (showAlert) alert('सेल्फ-पोर्टल सिंक में त्रुटि आई — जांचें कि नए Firestore Rules पब्लिश हैं:\n' + (err.message || err));
    }
  };

  MBHS.resetTeacherSelfPin = async function (t) {
    if (!MBHS.isMasterAdmin() || !t) return;
    const defPinObj = MBHS.getDefaultTeacherPin(t);
    const defHash = await MBHS.hashPin(t.id, defPinObj.pin);
    const patch = { pinChanged: false, pinHash: defHash, defaultPinHint: defPinObj.hint, updatedAt: Date.now() };
    const batch = db.batch();
    batch.set(MBHS.teacherSelfCol().doc(t.id), patch, { merge: true });
    const mobClean = String(t.mobile || '').replace(/\D/g, '');
    if (mobClean.length >= 10) batch.set(MBHS.teacherSelfIdxCol().doc('mob_' + mobClean.slice(-10)), patch, { merge: true });
    const esksClean = String(t.teacherId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (esksClean.length >= 4) batch.set(MBHS.teacherSelfIdxCol().doc('esks_' + esksClean), patch, { merge: true });
    await batch.commit();
    MBHS.showToast(`🔄 ${t.name} का PIN रीसेट हो गया (डिफ़ॉल्ट: ${defPinObj.hint})`);
  };

  MBHS.toggleTeacherSelfAccess = async function (t, enableFlag) {
    if (!MBHS.isMasterAdmin() || !t) return;
    const patch = { enabled: !!enableFlag, updatedAt: Date.now() };
    const batch = db.batch();
    batch.set(MBHS.teacherSelfCol().doc(t.id), patch, { merge: true });
    const mobClean = String(t.mobile || '').replace(/\D/g, '');
    if (mobClean.length >= 10) batch.set(MBHS.teacherSelfIdxCol().doc('mob_' + mobClean.slice(-10)), patch, { merge: true });
    const esksClean = String(t.teacherId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (esksClean.length >= 4) batch.set(MBHS.teacherSelfIdxCol().doc('esks_' + esksClean), patch, { merge: true });
    await batch.commit();
    MBHS.showToast(enableFlag ? `✅ ${t.name} का सेल्फ-पोर्टल चालू` : `🚫 ${t.name} का सेल्फ-पोर्टल बंद`);
  };

  /* ===== SANITIZE & PUBLISH STAFF MIRROR ===== */
  MBHS.buildSanitizedStaffPayload = function () {
    const sc = MBHS.state.settings.staffConfig || DEFAULT_STAFF_CONFIG;
    const perms = { ...DEFAULT_STAFF_CONFIG.permissions, ...(sc.permissions || {}) };
    const vf = { ...DEFAULT_STAFF_CONFIG.visibleFields, ...(sc.visibleFields || {}) };
    MBHS.ensureOrderArrays();

    const cleanTeachers = MBHS.state.teachers.map(t => {
      const out = { id: t.id, pdfTarget: t.pdfTarget, origTarget: t.origTarget || t.pdfTarget };
      const inc = (k, absenteeReq) => vf[k] || (perms.viewAbsenty && absenteeReq);
      if (inc('name', true)) out.name = t.name || '';
      if (inc('teacherClass', true)) out.teacherClass = t.teacherClass || '';
      if (inc('subType', true)) out.subType = t.subType || '';
      if (inc('teacherId', true)) out.teacherId = t.teacherId || '';
      if (inc('employeeId', false)) out.employeeId = t.employeeId || '';
      if (inc('pran', true)) out.pran = t.pran || '';
      if (inc('dojService', true)) out.dojService = t.dojService || '';
      if (inc('dojExclusive', false)) out.dojExclusive = t.dojExclusive || '';
      if (inc('dojCurrent', true)) out.dojCurrent = t.dojCurrent || '';
      if (inc('mobile', true)) out.mobile = t.mobile || '';
      if (inc('basicPay', true)) out.basicPay = t.basicPay || '';
      if (inc('hraPct', true)) out.hraPct = t.hraPct || '10%';
      if (inc('hra', false)) out.hra = t.hra || '';
      if (inc('absenty', true)) out.absenty = t.absenty || '';
      if (inc('remarks', true)) out.remarks = t.remarks || '';
      if (vf.designation) out.designation = t.designation || '';
      if (vf.subject) out.subject = t.subject || '';
      if (vf.bankDetails) { out.bankName = t.bankName || ''; out.bankAccount = t.bankAccount || ''; out.ifsc = t.ifsc || ''; }
      if (vf.pan) out.pan = t.pan || '';
      if (vf.personalInfo) { out.fatherName = t.fatherName || ''; out.address = t.address || ''; out.dob = t.dob || ''; out.retirementDate = t.retirementDate || ''; }
      if (vf.photo && t.photoUrl) out.photoUrl = t.photoUrl;
      if (vf.documents && Array.isArray(t.documents)) out.documents = t.documents;
      if (vf.customFields && t.custom) out.custom = t.custom;
      return out;
    });

    const s = MBHS.state.settings;
    const cleanSettings = {
      schoolName: s.schoolName || '', sankulName: s.sankulName || '',
      blockName: s.blockName || 'कोईलवर', districtName: s.districtName || 'भोजपुर',
      hmName: s.hmName || '', hmMobile: s.hmMobile || '',
      month: s.month || '', year: s.year || '', syncLetter: !!s.syncLetter,
      letterBpsc: s.letterBpsc || '', dateBpsc: s.dateBpsc || '',
      letterExc: s.letterExc || '', dateExc: s.dateExc || '',
      fontSize: s.fontSize ?? 9.0, headerSize: s.headerSize ?? 12.5,
      rowHeight: s.rowHeight ?? 28, rowsPerPage: s.rowsPerPage ?? 10,
      paperSize: s.paperSize || 'A4', leftMarginCm: s.leftMarginCm ?? 1.5, rightMarginCm: s.rightMarginCm ?? 0.6, topMarginCm: s.topMarginCm ?? 0.6, bottomMarginCm: s.bottomMarginCm ?? 0.5, signTopGapPx: s.signTopGapPx ?? 22, signBottomGapPx: s.signBottomGapPx ?? 0, notesTopGapPx: s.notesTopGapPx ?? 7,
      hraMode: s.hraMode || 'pct', notesMode: s.notesMode || 'every', nameCase: s.nameCase || 'upper',
      padBlankRows: s.padBlankRows !== false,
      orderBpsc: s.orderBpsc || [], orderExc: s.orderExc || [],
      hraOrderPresets: s.hraOrderPresets || [],
      arrearFormatSettings: s.arrearFormatSettings || {},
      customFields: vf.customFields ? (s.customFields || []) : []
    };

    const payload = {
      settings: cleanSettings, teachers: cleanTeachers, presets: MBHS.state.presets || [],
      permissions: perms, visibleFields: vf, updatedAt: Date.now()
    };

    if (perms.viewArchive) {
      payload.archives = (MBHS.state.archives || []).slice(0, 6).map(a => ({
        id: a.id, label: a.label, savedAt: a.savedAt, bpscCount: a.bpscCount, excCount: a.excCount, settings: a.settings,
        teachers: (a.teachers || []).map(t => ({
          id: t.id, name: t.name, pdfTarget: t.pdfTarget, teacherClass: t.teacherClass,
          subType: t.subType, teacherId: t.teacherId, employeeId: t.employeeId || '', pran: t.pran,
          dojService: t.dojService, dojExclusive: t.dojExclusive || '', dojCurrent: t.dojCurrent, mobile: t.mobile,
          basicPay: t.basicPay, hraPct: t.hraPct || '10%', hra: t.hra || '', absenty: t.absenty || '', remarks: t.remarks || ''
        }))
      }));
    } else {
      payload.archives = [];
    }
    return payload;
  };

  MBHS.publishStaffMirror = async function (showAlert) {
    if (!MBHS.isMasterAdmin()) return;
    const sc = MBHS.state.settings.staffConfig;
    const staffPin = (sc && sc.staffPin || '').trim();
    if (!staffPin) { if (showAlert) MBHS.showToast('पहले नीचे Staff PIN दर्ज करके सेव करें'); return; }
    try {
      const nonce = 'n_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
      const payload = MBHS.buildSanitizedStaffPayload();
      payload.syncNonce = nonce;
      const batch = db.batch();
      batch.set(MBHS.adminNonceRef(), { nonce, updatedAt: Date.now() });
      batch.set(MBHS.staffMirrorRef(staffPin), payload);
      await batch.commit();
      if (showAlert) MBHS.showToast('✅ स्टाफ व्यू सुरक्षित रूप से सिंक हो गया!');
    } catch (err) {
      console.error('Staff mirror publish error:', err);
      if (showAlert) alert('स्टाफ व्यू सिंक नहीं हो सका:\n' + (err.message || err));
    }
  };

  /* ===== ADMIN & CO-ADMIN SAVE ===== */
  MBHS.saveAdminState = function (immediate = false) {
    if (MBHS.isApplyingRemote || !MBHS.isAdminOrCoAdmin()) return;
    MBHS.ensureOrderArrays();
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ settings: MBHS.state.settings, teachers: MBHS.state.teachers, presets: MBHS.state.presets }));
    } catch (e) {}

    MBHS.setSyncPill('saving', '🟡 क्लाउड सेव...');
    clearTimeout(MBHS.saveTimer);
    const pushFn = async () => {
      try {
        await MBHS.adminMainRef().set({
          settings: MBHS.state.settings,
          teachers: MBHS.state.teachers,
          presets: MBHS.state.presets,
          updatedBy: CLIENT_ID,
          updatedByRole: MBHS.role,
          updatedAt: Date.now()
        });
        MBHS.setSyncPill('synced', '🟢 लाइव सिंक');
        if (MBHS.isMasterAdmin()) {
          clearTimeout(MBHS.mirrorTimer);
          MBHS.mirrorTimer = setTimeout(() => {
            MBHS.syncSchoolConfigToSelfPortal();
            if (MBHS.state.settings.staffConfig && MBHS.state.settings.staffConfig.staffPin) MBHS.publishStaffMirror(false);
          }, 900);
        }
      } catch (err) {
        console.error('Cloud save error:', err);
        MBHS.setSyncPill('offline', '🔴 ऑफ़लाइन (लोकल)');
      }
    };
    if (immediate) pushFn();
    else MBHS.saveTimer = setTimeout(pushFn, 450);
  };

  MBHS.saveStaffDraft = async function (draftObj) {
    if (MBHS.role !== 'staff') return false;
    if (!MBHS.state.staffPermissions.allowStaffDraftSave) {
      MBHS.showToast('एडमिन ने क्लाउड ड्राफ्ट सेव बंद रखा है (आप सीधे प्रिंट निकाल सकते हैं)');
      return false;
    }
    try {
      MBHS.setSyncPill('saving', '🟡 ड्राफ्ट सेव...');
      await MBHS.staffDraftRef().set({ ...draftObj, savedAt: Date.now(), savedBy: 'Staff' });
      MBHS.setSyncPill('synced', '🟢 ड्राफ्ट सेव हुआ');
      MBHS.showToast('💾 आपका मासिक ड्राफ्ट क्लाउड में सेव हो गया!');
      return true;
    } catch (err) {
      MBHS.showToast('⚠️ ड्राफ्ट सेव नहीं हो सका (आप सीधे प्रिंट कर सकते हैं)');
      return false;
    }
  };

  MBHS.applyStaffDraftToAdmin = async function () {
    if (!MBHS.isAdminOrCoAdmin() || !MBHS.state.staffDraft) return;
    const d = MBHS.state.staffDraft;
    MBHS.pushUndo('स्टाफ ड्राफ्ट लागू');
    const s = MBHS.state.settings;
    if (d.month) s.month = d.month;
    if (d.year) s.year = d.year;
    if (d.letterBpsc !== undefined) s.letterBpsc = d.letterBpsc;
    if (d.dateBpsc !== undefined) s.dateBpsc = d.dateBpsc;
    if (d.letterExc !== undefined) s.letterExc = d.letterExc;
    if (d.dateExc !== undefined) s.dateExc = d.dateExc;
    if (d.absentyMap) MBHS.state.teachers.forEach(t => { if (d.absentyMap[t.id] !== undefined) t.absenty = d.absentyMap[t.id]; });
    if (d.remarksMap) MBHS.state.teachers.forEach(t => { if (d.remarksMap[t.id] !== undefined) t.remarks = d.remarksMap[t.id]; });
    MBHS.saveAdminState(true);
    MBHS.logActivity({ module: 'absenty', action: 'स्टाफ मासिक ड्राफ्ट लागू किया' });
    await MBHS.dismissStaffDraft();
    if (MBHS.onUpdateCb) MBHS.onUpdateCb('draft_applied');
    MBHS.showToast('✅ स्टाफ द्वारा भरा गया मासिक ड्राफ्ट लागू हो गया!');
  };

  MBHS.dismissStaffDraft = async function () {
    const sPin = MBHS.state.settings.staffConfig && MBHS.state.settings.staffConfig.staffPin;
    MBHS.state.staffDraft = null;
    if (sPin) { try { await MBHS.staffDraftRef(sPin).delete(); } catch (e) {} }
    if (MBHS.onUpdateCb) MBHS.onUpdateCb('draft_cleared');
  };

  /* ===== CLOUDINARY PHOTO & PDF UPLOAD ===== */
  MBHS.compressImageFile = function (file, maxW = 480, quality = 0.72) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
          let w = img.width, h = img.height;
          if (w > maxW) { h = Math.round(h * (maxW / w)); w = maxW; }
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          canvas.toBlob(blob => {
            if (!blob) return reject(new Error('Compression failed'));
            resolve(blob);
          }, 'image/jpeg', quality);
        };
        img.onerror = reject;
        img.src = ev.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  MBHS.uploadToCloudinary = async function (fileOrBlob, fileName, isPhoto) {
    const fd = new FormData();
    fd.append('file', fileOrBlob, fileName || 'upload');
    fd.append('upload_preset', CLOUDINARY.uploadPreset);
    const endpoint = isPhoto
      ? `https://api.cloudinary.com/v1_1/${CLOUDINARY.cloudName}/image/upload`
      : `https://api.cloudinary.com/v1_1/${CLOUDINARY.cloudName}/auto/upload`;
    const res = await fetch(endpoint, { method: 'POST', body: fd });
    if (!res.ok) throw new Error('Cloudinary upload failed: ' + await res.text());
    const data = await res.json();
    return { url: data.secure_url, publicId: data.public_id, format: data.format || '', bytes: data.bytes || 0 };
  };

  /* ===== PAYLOAD MERGERS & LISTENERS ===== */
  function mergeAdminPayload(data) {
    MBHS.isApplyingRemote = true;
    try {
      const incSet = data.settings || {};
      const mergedStaffCfg = {
        ...JSON.parse(JSON.stringify(DEFAULT_STAFF_CONFIG)),
        ...(incSet.staffConfig || {}),
        permissions: { ...DEFAULT_STAFF_CONFIG.permissions, ...((incSet.staffConfig && incSet.staffConfig.permissions) || {}) },
        visibleFields: { ...DEFAULT_STAFF_CONFIG.visibleFields, ...((incSet.staffConfig && incSet.staffConfig.visibleFields) || {}) }
      };
      const mergedCoAdminCfg = {
        ...JSON.parse(JSON.stringify(DEFAULT_COADMIN_CONFIG)),
        ...(incSet.coAdminConfig || {}),
        permissions: { ...DEFAULT_COADMIN_CONFIG.permissions, ...((incSet.coAdminConfig && incSet.coAdminConfig.permissions) || {}) }
      };
      MBHS.state.settings = {
        ...JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
        ...incSet,
        staffConfig: mergedStaffCfg,
        coAdminConfig: mergedCoAdminCfg
      };
      if (Array.isArray(data.teachers)) {
        MBHS.state.teachers = data.teachers.map(t => ({
          ...t,
          hraPct: t.hraPct || '10%',
          locked: !!t.locked,
          custom: t.custom || {},
          documents: Array.isArray(t.documents) ? t.documents : []
        }));
      }
      MBHS.state.presets = Array.isArray(data.presets) ? data.presets : [];
      MBHS.ensureOrderArrays();
    } finally {
      MBHS.isApplyingRemote = false;
    }
  }

  function mergeStaffPayload(data) {
    MBHS.isApplyingRemote = true;
    try {
      MBHS.state.settings = { ...JSON.parse(JSON.stringify(DEFAULT_SETTINGS)), ...(data.settings || {}) };
      MBHS.state.teachers = Array.isArray(data.teachers) ? data.teachers : [];
      MBHS.state.presets = Array.isArray(data.presets) ? data.presets : [];
      MBHS.state.archives = Array.isArray(data.archives) ? data.archives : [];
      MBHS.state.staffPermissions = { ...DEFAULT_STAFF_CONFIG.permissions, ...(data.permissions || {}) };
      MBHS.state.staffVisibleFields = { ...DEFAULT_STAFF_CONFIG.visibleFields, ...(data.visibleFields || {}) };
      MBHS.ensureOrderArrays();
    } finally {
      MBHS.isApplyingRemote = false;
    }
  }

  function clearUnsubs() {
    MBHS.unsubs.forEach(fn => { try { fn(); } catch (e) {} });
    MBHS.unsubs = [];
  }

  MBHS.startMonitorListeners = function () {
    if (MBHS.isMasterAdmin()) {
      MBHS.unsubs.push(
        MBHS.adminActivityCol().orderBy('createdAt', 'desc').limit(150).onSnapshot(snap => {
          const arr = [];
          snap.forEach(doc => arr.push({ id: doc.id, ...doc.data() }));
          MBHS.state.activityLogs = arr;
          MBHS.renderAdminMenuItems(); if (MBHS.onUpdateCb) MBHS.onUpdateCb('activity_logs');
        }, () => {})
      );
    }
    if (MBHS.isMasterAdmin() || MBHS.can('teacherApprovalsView')) {
      MBHS.unsubs.push(
        MBHS.teacherSelfCol().onSnapshot(snap => {
          const arr = [];
          snap.forEach(doc => arr.push({ id: doc.id, ...doc.data() }));
          MBHS.state.teacherSelfDocs = arr;
          MBHS.renderAdminMenuItems(); if (MBHS.onUpdateCb) MBHS.onUpdateCb('teacher_self');
        }, () => {})
      );
    }
    if (MBHS.isMasterAdmin() || MBHS.can('publicMonitorView')) {
      MBHS.unsubs.push(
        MBHS.publicArrearCol().onSnapshot(snap => {
          const arr = [];
          snap.forEach(doc => arr.push({ id: doc.id, ...doc.data() }));
          arr.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
          MBHS.state.publicUsers = arr;
          MBHS.renderAdminMenuItems(); if (MBHS.onUpdateCb) MBHS.onUpdateCb('public_users');
        }, () => {})
      );
    }
  };

  function startAdminListeners() {
    clearUnsubs();
    MBHS.unsubs.push(
      MBHS.adminMainRef().onSnapshot({ includeMetadataChanges: true }, snap => {
        if (!snap.exists) return;
        const d = snap.data();
        MBHS.setSyncPill(snap.metadata.fromCache ? 'offline' : 'synced', snap.metadata.fromCache ? '🟠 ऑफ़लाइन' : '🟢 लाइव सिंक');
        if (d.updatedBy === CLIENT_ID) return;
        mergeAdminPayload(d);
        if (MBHS.onUpdateCb) MBHS.onUpdateCb('remote_main');
        MBHS.showToast('🔄 क्लाउड से लाइव अपडेट प्राप्त हुआ');
      })
    );
    MBHS.unsubs.push(
      MBHS.adminArchivesCol().onSnapshot(snap => {
        const arr = [];
        snap.forEach(doc => arr.push({ id: doc.id, ...doc.data() }));
        arr.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
        MBHS.state.archives = arr;
        if (MBHS.onUpdateCb) MBHS.onUpdateCb('archives');
      }, () => {})
    );
    MBHS.unsubs.push(
      MBHS.adminReportsCol().onSnapshot(snap => {
        const arr = [];
        snap.forEach(doc => arr.push({ id: doc.id, ...doc.data() }));
        arr.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
        MBHS.state.reports = arr;
        if (MBHS.onUpdateCb) MBHS.onUpdateCb('reports');
      }, () => {})
    );
    MBHS.unsubs.push(
      MBHS.adminArrearsCol().onSnapshot(snap => {
        const map = {};
        snap.forEach(doc => { map[doc.id] = { id: doc.id, ...doc.data() }; });
        MBHS.state.arrears = map;
        if (MBHS.onUpdateCb) MBHS.onUpdateCb('arrears');
      }, () => {})
    );
    const sPin = MBHS.state.settings.staffConfig && MBHS.state.settings.staffConfig.staffPin;
    if (sPin) {
      MBHS.unsubs.push(
        MBHS.staffDraftRef(sPin).onSnapshot(snap => {
          MBHS.state.staffDraft = snap.exists ? snap.data() : null;
          if (MBHS.onUpdateCb) MBHS.onUpdateCb('staff_draft');
        }, () => {})
      );
    }
    MBHS.startMonitorListeners();
  }

  function startStaffListeners() {
    clearUnsubs();
    MBHS.unsubs.push(
      MBHS.staffMirrorRef().onSnapshot({ includeMetadataChanges: true }, snap => {
        if (!snap.exists) return;
        MBHS.setSyncPill(snap.metadata.fromCache ? 'offline' : 'synced', snap.metadata.fromCache ? '🟠 ऑफ़लाइन' : '🟢 लाइव सिंक');
        mergeStaffPayload(snap.data());
        MBHS.renderGlobalNav();
        if (MBHS.onUpdateCb) MBHS.onUpdateCb('remote_staff');
      })
    );
    MBHS.unsubs.push(
      MBHS.staffDraftRef().onSnapshot(snap => {
        MBHS.state.staffDraft = snap.exists ? snap.data() : null;
        if (MBHS.onUpdateCb) MBHS.onUpdateCb('staff_draft');
      }, () => {})
    );
  }

  /* ===== UNIFIED SHELL ===== */
  MBHS.switchLoginTab = function (tab) {
    const pinPane = document.getElementById('login-pane-pin');
    const emailPane = document.getElementById('login-pane-email');
    const b1 = document.getElementById('ltab-pin');
    const b2 = document.getElementById('ltab-email');
    if (pinPane) pinPane.classList.toggle('hidden', tab !== 'pin');
    if (emailPane) emailPane.classList.toggle('hidden', tab !== 'email');
    if (b1) b1.classList.toggle('active', tab === 'pin');
    if (b2) b2.classList.toggle('active', tab === 'email');
    const errEl = document.getElementById('pin-err');
    if (errEl) errEl.textContent = '';
  };

  MBHS.mountShell = function (pageName) {
    MBHS.activePage = pageName;
    MBHS.injectAdminMenuStyle();
    if (!document.getElementById('pin-overlay')) {
      const ov = document.createElement('div');
      ov.id = 'pin-overlay';
      ov.className = 'pin-overlay';
      ov.innerHTML = `
        <div class="pin-card">
          <div class="pin-icon">🔐</div>
          <h2>मानो बैजनाथ +2 उच्च विद्यालय</h2>
          <p>कुल्हड़िया, कोईलवर (भोजपुर) — डिजिटल स्कूल पोर्टल</p>

          <div class="auth-tabs">
            <button type="button" class="auth-tab-btn active" id="ltab-pin" onclick="MBHS.switchLoginTab('pin')">🔑 पोर्टल PIN</button>
            <button type="button" class="auth-tab-btn" id="ltab-email" onclick="MBHS.switchLoginTab('email')">👤 Master / Co-Admin ईमेल</button>
          </div>

          <div id="login-pane-pin">
            <input type="password" inputmode="numeric" id="pin-input" class="pin-input" placeholder="••••••" autocomplete="off" />
            <label class="pin-remember">
              <input type="checkbox" id="pin-remember" checked />
              इस डिवाइस पर PIN याद रखें
            </label>
            <button class="btn btn-primary" id="pin-submit-btn" style="width:100%; padding:11px; font-size:0.93rem;">
              🔓 PIN से लॉग-इन करें
            </button>
          </div>

          <div id="login-pane-email" class="hidden" style="text-align:left;">
            <div class="field" style="margin-bottom:8px;">
              <label>एडमिन / Co-Admin ईमेल</label>
              <input type="email" id="email-login-addr" placeholder="admin@gmail.com" autocomplete="username" />
            </div>
            <div class="field" style="margin-bottom:8px;">
              <label>पासवर्ड</label>
              <input type="password" id="email-login-pass" placeholder="••••••••" autocomplete="current-password" />
            </div>
            <div class="field" style="margin-bottom:10px;">
              <label>पोर्टल कोड (Admin PIN — डेटाबेस लिंक हेतु)</label>
              <input type="password" inputmode="numeric" id="email-login-pin" placeholder="6-अंकों का पोर्टल कोड" autocomplete="off" />
            </div>
            <button class="btn btn-purple" id="email-submit-btn" style="width:100%; padding:11px; font-size:0.91rem;">
              🔐 ईमेल से लॉग-इन करें
            </button>
          </div>

          <div class="pin-err" id="pin-err"></div>

          <div class="pin-hint" style="display:flex; flex-direction:column; gap:5px; align-items:center;">
            <span>• Admin / Staff PIN या Master / Co-Admin Email से लॉग-इन करें।</span>
            <div style="display:flex; gap:8px; flex-wrap:wrap; justify-content:center; margin-top:4px;">
              <a href="teacher.html" style="color:#1d4ed8; font-weight:700; text-decoration:none;">👨‍🏫 स्कूल शिक्षक लॉग-इन</a>
              <span>•</span>
              <a href="bihar-arrear.html" style="color:#047857; font-weight:700; text-decoration:none;">🌐 अन्य विद्यालय एरियर</a>
            </div>
          </div>
        </div>
      `;
      document.body.prepend(ov);
      document.getElementById('pin-submit-btn').addEventListener('click', () => MBHS.submitPin());
      document.getElementById('pin-input').addEventListener('keydown', e => { if (e.key === 'Enter') MBHS.submitPin(); });
      document.getElementById('email-submit-btn').addEventListener('click', () => MBHS.submitEmailLogin());
      document.getElementById('email-login-pin').addEventListener('keydown', e => { if (e.key === 'Enter') MBHS.submitEmailLogin(); });
    }

    const shell = document.getElementById('app-shell');
    if (shell && !document.getElementById('mbhs-topbar')) {
      const hdr = document.createElement('div');
      hdr.id = 'mbhs-topbar';
      hdr.className = 'no-print';
      hdr.innerHTML = `
        <header class="topbar">
          <div class="topbar-inner">
            <div class="brand">
              <h1>
                🏫 मानो बैजनाथ +2 उच्च विद्यालय, कुल्हड़िया
                <span class="sync-pill" id="sync-pill">⏳ कनेक्ट...</span>
                <span class="badge badge-purple hidden" id="role-badge-pill"></span>
              </h1>
              <p id="header-school-subtitle">प्रखंड शिक्षा पदाधिकारी कोईलवर, भोजपुर • डिजिटल पोर्टल</p>
            </div>
            <div class="top-actions" id="top-actions-slot">
              <div class="admin-menu-wrap hidden" id="admin-menu-wrap">
                <button type="button" class="btn btn-purple btn-sm" id="btn-admin-menu" onclick="MBHS.toggleAdminMenu(event)">👑 एडमिन मेन्यू ▾</button>
                <div class="admin-menu-dd hidden" id="admin-menu-dd"></div>
              </div>
              <button class="btn btn-dark btn-sm hidden" id="btn-global-undo" onclick="MBHS.undo()" title="पिछला बदलाव वापस लाएँ" disabled>↩️ Undo</button>
              <button class="btn btn-dark btn-sm hidden" id="btn-global-redo" onclick="MBHS.redo()" title="अगला बदलाव लाएँ" disabled>↪️ Redo</button>
              <a class="btn btn-primary btn-sm" href="absenty.html">🖨️ अनुपस्थिति PDF</a>
              <button class="btn btn-dark btn-sm" onclick="MBHS.lockNow()" title="लॉग-आउट / लॉक करें">🔐 लॉक</button>
            </div>
          </div>
        </header>
        <nav class="global-nav">
          <div class="global-nav-inner" id="global-nav-links"></div>
        </nav>
      `;
      shell.prepend(hdr);
    }
  };


  /* ===== GLOBAL ADMIN POWER MENU DROPDOWN (ACCESSIBLE FROM EVERY PAGE!) ===== */
  MBHS.injectAdminMenuStyle = function () {
    if (document.getElementById('mbhs-admin-menu-css')) return;
    const st = document.createElement('style');
    st.id = 'mbhs-admin-menu-css';
    st.textContent = `
      .admin-menu-wrap { position: relative; display: inline-flex; }
      .admin-menu-dd {
        position: absolute; top: calc(100% + 6px); right: 0; width: 278px; max-width: 92vw;
        background: #ffffff; color: #0f172a; border: 1.5px solid #cbd5e1; border-radius: 12px;
        box-shadow: 0 16px 38px rgba(15, 23, 42, 0.34); padding: 6px; z-index: 260;
      }
      .admin-menu-hdr {
        padding: 7px 9px; font-size: 0.74rem; font-weight: 800; color: #4c1d95;
        background: #f5f3ff; border-radius: 8px; margin-bottom: 5px;
        display: flex; justify-content: space-between; align-items: center;
      }
      .admin-menu-item {
        width: 100%; text-align: left; border: none; background: transparent; color: #0f172a;
        padding: 8px 9px; border-radius: 8px; font-size: 0.8rem; font-weight: 700; cursor: pointer;
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        font-family: inherit; text-decoration: none;
      }
      .admin-menu-item:hover { background: #eff6ff; color: #1e40af; }
      .admin-menu-sep { height: 1px; background: #e2e8f0; margin: 5px 4px; }
    `;
    document.head.appendChild(st);
  };

  MBHS.toggleAdminMenu = function (ev) {
    if (ev) ev.stopPropagation();
    const dd = document.getElementById('admin-menu-dd');
    if (!dd) return;
    MBHS.renderAdminMenuItems();
    dd.classList.toggle('hidden');
  };

  MBHS.goAdminPanel = function (secKey) {
    const dd = document.getElementById('admin-menu-dd');
    if (dd) dd.classList.add('hidden');
    if (MBHS.activePage === 'index' && typeof global.openAdminSection === 'function') {
      global.openAdminSection(secKey);
    } else {
      location.href = 'index.html#' + encodeURIComponent(secKey);
    }
  };

  MBHS.renderAdminMenuItems = function () {
    const wrap = document.getElementById('admin-menu-wrap');
    const dd = document.getElementById('admin-menu-dd');
    if (!wrap || !dd) return;
    const isMaster = MBHS.isMasterAdmin();
    const isCo = MBHS.role === 'coadmin';
    wrap.classList.toggle('hidden', !(isMaster || isCo));
    if (!(isMaster || isCo)) return;

    const logsCnt = (MBHS.state.activityLogs || []).length;
    const pubCnt = (MBHS.state.publicUsers || []).length;
    const pendSelfCnt = (MBHS.state.teacherSelfDocs || []).filter(sd => {
      const a = sd.autoFillPatch && Object.keys(sd.autoFillPatch.fields || {}).length > 0;
      const p = sd.pendingApproval && Object.keys(sd.pendingApproval.fields || {}).length > 0;
      const d = sd.autoFillPatch && Array.isArray(sd.autoFillPatch.newDocs) && sd.autoFillPatch.newDocs.length > 0;
      return a || p || d || (sd.arrearUpdatedByTeacher && sd.arrearData);
    }).length;
    const authLinked = !!(auth && auth.currentUser);

    const items = [];
    if (isMaster) {
      items.push(`<button type="button" class="admin-menu-item" onclick="MBHS.goAdminPanel('coadmin')"><span>👑 Master Auth व Co-Admin</span><span class="badge ${authLinked ? 'badge-green' : 'badge-warn'}">${authLinked ? 'लिंक्ड' : 'लिंक करें'}</span></button>`);
      items.push(`<button type="button" class="admin-menu-item" onclick="MBHS.goAdminPanel('logs')"><span>📜 Activity Log एवं Revert</span><span class="badge badge-warn">${logsCnt}</span></button>`);
    }
    if (isMaster || MBHS.can('teacherApprovalsView')) {
      items.push(`<button type="button" class="admin-menu-item" onclick="MBHS.goAdminPanel('self')"><span>👨‍🏫 शिक्षक सेल्फ-पोर्टल व अपडेट</span><span class="badge ${pendSelfCnt ? 'badge-red' : 'badge-blue'}">${pendSelfCnt}</span></button>`);
    }
    if (isMaster || MBHS.can('publicMonitorView')) {
      items.push(`<button type="button" class="admin-menu-item" onclick="MBHS.goAdminPanel('public')"><span>🌐 बाहरी शिक्षक मॉनिटर</span><span class="badge badge-purple">${pubCnt}</span></button>`);
    }
    if (isMaster) {
      items.push(`<button type="button" class="admin-menu-item" onclick="MBHS.goAdminPanel('staff')"><span>🔐 स्टाफ PIN एवं अनुमतियाँ</span><span>⚙️</span></button>`);
      items.push(`<button type="button" class="admin-menu-item" onclick="MBHS.goAdminPanel('settings')"><span>🏫 विद्यालय एवं मासिक सेटिंग्स</span><span>⚙️</span></button>`);
      items.push(`<button type="button" class="admin-menu-item" onclick="MBHS.goAdminPanel('archives')"><span>🗄️ मासिक आर्काइव</span><span class="badge badge-blue">${(MBHS.state.archives || []).length}</span></button>`);
      items.push(`<button type="button" class="admin-menu-item" onclick="MBHS.goAdminPanel('rules')"><span>📋 Firebase Firestore Rules</span><span>🔑</span></button>`);
    }
    items.push(`<div class="admin-menu-sep"></div>`);
    items.push(`<button type="button" class="admin-menu-item" onclick="MBHS.openShareLinksModal('teacher')"><span>📲 WhatsApp पर पोर्टल लिंक शेयर</span><span>↗️</span></button>`);
    items.push(`<a class="admin-menu-item" href="teacher.html" target="_blank"><span>🔗 स्कूल शिक्षक पोर्टल खोलें</span><span>↗️</span></a>`);
    items.push(`<a class="admin-menu-item" href="bihar-arrear.html" target="_blank"><span>🔗 अन्य विद्यालय एरियर पोर्टल</span><span>↗️</span></a>`);

    dd.innerHTML = `<div class="admin-menu-hdr"><span>${isMaster ? '👑 Master Admin कंट्रोल' : '🤝 Co-Admin मेन्यू'}</span><span>${authLinked ? 'Auth ✅' : 'PIN'}</span></div>` + items.join('');
  };

  document.addEventListener('click', () => {
    const dd = document.getElementById('admin-menu-dd');
    if (dd) dd.classList.add('hidden');
  });

  MBHS.renderGlobalNav = function () {
    const navEl = document.getElementById('global-nav-links');
    if (!navEl) return;
    const isMaster = MBHS.isMasterAdmin();
    const isCo = MBHS.role === 'coadmin';
    const perms = MBHS.state.staffPermissions || {};
    const links = [];

    if (isMaster) {
      links.push({ page: 'index', href: 'index.html', label: '👥 मास्टर प्रोफ़ाइल एवं एडमिन' });
      links.push({ page: 'absenty', href: 'absenty.html', label: '📄 अनुपस्थिति विवरणी (PDF)' });
      links.push({ page: 'print-builder', href: 'print-builder.html', label: '🖨️ एडवांस्ड प्रिंट एवं Excel' });
      links.push({ page: 'arrear', href: 'arrear.html', label: '💰 एरियर, पे-स्लिप एवं शपथ पत्र' });
    } else if (isCo) {
      if (MBHS.can('directoryView')) links.push({ page: 'index', href: 'index.html', label: '👥 शिक्षक सूची (Co-Admin)' });
      if (MBHS.can('absentyView')) links.push({ page: 'absenty', href: 'absenty.html', label: '📄 अनुपस्थिति विवरणी (PDF)' });
      if (MBHS.can('printBuilderView')) links.push({ page: 'print-builder', href: 'print-builder.html', label: '🖨️ प्रिंट एवं Excel' });
      if (MBHS.can('arrearView')) links.push({ page: 'arrear', href: 'arrear.html', label: '💰 एरियर एवं शपथ पत्र' });
    } else {
      links.push({ page: 'staff', href: 'staff.html', label: '🏠 डैशबोर्ड' });
      if (perms.viewAbsenty !== false) links.push({ page: 'absenty', href: 'absenty.html', label: '📄 अनुपस्थिति विवरणी (PDF)' });
      if (perms.viewPrintBuilder) links.push({ page: 'print-builder', href: 'print-builder.html', label: '🖨️ प्रिंट एवं Excel' });
      if (perms.viewArrear) links.push({ page: 'arrear', href: 'arrear.html', label: '💰 एरियर एवं शपथ पत्र' });
    }

    navEl.innerHTML = links.map(l =>
      `<a class="nav-link ${MBHS.activePage === l.page ? 'active' : ''}" href="${l.href}">${l.label}</a>`
    ).join('');

    const uBtn = document.getElementById('btn-global-undo');
    const rBtn = document.getElementById('btn-global-redo');
    const showUndo = isMaster || (isCo && (MBHS.can('directoryEdit') || MBHS.can('absentyEdit')));
    if (uBtn) uBtn.classList.toggle('hidden', !showUndo);
    if (rBtn) rBtn.classList.toggle('hidden', !showUndo);
    MBHS.refreshUndoButtons();

    const rb = document.getElementById('role-badge-pill');
    if (rb) {
      if (isCo) { rb.textContent = '🤝 Co-Admin'; rb.classList.remove('hidden'); }
      else if (isMaster && auth && auth.currentUser) { rb.textContent = '👑 Master Auth'; rb.classList.remove('hidden'); }
      else rb.classList.add('hidden');
    }
    MBHS.renderAdminMenuItems();
  };

  MBHS.checkPagePermissionAndRoute = function () {
    const page = MBHS.activePage;
    if (MBHS.role === 'admin') {
      if (page === 'staff' && !location.search.includes('preview=staff')) { location.replace('index.html'); return false; }
      return true;
    }
    if (MBHS.role === 'coadmin') {
      const cc = MBHS.state.settings.coAdminConfig || DEFAULT_COADMIN_CONFIG;
      if (!cc.enabled) {
        alert('Master Admin ने Co-Admin एक्सेस को अभी बंद (Paused) रखा है।');
        MBHS.lockNow();
        return false;
      }
      if (page === 'index' && !MBHS.can('directoryView')) { location.replace('absenty.html'); return false; }
      if (page === 'absenty' && !MBHS.can('absentyView')) { location.replace('index.html'); return false; }
      if (page === 'print-builder' && !MBHS.can('printBuilderView')) { location.replace('index.html'); return false; }
      if (page === 'arrear' && !MBHS.can('arrearView')) { location.replace('index.html'); return false; }
      return true;
    }
    const perms = MBHS.state.staffPermissions || {};
    if (page === 'index') { location.replace('staff.html'); return false; }
    if (page === 'absenty' && perms.viewAbsenty === false) { location.replace('staff.html'); return false; }
    if (page === 'print-builder' && !perms.viewPrintBuilder) { location.replace('staff.html'); return false; }
    if (page === 'arrear' && !perms.viewArrear) { location.replace('staff.html'); return false; }
    return true;
  };

  MBHS.submitEmailLogin = async function (savedObj) {
    const errEl = document.getElementById('pin-err');
    const btn = document.getElementById('email-submit-btn');
    if (!auth) { if (errEl) errEl.textContent = '⚠️ Firebase Auth स्क्रिप्ट लोड नहीं हुई है।'; return; }
    const email = (savedObj ? savedObj.email : (document.getElementById('email-login-addr')?.value || '')).trim().toLowerCase();
    const pass = savedObj ? '' : (document.getElementById('email-login-pass')?.value || '');
    const pin = (savedObj ? savedObj.pin : (document.getElementById('email-login-pin')?.value || '')).trim();
    if (!email || !pin || (!savedObj && !pass)) {
      if (errEl) errEl.textContent = 'कृपया ईमेल, पासवर्ड और पोर्टल कोड तीनों भरें।';
      return;
    }
    if (errEl) errEl.textContent = '';
    if (btn) { btn.disabled = true; btn.textContent = '⏳ सत्यापन हो रहा है...'; }

    try {
      if (!savedObj) await auth.signInWithEmailAndPassword(email, pass);
      else if (!auth.currentUser) throw new Error('AUTH_EXPIRED');

      const userEmail = (auth.currentUser.email || email).toLowerCase();
      const adminSnap = await db.collection('mbhs_absentee').doc(pin).collection('portal').doc('main').get();
      if (!adminSnap.exists) throw new Error('PORTAL_NOT_FOUND');

      mergeAdminPayload(adminSnap.data());
      const cc = MBHS.state.settings.coAdminConfig || DEFAULT_COADMIN_CONFIG;
      const coEmail = String(cc.coAdminEmail || '').trim().toLowerCase();
      const isCo = coEmail && userEmail === coEmail;

      MBHS.role = isCo ? 'coadmin' : 'admin';
      MBHS.pin = pin;
      MBHS.actorEmail = userEmail;
      MBHS.actorName = isCo ? (cc.coAdminName || 'Co-Admin') : 'Master Admin';

      const sess = { role: MBHS.role, pin, mode: 'email', email: userEmail };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(sess));
      localStorage.setItem(REMEMBER_KEY, JSON.stringify(sess));

      if (!MBHS.checkPagePermissionAndRoute()) return;
      startAdminListeners();
      if (isCo) MBHS.logActivity({ module: 'auth', action: 'Co-Admin लॉग-इन' });

      document.getElementById('pin-overlay').classList.add('hidden');
      document.getElementById('app-shell').classList.remove('hidden');
      MBHS.renderGlobalNav();
      MBHS.setSyncPill('synced', '🟢 लाइव सिंक');
      const subEl = document.getElementById('header-school-subtitle');
      if (subEl && MBHS.state.settings.schoolName) subEl.textContent = `${MBHS.state.settings.schoolName} • BEO ${MBHS.state.settings.blockName || 'कोईलवर'}, ${MBHS.state.settings.districtName || 'भोजपुर'}`;
      if (MBHS._onReady) MBHS._onReady();
    } catch (err) {
      console.error('Email login error:', err);
      if (errEl) {
        if (err.message === 'AUTH_EXPIRED') errEl.textContent = 'सत्र समाप्त हुआ — कृपया पुनः पासवर्ड डालें।';
        else if (err.message === 'PORTAL_NOT_FOUND') errEl.textContent = '❌ गलत पोर्टल कोड (Admin PIN)।';
        else errEl.textContent = '❌ लॉग-इन विफल: ' + (err.message || err);
      }
      if (savedObj) {
        sessionStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(REMEMBER_KEY);
        MBHS.switchLoginTab('email');
      }
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '🔐 ईमेल से लॉग-इन करें'; }
    }
  };

  MBHS.linkMasterEmail = async function (email, pass) {
    if (!auth) throw new Error('Firebase Auth उपलब्ध नहीं है');
    await auth.signInWithEmailAndPassword(email.trim(), pass);
    MBHS.actorEmail = auth.currentUser.email || email.trim();
    MBHS.actorName = 'Master Admin';
    if (MBHS.state.settings.coAdminConfig && !MBHS.state.settings.coAdminConfig.masterEmail) {
      MBHS.state.settings.coAdminConfig.masterEmail = MBHS.actorEmail;
      MBHS.saveAdminState(true);
    }
    MBHS.renderGlobalNav();
    MBHS.startMonitorListeners();
    return MBHS.actorEmail;
  };

  MBHS.submitPin = async function (prefilledPin) {
    const inp = document.getElementById('pin-input');
    const errEl = document.getElementById('pin-err');
    const btn = document.getElementById('pin-submit-btn');
    const pin = (prefilledPin !== undefined ? prefilledPin : (inp ? inp.value : '')).trim();
    if (!pin) { if (errEl) errEl.textContent = 'कृपया PIN दर्ज करें।'; return; }
    if (errEl) errEl.textContent = '';
    if (btn) { btn.disabled = true; btn.textContent = '⏳ सत्यापन हो रहा है...'; }

    try {
      let authenticatedRole = null, adminSnap = null, staffSnap = null;
      try {
        adminSnap = await db.collection('mbhs_absentee').doc(pin).collection('portal').doc('main').get();
        authenticatedRole = 'admin';
      } catch (e1) {
        const isPermErr = e1 && (e1.code === 'permission-denied' || String(e1.message).toLowerCase().includes('permission'));
        if (!isPermErr) throw e1;
        try {
          staffSnap = await db.collection('mbhs_staff').doc(pin).collection('mirror').doc('data').get();
          authenticatedRole = 'staff';
        } catch (e2) {
          throw new Error('INVALID_PIN');
        }
      }

      MBHS.role = authenticatedRole;
      MBHS.pin = pin;
      MBHS.actorName = authenticatedRole === 'admin' ? 'Master Admin' : 'Staff';
      if (auth && auth.currentUser) MBHS.actorEmail = auth.currentUser.email || '';

      const remember = document.getElementById('pin-remember') ? document.getElementById('pin-remember').checked : true;
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ role: authenticatedRole, pin, mode: 'pin' }));
      if (remember) localStorage.setItem(REMEMBER_KEY, JSON.stringify({ role: authenticatedRole, pin, mode: 'pin' }));
      else localStorage.removeItem(REMEMBER_KEY);

      if (authenticatedRole === 'admin') {
        if (adminSnap && adminSnap.exists) {
          mergeAdminPayload(adminSnap.data());
        } else {
          MBHS.state.settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
          MBHS.state.teachers = [];
          await MBHS.adminMainRef().set({
            settings: MBHS.state.settings, teachers: [], presets: [],
            updatedBy: CLIENT_ID, updatedAt: Date.now()
          });
        }
        if (!MBHS.checkPagePermissionAndRoute()) return;
        startAdminListeners();
      } else {
        if (!staffSnap || !staffSnap.exists) throw new Error('STAFF_NOT_PUBLISHED');
        mergeStaffPayload(staffSnap.data());
        if (!MBHS.checkPagePermissionAndRoute()) return;
        startStaffListeners();
      }

      document.getElementById('pin-overlay').classList.add('hidden');
      document.getElementById('app-shell').classList.remove('hidden');
      MBHS.renderGlobalNav();
      MBHS.setSyncPill('synced', '🟢 लाइव सिंक');
      const subEl = document.getElementById('header-school-subtitle');
      if (subEl && MBHS.state.settings.schoolName) {
        subEl.textContent = `${MBHS.state.settings.schoolName} • BEO ${MBHS.state.settings.blockName || 'कोईलवर'}, ${MBHS.state.settings.districtName || 'भोजपुर'}`;
      }
      if (MBHS._onReady) MBHS._onReady();
    } catch (err) {
      console.error('Auth error:', err);
      MBHS.role = null; MBHS.pin = '';
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(REMEMBER_KEY);
      if (err.message === 'INVALID_PIN') { if (errEl) errEl.textContent = '❌ गलत PIN! कृपया सही PIN दर्ज करें।'; }
      else if (err.message === 'STAFF_NOT_PUBLISHED') { if (errEl) errEl.textContent = '⚠️ स्टाफ व्यू अभी एडमिन द्वारा सिंक नहीं किया गया है।'; }
      else { if (errEl) errEl.textContent = '⚠️ कनेक्शन त्रुटि: ' + (err.message || 'पुनः प्रयास करें'); }
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '🔓 PIN से लॉग-इन करें'; }
    }
  };

  MBHS.lockNow = function () {
    clearUnsubs();
    MBHS.role = null; MBHS.pin = ''; MBHS.actorEmail = '';
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(REMEMBER_KEY);
    if (auth && auth.currentUser) { auth.signOut().catch(() => {}); }
    location.reload();
  };

  MBHS.boot = function (pageName, onReady, onUpdate) {
    MBHS._onReady = onReady;
    MBHS.onUpdateCb = onUpdate;
    MBHS.mountShell(pageName);

    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(REMEMBER_KEY) || 'null'); } catch (e) {}

    if (saved && saved.mode === 'email' && saved.pin && auth) {
      let handled = false;
      const unsubAuth = auth.onAuthStateChanged(user => {
        if (handled) return;
        handled = true;
        unsubAuth();
        if (user) {
          MBHS.submitEmailLogin(saved);
        } else {
          MBHS.switchLoginTab('email');
          const emEl = document.getElementById('email-login-addr');
          const pEl = document.getElementById('email-login-pin');
          if (emEl) emEl.value = saved.email || '';
          if (pEl) pEl.value = saved.pin || '';
        }
      });
    } else if (saved && saved.pin) {
      const inp = document.getElementById('pin-input');
      if (inp) inp.value = saved.pin;
      MBHS.submitPin(saved.pin);
    } else {
      const inp = document.getElementById('pin-input');
      if (inp) inp.focus();
    }
  };

  global.MBHS = MBHS;
})(window);
