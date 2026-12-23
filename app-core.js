/* ===== MBHS KULHARIA — SHARED CORE ENGINE (ZERO-DATA, DUAL-PIN, FIRESTORE + CLOUDINARY) ===== */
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

  const DEFAULT_SETTINGS = {
    schoolName: 'मानो बैजनाथ +2 उच्च विद्यालय, कुल्हड़िया',
    sankulName: 'CRC MANO BAIJNATH HIGH (+2) SCHOOL KULHARIA',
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
    topMarginCm: 0.6,
    hraMode: 'pct',
    notesMode: 'every',
    nameCase: 'upper',
    padBlankRows: true,
    masterLock: 'OFF',
    orderBpsc: [],
    orderExc: [],
    customFields: [],
    hraOrderPresets: [],
    staffConfig: JSON.parse(JSON.stringify(DEFAULT_STAFF_CONFIG))
  };

  const MBHS = {
    db,
    CLOUDINARY,
    CLIENT_ID,
    DEFAULT_SETTINGS,
    DEFAULT_STAFF_CONFIG,
    role: null,        // 'admin' | 'staff'
    pin: '',
    activePage: '',
    staffPreviewMode: false,
    isApplyingRemote: false,
    saveTimer: null,
    mirrorTimer: null,
    unsubs: [],
    undoStack: [],
    redoStack: [],
    onUpdateCb: null,
    state: {
      settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
      teachers: [],
      presets: [],
      archives: [],
      reports: [],
      arrears: {},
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
    el._t = setTimeout(() => el.classList.remove('show'), 2700);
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

  /* ===== INDIAN NUMBER TO WORDS (ENGLISH) ===== */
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

  /* ===== LOCK & SMART AUTO-CLEAR ALERTS ===== */
  MBHS.isFieldLocked = function (teacher, field) {
    if (MBHS.role === 'staff') {
      const allowAbs = MBHS.state.staffPermissions && MBHS.state.staffPermissions.allowStaffEditAbsenty;
      if (allowAbs && (field === 'absenty' || field === 'remarks')) return false;
      return true;
    }
    const ml = MBHS.state.settings.masterLock || 'OFF';
    if (ml === 'FULL') return true;
    if (teacher && teacher.locked) return true;
    if (ml === 'ABSENTY_ONLY') return !(field === 'absenty' || field === 'remarks');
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
    if (!t.teacherId) missing.push('Teacher ID');
    if (!t.pran) missing.push('PRAN');
    if (!t.dojService) missing.push('DOJ Service');
    if (!t.basicPay) missing.push('Basic Pay');
    if (missing.length) {
      alerts.push({ type: 'missing', text: 'खाली फ़ील्ड: ' + missing.join(', '), dismissible: false });
    }
    // Check Basic vs HRA consistency only if user hasn't dismissed note
    if (t.note && !t.noteDismissed) {
      // Auto-suppress obsolete "नया जुड़ा" note once fields are complete!
      const isNewNote = t.note.includes('नया जुड़ा') || t.note.includes('नए Excel से जुड़ा');
      if (!isNewNote || missing.length > 0) {
        alerts.push({ type: 'note', text: t.note, dismissible: true });
      }
    }
    return alerts;
  };

  /* ===== INDEPENDENT ORDERING (MASTER A-Z, BPSC, EXC) ===== */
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
    if (MBHS.role !== 'admin') return false;
    MBHS.ensureOrderArrays();
    const key = type === 'EXC' ? 'orderExc' : 'orderBpsc';
    const arr = MBHS.state.settings[key];
    const idx = arr.indexOf(teacherId);
    const swapIdx = idx + delta;
    if (idx < 0 || swapIdx < 0 || swapIdx >= arr.length) return false;
    MBHS.pushUndo('क्रम बदलाव');
    const tmp = arr[idx];
    arr[idx] = arr[swapIdx];
    arr[swapIdx] = tmp;
    MBHS.saveAdminState(true);
    return true;
  };

  MBHS.sortGroup = function (type, mode) {
    if (MBHS.role !== 'admin' || !mode) return false;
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
    return true;
  };

  /* ===== UNDO / REDO (25-STEP SNAPSHOT STACK) ===== */
  MBHS.pushUndo = function (label) {
    if (MBHS.role !== 'admin') return;
    if (MBHS.state.settings.masterLock === 'FULL') return;
    MBHS.undoStack.push({
      label: label || 'बदलाव',
      snapshot: JSON.stringify({
        settings: MBHS.state.settings,
        teachers: MBHS.state.teachers,
        presets: MBHS.state.presets
      })
    });
    if (MBHS.undoStack.length > 25) MBHS.undoStack.shift();
    MBHS.redoStack = [];
    MBHS.refreshUndoButtons();
  };

  MBHS.undo = function () {
    if (MBHS.role !== 'admin' || !MBHS.undoStack.length) return;
    if (MBHS.state.settings.masterLock === 'FULL') {
      MBHS.showToast('🔒 पूर्ण लॉक चालू है — Undo से पहले लॉक खोलें');
      return;
    }
    const prev = MBHS.undoStack.pop();
    MBHS.redoStack.push({
      label: prev.label,
      snapshot: JSON.stringify({
        settings: MBHS.state.settings,
        teachers: MBHS.state.teachers,
        presets: MBHS.state.presets
      })
    });
    const parsed = JSON.parse(prev.snapshot);
    MBHS.state.settings = parsed.settings;
    MBHS.state.teachers = parsed.teachers;
    MBHS.state.presets = parsed.presets;
    MBHS.saveAdminState(true);
    MBHS.refreshUndoButtons();
    if (MBHS.onUpdateCb) MBHS.onUpdateCb('undo');
    MBHS.showToast(`↩️ Undo किया गया (${prev.label})`);
  };

  MBHS.redo = function () {
    if (MBHS.role !== 'admin' || !MBHS.redoStack.length) return;
    if (MBHS.state.settings.masterLock === 'FULL') {
      MBHS.showToast('🔒 पूर्ण लॉक चालू है — Redo से पहले लॉक खोलें');
      return;
    }
    const next = MBHS.redoStack.pop();
    MBHS.undoStack.push({
      label: next.label,
      snapshot: JSON.stringify({
        settings: MBHS.state.settings,
        teachers: MBHS.state.teachers,
        presets: MBHS.state.presets
      })
    });
    const parsed = JSON.parse(next.snapshot);
    MBHS.state.settings = parsed.settings;
    MBHS.state.teachers = parsed.teachers;
    MBHS.state.presets = parsed.presets;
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

  MBHS.staffMirrorRef = (sPin) => db.collection('mbhs_staff').doc(sPin || MBHS.pin).collection('mirror').doc('data');
  MBHS.staffDraftRef = (sPin) => db.collection('mbhs_staff').doc(sPin || MBHS.pin).collection('draft').doc('monthly');

  /* ===== SANITIZE & PUBLISH STAFF MIRROR (ATOMIC BATCH WITH SYNC NONCE) ===== */
  MBHS.buildSanitizedStaffPayload = function () {
    const sc = MBHS.state.settings.staffConfig || DEFAULT_STAFF_CONFIG;
    const perms = { ...DEFAULT_STAFF_CONFIG.permissions, ...(sc.permissions || {}) };
    const vf = { ...DEFAULT_STAFF_CONFIG.visibleFields, ...(sc.visibleFields || {}) };
    MBHS.ensureOrderArrays();

    const cleanTeachers = MBHS.state.teachers.map(t => {
      const out = {
        id: t.id,
        pdfTarget: t.pdfTarget,
        origTarget: t.origTarget || t.pdfTarget
      };
      // Absentee essential fields included if viewAbsenty OR explicit toggle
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
      if (vf.bankDetails) {
        out.bankName = t.bankName || '';
        out.bankAccount = t.bankAccount || '';
        out.ifsc = t.ifsc || '';
      }
      if (vf.pan) out.pan = t.pan || '';
      if (vf.personalInfo) {
        out.fatherName = t.fatherName || '';
        out.address = t.address || '';
        out.dob = t.dob || '';
        out.retirementDate = t.retirementDate || '';
      }
      if (vf.photo && t.photoUrl) out.photoUrl = t.photoUrl;
      if (vf.documents && Array.isArray(t.documents)) out.documents = t.documents;
      if (vf.customFields && t.custom) out.custom = t.custom;
      return out;
    });

    // Public-safe settings (NEVER include staffPin!)
    const s = MBHS.state.settings;
    const cleanSettings = {
      schoolName: s.schoolName || '',
      sankulName: s.sankulName || '',
      hmName: s.hmName || '',
      hmMobile: s.hmMobile || '',
      month: s.month || '',
      year: s.year || '',
      syncLetter: !!s.syncLetter,
      letterBpsc: s.letterBpsc || '',
      dateBpsc: s.dateBpsc || '',
      letterExc: s.letterExc || '',
      dateExc: s.dateExc || '',
      fontSize: s.fontSize ?? 9.0,
      headerSize: s.headerSize ?? 12.5,
      rowHeight: s.rowHeight ?? 28,
      rowsPerPage: s.rowsPerPage ?? 10,
      paperSize: s.paperSize || 'A4',
      leftMarginCm: s.leftMarginCm ?? 1.5,
      topMarginCm: s.topMarginCm ?? 0.6,
      hraMode: s.hraMode || 'pct',
      notesMode: s.notesMode || 'every',
      nameCase: s.nameCase || 'upper',
      padBlankRows: s.padBlankRows !== false,
      orderBpsc: s.orderBpsc || [],
      orderExc: s.orderExc || [],
      customFields: vf.customFields ? (s.customFields || []) : []
    };

    const payload = {
      settings: cleanSettings,
      teachers: cleanTeachers,
      presets: MBHS.state.presets || [],
      permissions: perms,
      visibleFields: vf,
      updatedAt: Date.now()
    };

    if (perms.viewArchive) {
      // Include lightweight sanitized archives (limit to latest 6 to keep mirror doc tiny)
      payload.archives = (MBHS.state.archives || []).slice(0, 6).map(a => ({
        id: a.id,
        label: a.label,
        savedAt: a.savedAt,
        bpscCount: a.bpscCount,
        excCount: a.excCount,
        settings: a.settings,
        teachers: (a.teachers || []).map(t => ({
          id: t.id, name: t.name, pdfTarget: t.pdfTarget, teacherClass: t.teacherClass,
          subType: t.subType, teacherId: t.teacherId, employeeId: t.employeeId || '', pran: t.pran,
          dojService: t.dojService, dojExclusive: t.dojExclusive || '', dojCurrent: t.dojCurrent, mobile: t.mobile,
          basicPay: t.basicPay, hraPct: t.hraPct || '10%', hra: t.hra || '',
          absenty: t.absenty || '', remarks: t.remarks || ''
        }))
      }));
    } else {
      payload.archives = [];
    }

    return payload;
  };

  MBHS.publishStaffMirror = async function (showAlert) {
    if (MBHS.role !== 'admin') return;
    const sc = MBHS.state.settings.staffConfig;
    const staffPin = (sc && sc.staffPin || '').trim();
    if (!staffPin) {
      if (showAlert) MBHS.showToast('पहले नीचे Staff PIN दर्ज करके सेव करें');
      return;
    }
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
      if (showAlert) {
        alert('स्टाफ व्यू सिंक नहीं हो सका। जांचें कि Firebase Rules में आपका Staff PIN बिल्कुल यही सेट है:\n' + (err.message || err));
      }
    }
  };

  /* ===== ADMIN SAVE & STAFF DRAFT SAVE ===== */
  MBHS.saveAdminState = function (immediate = false) {
    if (MBHS.isApplyingRemote || MBHS.role !== 'admin') return;
    MBHS.ensureOrderArrays();
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        settings: MBHS.state.settings,
        teachers: MBHS.state.teachers,
        presets: MBHS.state.presets
      }));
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
          updatedAt: Date.now()
        });
        MBHS.setSyncPill('synced', '🟢 लाइव सिंक');
        // Auto-refresh staff mirror debounced if staffPin configured
        if (MBHS.state.settings.staffConfig && MBHS.state.settings.staffConfig.staffPin) {
          clearTimeout(MBHS.mirrorTimer);
          MBHS.mirrorTimer = setTimeout(() => MBHS.publishStaffMirror(false), 900);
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
      await MBHS.staffDraftRef().set({
        ...draftObj,
        savedAt: Date.now(),
        savedBy: 'Staff'
      });
      MBHS.setSyncPill('synced', '🟢 ड्राफ्ट सेव हुआ');
      MBHS.showToast('💾 आपका मासिक ड्राफ्ट क्लाउड में सेव हो गया!');
      return true;
    } catch (err) {
      console.error('Staff draft save error:', err);
      MBHS.showToast('⚠️ ड्राफ्ट सेव नहीं हो सका (आप सीधे प्रिंट कर सकते हैं)');
      return false;
    }
  };

  MBHS.applyStaffDraftToAdmin = async function () {
    if (MBHS.role !== 'admin' || !MBHS.state.staffDraft) return;
    const d = MBHS.state.staffDraft;
    MBHS.pushUndo('स्टाफ ड्राफ्ट लागू');
    const s = MBHS.state.settings;
    if (d.month) s.month = d.month;
    if (d.year) s.year = d.year;
    if (d.letterBpsc !== undefined) s.letterBpsc = d.letterBpsc;
    if (d.dateBpsc !== undefined) s.dateBpsc = d.dateBpsc;
    if (d.letterExc !== undefined) s.letterExc = d.letterExc;
    if (d.dateExc !== undefined) s.dateExc = d.dateExc;
    if (d.absentyMap) {
      MBHS.state.teachers.forEach(t => {
        if (d.absentyMap[t.id] !== undefined) t.absenty = d.absentyMap[t.id];
      });
    }
    if (d.remarksMap) {
      MBHS.state.teachers.forEach(t => {
        if (d.remarksMap[t.id] !== undefined) t.remarks = d.remarksMap[t.id];
      });
    }
    MBHS.saveAdminState(true);
    await MBHS.dismissStaffDraft();
    if (MBHS.onUpdateCb) MBHS.onUpdateCb('draft_applied');
    MBHS.showToast('✅ स्टाफ द्वारा भरा गया मासिक ड्राफ्ट लागू हो गया!');
  };

  MBHS.dismissStaffDraft = async function () {
    const sPin = MBHS.state.settings.staffConfig && MBHS.state.settings.staffConfig.staffPin;
    MBHS.state.staffDraft = null;
    if (sPin) {
      try { await MBHS.staffDraftRef(sPin).delete(); } catch (e) {}
    }
    if (MBHS.onUpdateCb) MBHS.onUpdateCb('draft_cleared');
  };

  /* ===== CLOUDINARY PHOTO (COMPRESSED) & PDF UPLOAD ===== */
  MBHS.compressImageFile = function (file, maxW = 480, quality = 0.72) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
          let w = img.width, h = img.height;
          if (w > maxW) { h = Math.round(h * (maxW / w)); w = maxW; }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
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
    if (!res.ok) {
      const errTxt = await res.text();
      throw new Error('Cloudinary upload failed: ' + errTxt);
    }
    const data = await res.json();
    return {
      url: data.secure_url,
      publicId: data.public_id,
      format: data.format || '',
      bytes: data.bytes || 0
    };
  };

  /* ===== SMART DUAL-PIN AUTH & REALTIME SUBSCRIPTIONS ===== */
  function mergeAdminPayload(data) {
    MBHS.isApplyingRemote = true;
    try {
      const incSet = data.settings || {};
      const mergedStaffCfg = {
        ...JSON.parse(JSON.stringify(DEFAULT_STAFF_CONFIG)),
        ...(incSet.staffConfig || {}),
        permissions: {
          ...DEFAULT_STAFF_CONFIG.permissions,
          ...((incSet.staffConfig && incSet.staffConfig.permissions) || {})
        },
        visibleFields: {
          ...DEFAULT_STAFF_CONFIG.visibleFields,
          ...((incSet.staffConfig && incSet.staffConfig.visibleFields) || {})
        }
      };
      MBHS.state.settings = {
        ...JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
        ...incSet,
        staffConfig: mergedStaffCfg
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
      MBHS.state.settings = {
        ...JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
        ...(data.settings || {})
      };
      MBHS.state.teachers = Array.isArray(data.teachers) ? data.teachers : [];
      MBHS.state.presets = Array.isArray(data.presets) ? data.presets : [];
      MBHS.state.archives = Array.isArray(data.archives) ? data.archives : [];
      MBHS.state.staffPermissions = {
        ...DEFAULT_STAFF_CONFIG.permissions,
        ...(data.permissions || {})
      };
      MBHS.state.staffVisibleFields = {
        ...DEFAULT_STAFF_CONFIG.visibleFields,
        ...(data.visibleFields || {})
      };
      MBHS.ensureOrderArrays();
    } finally {
      MBHS.isApplyingRemote = false;
    }
  }

  function clearUnsubs() {
    MBHS.unsubs.forEach(fn => { try { fn(); } catch (e) {} });
    MBHS.unsubs = [];
  }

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

    // Watch Staff Monthly Draft if staffPin is configured
    const sPin = MBHS.state.settings.staffConfig && MBHS.state.settings.staffConfig.staffPin;
    if (sPin) {
      MBHS.unsubs.push(
        MBHS.staffDraftRef(sPin).onSnapshot(snap => {
          MBHS.state.staffDraft = snap.exists ? snap.data() : null;
          if (MBHS.onUpdateCb) MBHS.onUpdateCb('staff_draft');
        }, () => {})
      );
    }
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

  /* ===== UNIFIED SHELL (SMART PIN OVERLAY + TOPBAR + GLOBAL NAV) ===== */
  MBHS.mountShell = function (pageName) {
    MBHS.activePage = pageName;

    // 1. Mount PIN overlay if not already present
    if (!document.getElementById('pin-overlay')) {
      const ov = document.createElement('div');
      ov.id = 'pin-overlay';
      ov.className = 'pin-overlay';
      ov.innerHTML = `
        <div class="pin-card">
          <div class="pin-icon">🔐</div>
          <h2>मानो बैजनाथ +2 उच्च विद्यालय</h2>
          <p>कुल्हड़िया, कोईलवर (भोजपुर) — डिजिटल स्कूल पोर्टल</p>
          <input type="password" inputmode="numeric" id="pin-input" class="pin-input" placeholder="••••••" autocomplete="off" />
          <label class="pin-remember">
            <input type="checkbox" id="pin-remember" checked />
            इस डिवाइस पर PIN याद रखें
          </label>
          <div class="pin-err" id="pin-err"></div>
          <button class="btn btn-primary" id="pin-submit-btn" style="width:100%; padding:11px; font-size:0.93rem;">
            🔓 लॉग-इन एवं सिंक करें
          </button>
          <div class="pin-hint">
            • अपना 6-अंकों का पोर्टल PIN दर्ज करें।<br />
            • डेटा पूरी तरह सुरक्षित है और PC व मोबाइल पर लाइव सिंक रहता है।
          </div>
        </div>
      `;
      document.body.prepend(ov);
      document.getElementById('pin-submit-btn').addEventListener('click', () => MBHS.submitPin());
      document.getElementById('pin-input').addEventListener('keydown', e => {
        if (e.key === 'Enter') MBHS.submitPin();
      });
    }

    // 2. Mount Topbar + Global Nav inside #app-shell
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
              </h1>
              <p id="header-school-subtitle">प्रखंड शिक्षा पदाधिकारी कोईलवर, भोजपुर • डिजिटल पोर्टल</p>
            </div>
            <div class="top-actions" id="top-actions-slot">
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

  MBHS.renderGlobalNav = function () {
    const navEl = document.getElementById('global-nav-links');
    if (!navEl) return;
    const isAdmin = MBHS.role === 'admin';
    const perms = MBHS.state.staffPermissions || {};
    const links = [];

    if (isAdmin) {
      links.push({ page: 'index', href: 'index.html', label: '👥 मास्टर प्रोफ़ाइल एवं एडमिन' });
      links.push({ page: 'absenty', href: 'absenty.html', label: '📄 अनुपस्थिति विवरणी (PDF)' });
      links.push({ page: 'print-builder', href: 'print-builder.html', label: '🖨️ एडवांस्ड प्रिंट एवं Excel' });
      links.push({ page: 'arrear', href: 'arrear.html', label: '💰 एरियर, पे-स्लिप एवं शपथ पत्र' });
    } else {
      links.push({ page: 'staff', href: 'staff.html', label: '🏠 डैशबोर्ड' });
      if (perms.viewAbsenty !== false) {
        links.push({ page: 'absenty', href: 'absenty.html', label: '📄 अनुपस्थिति विवरणी (PDF)' });
      }
      if (perms.viewPrintBuilder) {
        links.push({ page: 'print-builder', href: 'print-builder.html', label: '🖨️ प्रिंट एवं Excel' });
      }
      if (perms.viewArrear) {
        links.push({ page: 'arrear', href: 'arrear.html', label: '💰 एरियर एवं शपथ पत्र' });
      }
    }

    navEl.innerHTML = links.map(l =>
      `<a class="nav-link ${MBHS.activePage === l.page ? 'active' : ''}" href="${l.href}">${l.label}</a>`
    ).join('');

    const uBtn = document.getElementById('btn-global-undo');
    const rBtn = document.getElementById('btn-global-redo');
    if (uBtn) uBtn.classList.toggle('hidden', !isAdmin);
    if (rBtn) rBtn.classList.toggle('hidden', !isAdmin);
    MBHS.refreshUndoButtons();
  };

  MBHS.checkPagePermissionAndRoute = function () {
    const page = MBHS.activePage;
    if (MBHS.role === 'admin') {
      if (page === 'staff' && !location.search.includes('preview=staff')) {
        location.replace('index.html');
        return false;
      }
      return true;
    }
    // Staff role checks
    const perms = MBHS.state.staffPermissions || {};
    if (page === 'index') {
      location.replace('staff.html');
      return false;
    }
    if (page === 'absenty' && perms.viewAbsenty === false) {
      location.replace('staff.html');
      return false;
    }
    if (page === 'print-builder' && !perms.viewPrintBuilder) {
      location.replace('staff.html');
      return false;
    }
    if (page === 'arrear' && !perms.viewArrear) {
      location.replace('staff.html');
      return false;
    }
    return true;
  };

  MBHS.submitPin = async function (prefilledPin) {
    const inp = document.getElementById('pin-input');
    const errEl = document.getElementById('pin-err');
    const btn = document.getElementById('pin-submit-btn');
    const pin = (prefilledPin !== undefined ? prefilledPin : (inp ? inp.value : '')).trim();
    if (!pin) {
      if (errEl) errEl.textContent = 'कृपया PIN दर्ज करें।';
      return;
    }
    if (errEl) errEl.textContent = '';
    if (btn) { btn.disabled = true; btn.textContent = '⏳ सत्यापन हो रहा है...'; }

    try {
      // STEP 1: Try Admin Vault first
      let authenticatedRole = null;
      let adminSnap = null;
      let staffSnap = null;

      try {
        adminSnap = await db.collection('mbhs_absentee').doc(pin).collection('portal').doc('main').get();
        authenticatedRole = 'admin';
      } catch (e1) {
        const isPermErr = e1 && (e1.code === 'permission-denied' || String(e1.message).toLowerCase().includes('permission'));
        if (!isPermErr) throw e1;
        // STEP 2: Silently try Staff Mirror with exact same PIN box!
        try {
          staffSnap = await db.collection('mbhs_staff').doc(pin).collection('mirror').doc('data').get();
          authenticatedRole = 'staff';
        } catch (e2) {
          throw new Error('INVALID_PIN');
        }
      }

      MBHS.role = authenticatedRole;
      MBHS.pin = pin;

      const remember = document.getElementById('pin-remember') ? document.getElementById('pin-remember').checked : true;
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ role: authenticatedRole, pin }));
      if (remember) localStorage.setItem(REMEMBER_KEY, JSON.stringify({ role: authenticatedRole, pin }));
      else localStorage.removeItem(REMEMBER_KEY);

      if (authenticatedRole === 'admin') {
        if (adminSnap && adminSnap.exists) {
          mergeAdminPayload(adminSnap.data());
        } else {
          // Initialize empty admin doc if brand new
          MBHS.state.settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
          MBHS.state.teachers = [];
          await MBHS.adminMainRef().set({
            settings: MBHS.state.settings,
            teachers: [],
            presets: [],
            updatedBy: CLIENT_ID,
            updatedAt: Date.now()
          });
        }
        if (!MBHS.checkPagePermissionAndRoute()) return;
        startAdminListeners();
      } else {
        if (!staffSnap || !staffSnap.exists) {
          throw new Error('STAFF_NOT_PUBLISHED');
        }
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
        subEl.textContent = `${MBHS.state.settings.schoolName} • BEO कोईलवर, भोजपुर`;
      }

      if (MBHS._onReady) MBHS._onReady();
    } catch (err) {
      console.error('Auth error:', err);
      MBHS.role = null;
      MBHS.pin = '';
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(REMEMBER_KEY);
      if (err.message === 'INVALID_PIN') {
        if (errEl) errEl.textContent = '❌ गलत PIN! कृपया सही PIN दर्ज करें।';
      } else if (err.message === 'STAFF_NOT_PUBLISHED') {
        if (errEl) errEl.textContent = '⚠️ स्टाफ व्यू अभी एडमिन द्वारा सिंक नहीं किया गया है।';
      } else {
        if (errEl) errEl.textContent = '⚠️ कनेक्शन त्रुटि: ' + (err.message || 'पुनः प्रयास करें');
      }
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '🔓 लॉग-इन एवं सिंक करें'; }
    }
  };

  MBHS.lockNow = function () {
    clearUnsubs();
    MBHS.role = null;
    MBHS.pin = '';
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(REMEMBER_KEY);
    location.reload();
  };

  MBHS.boot = function (pageName, onReady, onUpdate) {
    MBHS._onReady = onReady;
    MBHS.onUpdateCb = onUpdate;
    MBHS.mountShell(pageName);

    let saved = null;
    try {
      saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(REMEMBER_KEY) || 'null');
    } catch (e) {}

    if (saved && saved.pin) {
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
