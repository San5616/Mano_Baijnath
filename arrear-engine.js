/* ===== MBHS & BIHAR ARREAR — SHARED MODULAR ENGINE v11 (arrear-engine.js) =====
 * Powers: arrear.html (School Admin/Co-Admin), teacher.html (School Self-Service), bihar-arrear.html (Public Bihar Teachers)
 * Zero hardcoded personal data. Safe to extend with new print formats without touching existing ones.
 */
(function (global) {
  'use strict';

  const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS_HI = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितम्बर', 'अक्टूबर', 'नवम्बर', 'दिसम्बर'];
  const COLGROUP_29 = `<colgroup><col style="width:1.9%;" /><col style="width:4.3%;" /><col style="width:3.7%;" /><col style="width:3.7%;" /><col style="width:3.3%;" /><col style="width:3.0%;" /><col style="width:4.3%;" /><col style="width:3.5%;" /><col style="width:2.2%;" /><col style="width:2.6%;" /><col style="width:3.7%;" /><col style="width:4.4%;" /><col style="width:3.7%;" /><col style="width:3.7%;" /><col style="width:3.3%;" /><col style="width:3.0%;" /><col style="width:4.3%;" /><col style="width:3.5%;" /><col style="width:2.2%;" /><col style="width:2.6%;" /><col style="width:3.7%;" /><col style="width:4.4%;" /><col style="width:3.8%;" /><col style="width:3.9%;" /><col style="width:3.7%;" /><col style="width:2.8%;" /><col style="width:3.6%;" /><col style="width:2.4%;" /><col style="width:4.8%;" /></colgroup>`;

  const FORMAT_META = {
    vihit_da:   { label: '1. विहित (केवल DA)',                fileSlug: 'Vihit_DA_Arrear' },
    vihit_pdf:  { label: '2. विहित DA (आधिकारिक @%)',         fileSlug: 'Official_DA_Arrear' },
    vihit_hra:  { label: '3. विहित (केवल HRA)',               fileSlug: 'Vihit_HRA_Arrear' },
    hra_order:  { label: '4. नया HRA (स्वीकृत्यादेश सहित)',    fileSlug: 'HRA_Order_Arrear' },
    vihit_both: { label: '5. विहित (DA + HRA दोनों)',          fileSlug: 'DA_HRA_Combined_Arrear' },
    register:   { label: '6. रजिस्टर सारणी (प्राप्त/देय/अन्तर)', fileSlug: 'Register_Arrear_Table' },
    full29:     { label: '7. फुल 29-कॉलम एरियर शीट',          fileSlug: 'Full_29Col_Arrear' },
    shapath:    { label: '8. शपथ पत्र (हिंदी / English)',      fileSlug: 'Shapath_Patra' },
    abstract:   { label: '9. विद्यालय समेकित गोश्वारा',        fileSlug: 'School_Arrear_Abstract' }
  };

  /* Default: ONLY Headmaster signature ON; Teacher & BEO OFF; NPS OFF; Prior Arrear Gross */
  const BASE_FMT_DEFAULTS = {
    orientation: 'landscape',
    paper: 'A4',
    leftCm: 1.2,
    rightCm: 0.6,
    topCm: 0.6,
    bottomCm: 0.6,
    fontSize: 8.5,
    headerSize: 12.0,
    metaSize: 9.2,
    metaPadPx: 14,
    thSize: 8.5,
    sumSize: 8.8,
    sigSize: 8.8,
    sigGapPx: 30,
    rowHeight: 22,
    pctGapPx: 14,
    metaLineHeight: 1.65,
    metaItemGapPx: 38,
    metaBottomGapPx: 10,
    showMetaPran: true,
    showMetaEsks: true,
    showMetaEmpId: true,
    colWidths: null,
    colAligns: null,
    titleBold: true,
    metaBold: true,
    sumBold: true,
    sigBold: true,
    deductNps: false,
    prevArrearBasis: 'gross',
    prevArrearMode: 'individual',
    pctMode: 'both',
    onlyDiffRows: false,
    showTeacherSig: false,
    showHmSig: true,
    hmNamePos: 'hide',
    showBeoSig: false,
    showSchoolLine: true,
    showRemarkCol: true,
    showHraEmpId: false,
    showHraEsksId: false,
    showFull29Esks: false,
    showDojService: true,
    showDojExcl: true,
    showDojSchool: true,
    autoFitOnePage: true,
    rowsPerPage: 999,
    rowsPerPage29: 12,
    vihitPdfMode: 'auto',
    vihitPdfOnlyDiff: true
  };

  const PER_FORMAT_OVERRIDES = {
    vihit_da:   { orientation: 'portrait',  fontSize: 9.0, thSize: 9.0, rowHeight: 24, prevArrearMode: 'off' },
    vihit_pdf:  { orientation: 'landscape', fontSize: 9.5, thSize: 9.5, metaSize: 10.0, rowHeight: 26, showSchoolLine: true, showMetaEsks: false, showMetaEmpId: false, prevArrearMode: 'off' },
    vihit_hra:  { orientation: 'portrait',  fontSize: 9.0, thSize: 9.0, rowHeight: 24, deductNps: false, prevArrearMode: 'off' },
    hra_order:  { orientation: 'landscape', fontSize: 9.5, thSize: 9.0, metaSize: 10.5, rowHeight: 26, deductNps: false, showRemarkCol: true, prevArrearMode: 'off' },
    vihit_both: { orientation: 'landscape', fontSize: 8.5, thSize: 8.3, rowHeight: 23, prevArrearMode: 'off' },
    register:   { orientation: 'landscape', fontSize: 8.5, thSize: 8.3, rowHeight: 22, pctGapPx: 10, prevArrearMode: 'individual' },
    full29:     { orientation: 'landscape', fontSize: 8.5, thSize: 8.3, rowHeight: 21, prevArrearMode: 'individual', rowsPerPage29: 12 },
    shapath:    { orientation: 'portrait',  topCm: 4.0, leftCm: 1.5, rightCm: 1.2, fontSize: 9.5, headerSize: 13.0, prevArrearMode: 'individual' },
    abstract:   { orientation: 'landscape', fontSize: 8.5, thSize: 8.5, rowHeight: 24, prevArrearMode: 'individual' }
  };

  const DEFAULT_HRA_ORDER_PRESETS = [
    { id: 'hp1', label: 'पत्रांक 2057 / 15.11.2024 (01.12.2023)', orderNo: '2057 / 15.11.2024', effDate: '01.12.2023' },
    { id: 'hp2', label: 'पत्रांक 1258 / 28.07.2026 (01.05.2026)', orderNo: '1258 / 28.07.2026', effDate: '01.05.2026' }
  ];

  const LEGACY_STORAGE_KEYS = ['mbhs_arr_fmt_cfg_v11', 'mbhs_arr_fmt_cfg_v9', 'mbhs_arr_fmt_cfg_v8'];

  /* ===== UTILITIES ===== */
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function sanitizeFilename(s) {
    return String(s || 'Document').trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_').replace(/_+/g, '_');
  }

  function numberToWords(num) {
    const n = Math.round(Math.abs(Number(num) || 0));
    if (n === 0) return 'Zero Only';
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
      'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const twoDigit = v => v < 20 ? ones[v] : tens[Math.floor(v / 10)] + (v % 10 ? ' ' + ones[v % 10] : '');
    const threeDigit = v => {
      const h = Math.floor(v / 100), r = v % 100;
      return (h ? ones[h] + ' Hundred' + (r ? ' ' : '') : '') + (r ? twoDigit(r) : '');
    };
    let out = '';
    const cr = Math.floor(n / 10000000), lk = Math.floor((n % 10000000) / 100000), th = Math.floor((n % 100000) / 1000), hu = n % 1000;
    if (cr) out += twoDigit(cr) + ' Crore ';
    if (lk) out += twoDigit(lk) + ' Lakh ';
    if (th) out += twoDigit(th) + ' Thousand ';
    if (hu) out += threeDigit(hu);
    return (num < 0 ? 'Minus ' : '') + out.trim() + ' Only';
  }

  function normMonthKey(raw) {
    const m = String(raw || '').match(/(20\d{2})\s*-?\s*([A-Za-z]{3})/);
    if (!m) return null;
    const mi = MONTHS_EN.findIndex(x => x.toLowerCase() === m[2].toLowerCase());
    if (mi < 0) return null;
    return { key: `${m[1]}-${String(mi + 1).padStart(2, '0')}`, label: `${MONTHS_EN[mi]}-${m[1].slice(2)}`, year: Number(m[1]), monthNum: mi + 1 };
  }

  function hindiMonthLabel(r) {
    const [y, m] = (r.monthKey || '2025-01').split('-').map(Number);
    return `${MONTHS_HI[(m || 1) - 1]} ${y}`;
  }

  function biharDefaultDAPct(year, monthNum) {
    const ym = year * 100 + monthNum;
    if (ym <= 202306) return 42;
    if (ym <= 202312) return 46;
    if (ym <= 202406) return 50;
    if (ym <= 202412) return 53;
    if (ym <= 202506) return 55;
    if (ym <= 202512) return 58;
    if (ym <= 202606) return 60;
    return 63;
  }

  function buildFormatStore(cloudSavedMap, localKey) {
    const primaryKey = localKey || 'mbhs_arr_fmt_cfg_v11';
    let localSaved = {};
    const keysToTry = [primaryKey, ...LEGACY_STORAGE_KEYS.filter(k => k !== primaryKey)];
    for (const k of keysToTry) {
      try {
        const parsed = JSON.parse(localStorage.getItem(k) || 'null');
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length) {
          localSaved = parsed;
          break;
        }
      } catch (e) {}
    }
    const cloud = (cloudSavedMap && typeof cloudSavedMap === 'object') ? cloudSavedMap : {};
    const out = {};
    Object.keys(FORMAT_META).forEach(k => {
      // Cloud wins over local, local migrates into v11, defaults fill new keys!
      const m = {
        ...BASE_FMT_DEFAULTS,
        ...(PER_FORMAT_OVERRIDES[k] || {}),
        ...(localSaved[k] || {}),
        ...(cloud[k] || {})
      };
      if (!m.v114DefaultsApplied) {
        if (Number(m.pctGapPx) === 6) m.pctGapPx = (k === 'register' ? 10 : 14);
        m.v114DefaultsApplied = true;
      }
      out[k] = m;
    });
    return out;
  }

  /* ===== UNIVERSAL X-Y COORDINATE HRMS PDF PARSER ===== */
  async function extractPdfPageItems(file) {
    const buf = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
    const allPages = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const vp = page.getViewport({ scale: 1 });
      const pageH = vp.height;
      const tc = await page.getTextContent();
      const raw = [];
      tc.items.forEach(it => {
        const s = (it.str || '').trim();
        if (!s) return;
        const x0 = it.transform[4];
        const w = (it.width && it.width > 0) ? it.width : (s.length * 4.5);
        const y = pageH - it.transform[5];
        raw.push({ x0, x1: x0 + w, x: x0 + w / 2, y, str: s });
      });
      raw.sort((a, b) => (Math.round(a.y / 2.5) - Math.round(b.y / 2.5)) || (a.x0 - b.x0));
      const merged = [];
      for (const it of raw) {
        const prev = merged[merged.length - 1];
        if (prev && Math.abs(prev.y - it.y) <= 2.6 && (it.x0 - prev.x1) <= 10 && (it.x0 - prev.x0) < 38) {
          const isYM = /^20\d{2}-?$/.test(prev.str) && /^-?[A-Za-z]{3}$/.test(it.str);
          const bothAlpha = /[A-Za-z]/.test(prev.str) && /[A-Za-z:]/.test(it.str) && (it.x0 - prev.x1) <= 7.5;
          if (isYM || bothAlpha) {
            prev.str = (prev.str + (isYM ? '' : ' ') + it.str).trim();
            prev.x1 = Math.max(prev.x1, it.x1);
            prev.x = (prev.x0 + prev.x1) / 2;
            continue;
          }
        }
        merged.push({ ...it });
      }
      const lineMap = new Map();
      merged.forEach(it => {
        const ly = Math.round(it.y / 4) * 4;
        if (!lineMap.has(ly)) lineMap.set(ly, []);
        lineMap.get(ly).push(it);
      });
      const textLines = Array.from(lineMap.keys()).sort((a, b) => a - b)
        .map(ly => lineMap.get(ly).sort((a, b) => a.x0 - b.x0).map(o => o.str).join(' '))
        .join('\n');
      allPages.push({ items: merged, text: textLines, pageH, pageW: vp.width });
    }
    return allPages;
  }

  async function parseHrmsPdfFiles(files, options) {
    const opts = options || {};
    const preservePayable = opts.preservePayable !== false;
    const defHraPct = parseFloat(opts.defaultHraPct) || 10;
    const defOrd = opts.defaultOrderNo || '2057 / 15.11.2024';
    const defEff = opts.defaultEffDate || '01.12.2023';

    const monthMap = new Map();
    (opts.existingRows || []).forEach(r => monthMap.set(r.monthKey, { ...r }));
    const detectedArrearMap = new Map();
    const meta = {};

    const addDetectedArrear = (rawType, detailsArr, fallbackNet, grossVal, btVal) => {
      const cleanType = String(rawType || '').replace(/\s+/g, ' ').trim();
      if (!cleanType || /Regular.*Salary/i.test(cleanType)) return;
      const k = cleanType.toLowerCase();
      if (!detectedArrearMap.has(k)) detectedArrearMap.set(k, { type: cleanType, net: 0, gross: 0, bt: 0, details: [] });
      const rec = detectedArrearMap.get(k);
      (detailsArr || []).forEach(d => {
        if (!d || !(d.amt > 0)) return;
        const dup = rec.details.find(x => x.key === d.key && x.amt === d.amt);
        if (!dup) rec.details.push({ key: d.key, label: d.label, amt: d.amt, gross: d.gross || 0, bt: d.bt || 0 });
        else { if (!dup.gross && d.gross) dup.gross = d.gross; if (!dup.bt && d.bt) dup.bt = d.bt; }
      });
      if (rec.details.length) {
        rec.net = rec.details.reduce((s, d) => s + d.amt, 0);
        const gFromDet = rec.details.reduce((s, d) => s + (d.gross || 0), 0);
        const bFromDet = rec.details.reduce((s, d) => s + (d.bt || 0), 0);
        if (gFromDet > 0) rec.gross = gFromDet;
        else if (grossVal > 0 && rec.gross < grossVal) rec.gross = grossVal;
        if (bFromDet > 0) rec.bt = bFromDet;
        else if (btVal > 0 && rec.bt < btVal) rec.bt = btVal;
      } else if (fallbackNet > 0) {
        rec.net = Math.max(rec.net, fallbackNet);
        if (grossVal > 0) rec.gross = Math.max(rec.gross, grossVal);
        if (btVal > 0) rec.bt = Math.max(rec.bt, btVal);
      }
    };

    const mergeMonthRow = (c, recVals) => {
      const ex = monthMap.get(c.key);
      if (ex && preservePayable) {
        monthMap.set(c.key, {
          ...ex,
          rBasic: recVals.rBasic, rDa: recVals.rDa, rHra: recVals.rHra,
          rMed: recVals.rMed, rGis: recVals.rGis, rNps: recVals.rNps, rPtax: recVals.rPtax,
          pMed: ex.pMed || recVals.rMed || 1000,
          pGis: ex.pGis || recVals.rGis || 30,
          pPtax: recVals.rPtax
        });
      } else {
        monthMap.set(c.key, {
          monthKey: c.key, label: c.label,
          ...recVals,
          pBasic: recVals.rBasic,
          pDaPct: biharDefaultDAPct(c.year, c.monthNum),
          pHraPct: defHraPct,
          pMed: recVals.rMed || 1000,
          pGis: recVals.rGis || 30,
          pPtax: recVals.rPtax,
          pNpsOn: recVals.rNps > 0,
          remark: ex?.remark || '',
          hraOrderNo: ex?.hraOrderNo || defOrd,
          hraEffDate: ex?.hraEffDate || defEff
        });
      }
    };

    for (const file of files) {
      const pages = await extractPdfPageItems(file);
      const allJoined = pages.map(p => p.text).join('\n===PAGE===\n');

      const nameM = allJoined.match(/Employee\s*Name\s*[:\-]\s*([A-Z][A-Z\s.]{2,45}?)(?:\s+(?:GPF|PRAN|Current|Designation|DOB|DOJ)|\n|$)/i);
      if (nameM && !meta.name) meta.name = nameM[1].replace(/\s+/g, ' ').trim();
      const empM = allJoined.match(/(?:Employee\s*(?:ID|Code|No\.?)|Emp\.?\s*(?:ID|Code))\s*[:\-]\s*([A-Z0-9\-]{4,20})/i);
      if (empM) meta.employeeId = empM[1].trim();
      const pranM = allJoined.match(/(?:GPF\/PRAN(?:\s*No)?|PRAN(?:\s*No)?)\s*[:\-]\s*(\d{10,16})/i);
      if (pranM) meta.pran = pranM[1].trim();
      const desigM = allJoined.match(/Designation\s*[:\-]\s*([A-Za-z0-9\s().\/\-]{2,40}?)(?:\s+(?:Current|IFSC|Date|Bank)|\n|$)/i);
      if (desigM && !meta.designation) meta.designation = desigM[1].replace(/\s+/g, ' ').trim();
      const dojM = allJoined.match(/\bDOJ\s*[:\-]\s*(\d{1,2}[.\-\/]\d{1,2}[.\-\/]\d{4})/i);
      if (dojM) {
        const parts = dojM[1].split(/[.\-\/]/);
        meta.dojService = `${String(parts[0]).padStart(2, '0')}.${String(parts[1]).padStart(2, '0')}.${parts[2]}`;
      }
      const panM = allJoined.match(/PAN(?:\s*No)?\s*[:\-]\s*([A-Z]{5}\d{4}[A-Z])/i);
      if (panM) meta.pan = panM[1].toUpperCase();
      const bankM = allJoined.match(/Bank\s*Name\s*[:\-]\s*([A-Z0-9\s.&]+?)(?:\n|Bank\s*A\/C|IFSC|$)/i);
      if (bankM) meta.bankName = bankM[1].trim();
      const accM = allJoined.match(/Bank\s*A\/C\s*[:\-]\s*(\d{8,20})/i);
      if (accM) meta.bankAccount = accM[1].trim();
      const ifscM = allJoined.match(/IFSC(?:\s*Code)?\s*[:\-]\s*([A-Z]{4}0[A-Z0-9]{6})/i);
      if (ifscM) meta.ifsc = ifscM[1].toUpperCase();
      const retM = allJoined.match(/Date\s*of\s*Retirement\s*[:\-]\s*(\d{1,2}[.\-\/]\d{1,2}[.\-\/]\d{4})/i);
      if (retM) {
        const parts = retM[1].split(/[.\-\/]/);
        meta.retirementDate = `${String(parts[0]).padStart(2, '0')}.${String(parts[1]).padStart(2, '0')}.${parts[2]}`;
      }

      for (let i = 0; i < pages.length; i++) {
        const { items, text, pageH = 600 } = pages[i];

        // 1A. Summary Page Arrears
        if (/Summary/i.test(text)) {
          const netHdr = items.find(it => (/^Net\s*Amount$/i.test(it.str) || /^Net$/i.test(it.str)) && it.x0 > 200);
          const grossHdr = items.find(it => (/^Gross\s*Amount$/i.test(it.str) || /^Gross$/i.test(it.str)) && it.x0 > 200);
          const btHdr = items.find(it => (/^BT\s*Amount$/i.test(it.str) || /^BT$/i.test(it.str)) && it.x0 > 200);
          if (netHdr && grossHdr) {
            const parseSummarySection = (yStart, yEnd) => {
              const secItems = items.filter(it => it.y > yStart && it.y < yEnd);
              const mCols = [];
              secItems.forEach(it => {
                const nm = normMonthKey(it.str);
                if (nm && !mCols.some(m => m.key === nm.key)) mCols.push({ x: it.x, x0: it.x0, y: it.y, ...nm });
              });
              if (!mCols.length) return [];
              mCols.sort((a, b) => a.x - b.x);
              const hdrY = Math.min(...mCols.map(m => m.y));
              const firstColX0 = Math.min(...mCols.map(m => m.x0));
              const labelMaxX = Math.max(92, firstColX0 - 4);
              const totIt = secItems.find(it => Math.abs(it.y - hdrY) <= 8 && /^Total$/i.test(it.str));
              const totX = totIt ? totIt.x : (mCols[mCols.length - 1].x + 56);

              const numItems = secItems.filter(it => it.y > hdrY + 6 && it.x0 >= labelMaxX - 4 && /^\d+$/.test(it.str)).sort((a, b) => a.y - b.y);
              const rowGroups = [];
              numItems.forEach(ni => {
                const last = rowGroups[rowGroups.length - 1];
                if (last && Math.abs(last.y - ni.y) <= 3.5) last.nums.push(ni);
                else rowGroups.push({ y: ni.y, nums: [ni] });
              });
              if (!rowGroups.length) return [];

              const allLeftLbls = secItems
                .filter(it => it.x0 < labelMaxX && it.y > hdrY + 5 && !/^Page\s*\d/i.test(it.str) && !/^HRMS/i.test(it.str) && !/^Report/i.test(it.str))
                .sort((a, b) => (Math.round(a.y / 3) - Math.round(b.y / 3)) || (a.x0 - b.x0));

              const out = [];
              rowGroups.forEach((rg, rIdx) => {
                const yLo = (rIdx === 0) ? (hdrY + 5) : (rg.y - 4.5);
                const yHi = (rIdx + 1 < rowGroups.length) ? (rowGroups[rIdx + 1].y - 4.5) : yEnd;
                const lblItems = allLeftLbls.filter(it => it.y >= yLo && it.y < yHi);
                const billType = lblItems.map(it => it.str).join(' ').replace(/\s+/g, ' ').trim();
                if (!billType || /Regular.*Salary/i.test(billType)) return;
                let totalVal = 0;
                const details = [];
                const totBoundaryX = (mCols[mCols.length - 1].x + totX) / 2;
                rg.nums.forEach(rn => {
                  const v = Number(rn.str);
                  if (rn.x >= totBoundaryX || Math.abs(rn.x - totX) < 30) totalVal = v;
                  else if (v > 0) {
                    const best = mCols.reduce((a, b) => Math.abs(b.x - rn.x) < Math.abs(a.x - rn.x) ? b : a);
                    if (Math.abs(best.x - rn.x) < 34) details.push({ key: best.key, label: best.label, amt: v });
                  }
                });
                if (totalVal === 0 && details.length) totalVal = details.reduce((s, d) => s + d.amt, 0);
                if (totalVal > 0) out.push({ billType, total: totalVal, details });
              });
              return out;
            };

            const btY = btHdr ? btHdr.y : (pageH - 35);
            const netRows = parseSummarySection(netHdr.y, grossHdr.y);
            const grossRows = parseSummarySection(grossHdr.y, btY);
            const btRows = parseSummarySection(btY, pageH - 22);
            const grossMap = new Map(grossRows.map(r => [r.billType.toLowerCase(), r]));
            const btMap = new Map(btRows.map(r => [r.billType.toLowerCase(), r]));
            netRows.forEach(nr => {
              const k = nr.billType.toLowerCase();
              const gr = grossMap.get(k), br = btMap.get(k);
              const enriched = nr.details.map(d => ({
                ...d,
                gross: (gr && gr.details.find(x => x.key === d.key)?.amt) || 0,
                bt: (br && br.details.find(x => x.key === d.key)?.amt) || 0
              }));
              addDetectedArrear(nr.billType, enriched, nr.total, gr ? gr.total : 0, br ? br.total : 0);
            });
          }
        }

        // 1B. Other Payment Detail Safety-Net
        if (/Other\s*Payment\s*Detail/i.test(text)) {
          const mCols = [];
          items.forEach(it => {
            if (it.y < 200) {
              const nm = normMonthKey(it.str);
              if (nm && !mCols.some(m => m.key === nm.key)) mCols.push({ x: it.x, x0: it.x0, y: it.y, ...nm });
            }
          });
          if (mCols.length) {
            mCols.sort((a, b) => a.x - b.x);
            const hdrY = Math.min(...mCols.map(m => m.y));
            const labelMaxX = Math.max(92, Math.min(...mCols.map(m => m.x0)) - 4);
            const totIt = items.find(it => Math.abs(it.y - hdrY) <= 8 && /^Total$/i.test(it.str));
            const totX = totIt ? totIt.x : (mCols[mCols.length - 1].x + 56);
            const totBoundaryX = (mCols[mCols.length - 1].x + totX) / 2;
            const voucherLabels = items.filter(it => it.x0 < labelMaxX && it.y > hdrY + 12 && /^Voucher$/i.test(it.str)).sort((a, b) => a.y - b.y);
            const sectionStarts = [];
            voucherLabels.forEach(vl => {
              const last = sectionStarts[sectionStarts.length - 1];
              if (!last || (vl.y - last.y) > 55) sectionStarts.push(vl);
            });
            sectionStarts.forEach((sv, sIdx) => {
              const prevEndY = sIdx === 0 ? (hdrY + 8) : (sectionStarts[sIdx - 1].y + 120);
              const nextStartY = (sIdx + 1 < sectionStarts.length) ? (sectionStarts[sIdx + 1].y - 35) : (pageH - 25);
              const titleLbls = items
                .filter(it => it.x0 < 260 && it.y > prevEndY && it.y < sv.y - 4 && !/^Total/i.test(it.str) && !/^Deduction/i.test(it.str))
                .sort((a, b) => (Math.round(a.y / 3) - Math.round(b.y / 3)) || (a.x0 - b.x0));
              const billTitle = titleLbls.map(it => it.str).join(' ').replace(/\s+/g, ' ').trim();
              if (!billTitle) return;
              const findRowNums = pat => {
                const lbl = items.find(it => it.x0 < labelMaxX && it.y > sv.y && it.y < nextStartY && pat.test(it.str));
                if (!lbl) return [];
                return items.filter(it => Math.abs(it.y - lbl.y) <= 8 && it.x0 >= labelMaxX - 4 && /^\d+$/.test(it.str))
                  .filter(rn => rn.x < totBoundaryX && Math.abs(rn.x - totX) >= 30);
              };
              const mapToCol = rn => mCols.reduce((a, b) => Math.abs(b.x - rn.x) < Math.abs(a.x - rn.x) ? b : a);
              const grossByKey = new Map();
              findRowNums(/^Gross$/i).forEach(rn => { const col = mapToCol(rn); if (Math.abs(col.x - rn.x) < 34) grossByKey.set(col.key, Number(rn.str)); });
              const btByKey = new Map();
              findRowNums(/^Deduction$/i).forEach(rn => { const col = mapToCol(rn); if (Math.abs(col.x - rn.x) < 34) btByKey.set(col.key, Number(rn.str)); });
              const dets = [];
              findRowNums(/^Net$/i).forEach(rn => {
                const v = Number(rn.str);
                if (v <= 0) return;
                const col = mapToCol(rn);
                if (Math.abs(col.x - rn.x) < 34) dets.push({ key: col.key, label: col.label, amt: v, gross: grossByKey.get(col.key) || 0, bt: btByKey.get(col.key) || 0 });
              });
              if (dets.length) {
                addDetectedArrear(billTitle, dets, dets.reduce((s, d) => s + d.amt, 0), dets.reduce((s, d) => s + d.gross, 0), dets.reduce((s, d) => s + d.bt, 0));
              }
            });
          }
        }

        // 2. Yearly PayBill Matrix
        if (/PayBill/i.test(text) && /Basic/i.test(text)) {
          const cols = [];
          items.forEach(it => {
            if (it.y < 230) {
              const nm = normMonthKey(it.str);
              if (nm && !cols.some(c => c.key === nm.key)) cols.push({ x: it.x, ...nm });
            }
          });
          cols.sort((a, b) => a.x - b.x);
          if (!cols.length) continue;
          const totHdr = items.find(it => it.y < 230 && /^Total$/i.test(it.str));
          const totX = totHdr ? totHdr.x : 765;
          const colTol = 26;
          const mapRow = (pItems, targetY, yTol = 10) => {
            const res = {};
            cols.forEach(c => { res[c.key] = 0; });
            if (targetY === null || targetY === undefined) return res;
            pItems.filter(it => Math.abs(it.y - targetY) <= yTol && it.x0 >= 95 && /^\d+$/.test(it.str)).forEach(rn => {
              if (Math.abs(rn.x - totX) < colTol) return;
              const best = cols.reduce((a, b) => Math.abs(b.x - rn.x) < Math.abs(a.x - rn.x) ? b : a);
              if (Math.abs(best.x - rn.x) <= colTol) res[best.key] = Number(rn.str);
            });
            return res;
          };
          const findLabelY = (pItems, regex, minY = 0) => {
            const hit = [...pItems].sort((a, b) => a.y - b.y).find(it => it.y >= minY && it.x0 < 105 && regex.test(it.str));
            return hit ? hit.y : null;
          };
          const earnY = findLabelY(items, /^Earning/i, 210) || 280;
          const dedY = findLabelY(items, /^Deduction/i, earnY) || 440;
          const mBasic = mapRow(items, findLabelY(items, /^Basic/i, earnY), 8);
          const mDa = mapRow(items, findLabelY(items, /^Dearness/i, earnY), 10);
          const mHra = mapRow(items, findLabelY(items, /^House/i, earnY), 10);
          const mMed = mapRow(items, findLabelY(items, /^Medical/i, earnY), 10);
          const mGis = mapRow(items, findLabelY(items, /^GIS/i, dedY), 12);
          const mNps = mapRow(items, findLabelY(items, /^NPS/i, dedY), 10);
          let mPtax = {};
          cols.forEach(c => { mPtax[c.key] = 0; });
          if (i + 1 < pages.length) {
            const nxtItems = pages[i + 1].items;
            const yPt = findLabelY(nxtItems, /^Professiona|^Prof\./i, 0);
            if (yPt !== null) mPtax = mapRow(nxtItems, yPt, 10);
          }
          cols.forEach(c => {
            const rBasic = mBasic[c.key] || 0;
            if (rBasic <= 0) return;
            mergeMonthRow(c, {
              rBasic, rDa: mDa[c.key] || 0, rHra: mHra[c.key] || 0, rMed: mMed[c.key] || 0,
              rGis: mGis[c.key] || 0, rNps: mNps[c.key] || 0, rPtax: mPtax[c.key] || 0
            });
          });
        }

        // 3. Monthly Pay-Slip
        const mSlip = text.match(/Pay-Slip\s*For\s*the\s*(20\d{2}-[A-Za-z]{3})/i);
        if (mSlip) {
          const mon = normMonthKey(mSlip[1]);
          if (mon) {
            const getOne = re => { const mm = text.match(re); return mm ? Number(mm[1]) : 0; };
            const rBasic = getOne(/Basic\s*Pay\s+(\d+)/i);
            if (rBasic > 0) {
              mergeMonthRow(mon, {
                rBasic,
                rDa: getOne(/Dearness\s*Allowance\s+(\d+)/i),
                rHra: getOne(/(?:House\s*Rent\s*Allowance|Rent\s*Allowance\s*House)\s+(\d+)/i),
                rMed: getOne(/Medical\s*Allowance\s+(\d+)/i),
                rGis: getOne(/GIS\s*State\s*Govt\.?\s*Employees\s+(\d+)/i),
                rNps: getOne(/NPS\s*contribution\s*employee\s+(\d+)/i),
                rPtax: getOne(/Professional\s*Tax\s+(\d+)/i)
              });
            }
          }
        }
      }
    }

    const sortedRows = Array.from(monthMap.values()).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
    return { rows: sortedRows, detectedArrears: Array.from(detectedArrearMap.values()), meta };
  }

  function mergePriorArrears(existingList, detectedList) {
    const out = JSON.parse(JSON.stringify(existingList || []));
    (detectedList || []).forEach(d => {
      const ex = out.find(p => (p.type || '').toLowerCase() === (d.type || '').toLowerCase());
      if (ex) {
        if (!Array.isArray(ex.details)) ex.details = [];
        (d.details || []).forEach(nd => {
          const same = ex.details.find(od => od.key === nd.key && od.amt === nd.amt);
          if (!same) ex.details.push({ ...nd });
          else { if (!same.gross && nd.gross) same.gross = nd.gross; if (!same.bt && nd.bt) same.bt = nd.bt; }
        });
        ex.details.sort((a, b) => a.key.localeCompare(b.key));
        if (ex.details.length) {
          ex.net = ex.details.reduce((s, x) => s + x.amt, 0);
          const gSum = ex.details.reduce((s, x) => s + (x.gross || 0), 0);
          const bSum = ex.details.reduce((s, x) => s + (x.bt || 0), 0);
          if (gSum > 0) ex.gross = gSum;
          if (bSum > 0) ex.bt = bSum;
          ex.label = `पूर्व प्राप्त ${ex.type} (${ex.details.map(x => `${x.label}: ₹${x.amt}`).join(', ')})`;
        } else {
          ex.net = Math.max(ex.net || 0, d.net || 0);
          ex.gross = Math.max(ex.gross || 0, d.gross || 0);
          ex.bt = Math.max(ex.bt || 0, d.bt || 0);
        }
      } else {
        const dets = [...(d.details || [])].sort((a, b) => a.key.localeCompare(b.key));
        const detStr = dets.map(x => `${x.label}: ₹${x.amt}`).join(', ');
        out.push({
          id: 'pa_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          type: d.type,
          label: detStr ? `पूर्व प्राप्त ${d.type} (${detStr})` : `पूर्व प्राप्त ${d.type}`,
          customLabel: '',
          net: d.net || 0, gross: d.gross || 0, bt: d.bt || 0,
          deduct: true, showInPrint: true, details: dets
        });
      }
    });
    return out;
  }

  /* ===== COMPUTATIONS ===== */
  function getPriorArrearAmt(p, basis) {
    const b = basis || 'gross';
    const g = Math.round(Number(p.gross) || 0);
    const n = Math.round(Number(p.net) || 0);
    return b === 'gross' ? (g > 0 ? g : n) : (n > 0 ? n : g);
  }

  function getPriorArrearDisplayLabel(p, basis) {
    const b = basis || 'gross';
    if (p.customLabel && p.customLabel.trim()) return p.customLabel.trim();
    const bTag = b === 'gross' ? 'Gross' : 'Net';
    if (Array.isArray(p.details) && p.details.length) {
      const detStr = p.details.map(d => `${d.label}: ₹${b === 'gross' ? (d.gross || d.amt) : d.amt}`).join(', ');
      return `पूर्व प्राप्त ${p.type || 'Arrear'} [${bTag}] (${detStr})`;
    }
    const baseLbl = (p.label || `पूर्व प्राप्त ${p.type || 'Arrear'}`).replace(/\s*\[(Gross|Net)\]/gi, '').trim();
    return `${baseLbl} [${bTag}]`;
  }

  function getEffectivePriorArrears(priorArrears, cfg) {
    const mode = (cfg && cfg.prevArrearMode) || 'individual';
    const basis = (cfg && cfg.prevArrearBasis) || 'gross';
    if (mode === 'off') return { mode: 'off', basis, items: [], deductTotal: 0, displayItems: [] };
    const valid = (priorArrears || [])
      .map(p => ({ ...p, net: getPriorArrearAmt(p, basis), label: getPriorArrearDisplayLabel(p, basis) }))
      .filter(p => p.net > 0);
    const deductTotal = valid.filter(p => p.deduct).reduce((s, p) => s + p.net, 0);
    const visibleItems = valid.filter(p => p.showInPrint);
    if (mode === 'combined') {
      if (!visibleItems.length && deductTotal <= 0) return { mode, basis, items: valid, deductTotal: 0, displayItems: [] };
      const names = visibleItems.map(p => p.type || p.label).filter(Boolean);
      const bTag = basis === 'gross' ? 'Gross' : 'Net';
      const combLabel = names.length > 1 ? `पूर्व प्राप्त कुल एरियर [${bTag}] (${names.join(' + ')})` : (visibleItems[0]?.label || `पूर्व प्राप्त कुल एरियर [${bTag}]`);
      return { mode: 'combined', basis, items: valid, deductTotal, displayItems: deductTotal > 0 ? [{ label: combLabel, net: deductTotal, deduct: true }] : [] };
    }
    return { mode: 'individual', basis, items: valid, deductTotal, displayItems: visibleItems };
  }

  function computeRow(r) {
    const rBasic = Math.round(Number(r.rBasic) || 0), rDa = Math.round(Number(r.rDa) || 0), rHra = Math.round(Number(r.rHra) || 0), rMed = Math.round(Number(r.rMed) || 0);
    const rGross = rBasic + rDa + rHra + rMed;
    const rNps = Math.round(Number(r.rNps) || 0), rGis = Math.round(Number(r.rGis) || 0), rPtax = Math.round(Number(r.rPtax) || 0);
    const rTotDed = rNps + rGis + rPtax, rNet = rGross - rTotDed;

    const pBasic = Math.round(Number(r.pBasic) || 0);
    const pDa = Math.round(pBasic * (Number(r.pDaPct) || 0) / 100);
    const pHra = Math.round(pBasic * (Number(r.pHraPct) || 0) / 100);
    const pMed = Math.round(Number(r.pMed) || 0);
    const pGross = pBasic + pDa + pHra + pMed;
    const pNps = r.pNpsOn ? Math.round((pBasic + pDa) * 0.10) : 0;
    const pGis = Math.round(Number(r.pGis) || 0), pPtax = Math.round(Number(r.pPtax) || 0);
    const pTotDed = pNps + pGis + pPtax, pNet = pGross - pTotDed;

    const dBasic = pBasic - rBasic, dDa = pDa - rDa, dHra = pHra - rHra, dMed = pMed - rMed;
    const dNps = pNps - rNps, dGis = pGis - rGis, dNet = pNet - rNet;
    const dNetNoNps = dBasic + dDa + dHra + dMed - dGis;
    const dDaNps = r.pNpsOn ? Math.round(dDa * 0.10) : 0;
    const rDaPct = rBasic > 0 ? Math.round((rDa / rBasic) * 1000) / 10 : 0;
    const rHraPct = rBasic > 0 ? Math.round((rHra / rBasic) * 1000) / 10 : 0;

    return {
      ...r,
      rBasic, rDa, rHra, rMed, rGross, rNps, rGis, rPtax, rTotDed, rNet, rDaPct, rHraPct,
      pBasic, pDa, pHra, pMed, pGross, pNps, pGis, pPtax, pTotDed, pNet,
      dBasic, dDa, dHra, dMed, dNps, dGis, dNet, dNetNoNps, dDaNps
    };
  }

  function computeTotals(computed, priorArrears, cfg) {
    const c = cfg || BASE_FMT_DEFAULTS;
    const sum = k => computed.reduce((a, b) => a + (Number(b[k]) || 0), 0);
    const basicArr = sum('dBasic'), daArr = sum('dDa'), hraArr = sum('dHra'), medArr = sum('dMed');
    const npsArr = sum('dNps'), daNpsArr = sum('dDaNps'), gisArr = sum('dGis');
    const paInfo = getEffectivePriorArrears(priorArrears, c);
    const rawPrevGross = (priorArrears || []).reduce((s, p) => s + (p.deduct ? getPriorArrearAmt(p, 'gross') : 0), 0);
    const rawPrevNet = (priorArrears || []).reduce((s, p) => s + (p.deduct ? getPriorArrearAmt(p, 'net') : 0), 0);
    const rawPrevTotal = (c.prevArrearBasis || 'gross') === 'gross' ? rawPrevGross : rawPrevNet;
    const effPrevTotal = paInfo.deductTotal;
    const effNps = c.deductNps ? npsArr : 0;
    const grossDiffNet = basicArr + daArr + hraArr + medArr - effNps - gisArr;
    const netArrear = grossDiffNet - effPrevTotal;
    return {
      rBasic: sum('rBasic'), rDa: sum('rDa'), rHra: sum('rHra'), rMed: sum('rMed'), rGross: sum('rGross'),
      rNps: sum('rNps'), rGis: sum('rGis'), rPtax: sum('rPtax'), rTotDed: sum('rTotDed'), rNet: sum('rNet'),
      pBasic: sum('pBasic'), pDa: sum('pDa'), pHra: sum('pHra'), pMed: sum('pMed'), pGross: sum('pGross'),
      pNps: sum('pNps'), pGis: sum('pGis'), pPtax: sum('pPtax'), pTotDed: sum('pTotDed'), pNet: sum('pNet'),
      dBasic: basicArr, dDa: daArr, dHra: hraArr, dMed: medArr, dNps: npsArr, effNps, dDaNps: daNpsArr, dGis: gisArr,
      dNet: c.deductNps ? sum('dNet') : sum('dNetNoNps'),
      prevDa: effPrevTotal, rawPrevDa: rawPrevTotal, rawPrevGross, rawPrevNet, paInfo, netArrear
    };
  }

  /* ===== MISSING DATA PRE-PRINT AUDIT ===== */
  function getMissingPrintFields(teacher, fmtKey) {
    if (!teacher || fmtKey === 'abstract') return [];
    const missing = [];
    const chk = (key, label, placeholder) => {
      if (!String(teacher[key] || '').trim()) missing.push({ key, label, placeholder });
    };
    if (fmtKey === 'full29') {
      chk('employeeId', 'Employee ID (HRMS)', 'जैसे: 40123456');
      chk('bankAccount', 'बैंक खाता संख्या (Account No)', 'खाता संख्या');
      chk('ifsc', 'IFSC कोड', 'SBIN0003267');
      chk('pan', 'PAN नंबर', 'ABCDE1234F');
      chk('dojService', 'DOJ Service (DD.MM.YYYY)', '06.02.2024');
      if (teacher.pdfTarget === 'EXC') chk('dojExclusive', 'DOJ Exclusive (DD.MM.YYYY)', '01.01.2025');
      chk('dojCurrent', 'DOJ School (DD.MM.YYYY)', '06.02.2024');
    } else if (fmtKey === 'shapath') {
      chk('fatherName', 'पिता / पति का नाम', 'पिता/पति का नाम');
      chk('address', 'स्थायी पता', 'ग्राम, पोस्ट, थाना, जिला');
      chk('dojCurrent', 'DOJ School (DD.MM.YYYY)', '06.02.2024');
    } else {
      chk('pran', 'PRAN नंबर', '12 अंकों का PRAN');
      if (['vihit_da', 'vihit_hra', 'vihit_both', 'register'].includes(fmtKey)) {
        chk('employeeId', 'Employee ID (HRMS)', 'जैसे: 40123456');
      }
    }
    return missing;
  }

  /* ===== SHARED PRINT SHEET BUILDER (ALL 9 FORMATS + V11 LAYOUT UPGRADES) ===== */
  /* ===== V11.4: ADMIN-ADJUSTABLE COLUMN WIDTHS & PER-COLUMN ALIGNMENT SCHEMAS ===== */
  const FORMAT_COL_DEFS = {
    vihit_da: [
      { label: 'माह का नाम', w: 17, align: 'left' },
      { label: 'मूल वेतन', w: 12, align: 'center' },
      { label: 'पूर्व प्राप्त DA', w: 23, align: 'center' },
      { label: 'दावा DA राशि', w: 23, align: 'center' },
      { label: 'अंतर राशि', w: 13, align: 'center' },
      { label: 'अभियुक्ति', w: 12, align: 'center' }
    ],
    vihit_hra: [
      { label: 'माह का नाम', w: 17, align: 'left' },
      { label: 'मूल वेतन', w: 12, align: 'center' },
      { label: 'पूर्व प्राप्त HRA', w: 23, align: 'center' },
      { label: 'दावा HRA राशि', w: 23, align: 'center' },
      { label: 'अंतर राशि', w: 13, align: 'center' },
      { label: 'अभियुक्ति', w: 12, align: 'center' }
    ],
    vihit_pdf: [
      { label: 'माह का नाम', w: 14, align: 'left' },
      { label: 'मूल वेतन', w: 15, align: 'center' },
      { label: 'पूर्व प्राप्त DA', w: 20, align: 'center' },
      { label: 'दावा DA राशि', w: 20, align: 'center' },
      { label: 'अंतर राशि', w: 15, align: 'center' },
      { label: 'अभियुक्ति', w: 16, align: 'center' }
    ],
    hra_order: [
      { label: 'माह का नाम', w: 13, align: 'left' },
      { label: 'मूल वेतन', w: 10, align: 'center' },
      { label: 'पूर्व प्राप्त HRA', w: 15, align: 'center' },
      { label: 'दावा HRA राशि', w: 15, align: 'center' },
      { label: 'अंतर राशि', w: 10, align: 'center' },
      { label: 'स्वीकृत्यादेश सं.', w: 14, align: 'center' },
      { label: 'प्रभावी तिथि', w: 12, align: 'center' },
      { label: 'अभियुक्ति', w: 11, align: 'center', optionalRemark: true }
    ],
    vihit_both: [
      { label: 'माह का नाम', w: 12, align: 'left' },
      { label: 'मूल वेतन', w: 8, align: 'center' },
      { label: 'प्राप्त DA', w: 10, align: 'center' },
      { label: 'दावा DA', w: 10, align: 'center' },
      { label: 'अंतर DA', w: 8, align: 'center' },
      { label: 'प्राप्त HRA', w: 10, align: 'center' },
      { label: 'दावा HRA', w: 10, align: 'center' },
      { label: 'अंतर HRA', w: 8, align: 'center' },
      { label: 'कुल अंतर', w: 12, align: 'center' },
      { label: 'अभियुक्ति', w: 12, align: 'center' }
    ],
    register: [
      { label: 'माह', w: 9, align: 'center' },
      { label: 'प्राप्त मूल', w: 8, align: 'center' },
      { label: 'प्राप्त DA', w: 11, align: 'center' },
      { label: 'प्राप्त HRA', w: 11, align: 'center' },
      { label: 'देय मूल', w: 8, align: 'center' },
      { label: 'देय DA', w: 11, align: 'center' },
      { label: 'देय HRA', w: 11, align: 'center' },
      { label: 'अंतर मूल', w: 7, align: 'center' },
      { label: 'अंतर DA', w: 8, align: 'center' },
      { label: 'अंतर HRA', w: 8, align: 'center' },
      { label: 'Total', w: 8, align: 'center' }
    ]
  };

  function getFormatColDefs(fmtKey, cfg) {
    const base = FORMAT_COL_DEFS[fmtKey];
    if (!base) return [];
    if (fmtKey === 'hra_order' && cfg && cfg.showRemarkCol === false) {
      return base.filter(d => !d.optionalRemark);
    }
    return base;
  }

  function getResolvedCols(fmtKey, cfg) {
    const defs = getFormatColDefs(fmtKey, cfg);
    if (!defs.length) return { defs: [], widths: [], aligns: [], colgroup: '' };
    const rawW = defs.map((d, i) => {
      const cw = (cfg && Array.isArray(cfg.colWidths) && Number(cfg.colWidths[i]) > 0) ? Number(cfg.colWidths[i]) : d.w;
      return Math.max(4, cw);
    });
    const sumW = rawW.reduce((a, b) => a + b, 0) || 100;
    const widths = rawW.map(w => +((w / sumW) * 100).toFixed(2));
    const aligns = defs.map((d, i) => {
      const ca = cfg && Array.isArray(cfg.colAligns) && cfg.colAligns[i];
      return (ca === 'left' || ca === 'center' || ca === 'right') ? ca : d.align;
    });
    const colgroup = `<colgroup>${widths.map(w => `<col style="width:${w}%;" />`).join('')}</colgroup>`;
    return { defs, widths, aligns, colgroup };
  }

  function colAlignStyle(align, extra) {
    const al = align === 'left' ? 'text-align:left; padding-left:6px;' : (align === 'right' ? 'text-align:right; padding-right:6px;' : 'text-align:center;');
    return extra ? `${al} ${extra}` : al;
  }

  function renderAmtPct(amt, pct, c, align) {
    const mode = (c && c.pctMode) || 'both';
    const alCls = 'al-' + (align || 'center');
    if (mode === 'none') return `<div class="amt-pct-wrap no-pct ${alCls}"><span class="amt-val">${amt}</span></div>`;
    const cls = ['amt-pct-wrap', alCls, mode === 'screen' ? 'pct-screen-only' : ''].filter(Boolean).join(' ');
    return `<div class="${cls}"><span class="amt-val">${amt}</span><span class="pct-tag">@${pct}%</span></div>`;
  }

  function buildSignatureRowHtml(c, school, hmLabelOverride) {
    const parts = [];
    const blk = (school && school.blockName) || 'कोईलवर';
    const dst = (school && school.districtName) || 'भोजपुर';
    if (c.showTeacherSig) parts.push(`<div class="sig-left">शिक्षक का हस्ताक्षर</div>`);
    if (c.showBeoSig) parts.push(`<div class="${parts.length ? 'sig-center' : 'sig-left'}">प्रखंड शिक्षा पदाधिकारी, ${esc(blk)} (${esc(dst)})</div>`);
    if (c.showHmSig) {
      const hmTitle = hmLabelOverride || 'प्रधानाध्यापक का हस्ताक्षर एवं मुहर';
      const hmName = String((school && school.hmName) || '').trim();
      const pos = c.hmNamePos || 'hide';
      let hmInner = `<div>${hmTitle}</div>`;
      if (hmName && pos === 'above') hmInner = `<div style="margin-bottom:2px;">${esc(hmName)}</div><div>${hmTitle}</div>`;
      else if (hmName && pos === 'below') hmInner = `<div>${hmTitle}</div><div style="margin-top:2px;">${esc(hmName)}</div>`;
      parts.push(`<div class="sig-right" style="text-align:center; line-height:1.35;">${hmInner}</div>`);
    }
    if (!parts.length) return '';
    return `<div class="z-sig-row style-zone" data-zone="sig" onclick="selectStyleZone('sig', event)">${parts.join('')}</div>`;
  }

  function applyCssVarsForConfig(c, targetEl) {
    const elStyle = targetEl ? targetEl.style : document.documentElement.style;
    elStyle.setProperty('--pdf-font-size', c.fontSize + 'pt');
    elStyle.setProperty('--pdf-header-size', c.headerSize + 'pt');
    elStyle.setProperty('--pdf-meta-size', c.metaSize + 'pt');
    elStyle.setProperty('--pdf-meta-pad', c.metaPadPx + 'px');
    elStyle.setProperty('--pdf-meta-lh', String(c.metaLineHeight ?? 1.65));
    elStyle.setProperty('--pdf-meta-item-gap', Number(c.metaItemGapPx ?? 38) + 'px');
    elStyle.setProperty('--pdf-meta-mb', Number(c.metaBottomGapPx ?? 10) + 'px');
    elStyle.setProperty('--pdf-th-size', c.thSize + 'pt');
    elStyle.setProperty('--pdf-sum-size', c.sumSize + 'pt');
    elStyle.setProperty('--pdf-sig-size', c.sigSize + 'pt');
    elStyle.setProperty('--pdf-sig-gap', c.sigGapPx + 'px');
    elStyle.setProperty('--pdf-row-height', c.rowHeight + 'px');
    elStyle.setProperty('--pct-gap-px', c.pctGapPx + 'px');
    elStyle.setProperty('--pdf-left-cm', c.leftCm + 'cm');
    elStyle.setProperty('--pdf-right-cm', c.rightCm + 'cm');
    elStyle.setProperty('--pdf-top-cm', c.topCm + 'cm');
    elStyle.setProperty('--pdf-bottom-cm', c.bottomCm + 'cm');
    elStyle.setProperty('--z-title-w', c.titleBold ? '800' : '500');
    elStyle.setProperty('--z-meta-w', c.metaBold ? '700' : '500');
    elStyle.setProperty('--z-sum-w', c.sumBold ? '700' : '500');
    elStyle.setProperty('--z-sig-w', c.sigBold ? '700' : '500');
  }

  function buildFormatSheetsHtml(fmtKey, ctx) {
    const c = ctx.cfg;
    const t = ctx.teacher || {};
    const s = ctx.school || {};
    const empId = String(ctx.employeeId || t.employeeId || '').trim();
    const isPortrait = c.orientation === 'portrait';
    const computed = (ctx.activeRows || []).map(computeRow);
    const tot = computeTotals(computed, ctx.priorArrears || [], c);
    const pa = tot.paInfo;
    const dst = s.districtName || 'भोजपुर';

    const lGuide = c.leftCm >= 0.5 ? `<div class="binding-guide no-print"><span>बायाँ (${Number(c.leftCm).toFixed(1)}cm)</span></div>` : '';
    const tGuide = c.topCm >= 0.5 ? `<div class="top-guide no-print"><span>ऊपर (${Number(c.topCm).toFixed(1)}cm)</span></div>` : '';
    const rGuide = c.rightCm >= 0.5 ? `<div class="right-guide no-print"></div>` : '';
    const bGuide = c.bottomCm >= 0.5 ? `<div class="bottom-guide no-print"></div>` : '';

    const wrapSheet = (htmlBody, pageLabel) => `
      <div class="pdf-sheet ${isPortrait ? 'portrait' : ''}" data-orient="${c.orientation}" data-fmt="${fmtKey}">
        ${lGuide}${tGuide}${rGuide}${bGuide}
        <div class="page-tag no-print">${esc(pageLabel || `${c.orientation === 'portrait' ? 'Portrait' : 'Landscape'} • L:${c.leftCm} R:${c.rightCm} T:${c.topCm} B:${c.bottomCm}cm`)}</div>
        ${htmlBody}
      </div>`;

    const chunkList = (arr, limit) => {
      const rpp = Number(limit) || 999;
      if (rpp >= 999 || arr.length <= rpp) return [arr];
      const out = [];
      for (let i = 0; i < arr.length; i += rpp) out.push(arr.slice(i, i + rpp));
      return out;
    };

    const vihitHdr = subTitle => {
      let sn = 1;
      const l1 = `<div class="z-meta-line">${sn++}. कर्मचारी का नाम / पदनाम :- <u>${esc(t.name || '')} (${esc(t.designation || t.teacherClass || '')})</u></div>`;
      const idParts = [];
      if (c.showMetaPran !== false) idParts.push(`<span>${sn++}. प्राण न० :- <u>${esc(t.pran || '')}</u></span>`);
      if (c.showMetaEsks !== false) idParts.push(`<span>${sn++}. ESKS ID :- <u>${esc(t.teacherId || '')}</u></span>`);
      if (c.showMetaEmpId !== false) idParts.push(`<span>${sn++}. Employee ID :- <u>${esc(empId)}</u></span>`);
      const l2 = idParts.length ? `<div class="z-meta-idrow">${idParts.join('')}</div>` : '';
      const l3 = c.showSchoolLine !== false ? `<div class="z-meta-line">${sn++}. विद्यालय :- <u>${esc(s.schoolName || '')}</u></div>` : '';
      return `
      <div class="z-title style-zone" data-zone="title" onclick="selectStyleZone('title', event)" style="text-decoration:underline;">विहित प्रपत्र (${esc(subTitle)})</div>
      <div class="z-meta-block style-zone" data-zone="meta" onclick="selectStyleZone('meta', event)">
        ${l1}${l2}${l3}
      </div>`;
    };

    if (fmtKey === 'vihit_da') {
      const colCfg = getResolvedCols('vihit_da', c);
      const al = colCfg.aligns;
      const list = c.onlyDiffRows ? computed.filter(x => x.dDa !== 0) : computed;
      const rTot = list.reduce((a, b) => a + b.rDa, 0), pTot = list.reduce((a, b) => a + b.pDa, 0), dTot = list.reduce((a, b) => a + b.dDa, 0);
      const daNps = c.deductNps ? list.reduce((a, b) => a + b.dDaNps, 0) : 0;
      const netDa = dTot - daNps - pa.deductTotal;
      const paRowsDa = pa.displayItems.map(item => `
        <tr class="tot-row"><td colspan="4" style="text-align:right; padding-right:8px;">${esc(item.label)}${item.deduct ? ' (-)' : ' (सूचनार्थ)'}</td><td class="num-nw" style="${colAlignStyle(al[4])}">${item.deduct ? '-' + item.net : item.net}</td><td></td></tr>`).join('');
      const extraFinalNeeded = c.deductNps || pa.displayItems.length > 0;
      const npsRowsHtml = (c.deductNps ? `<tr class="tot-row"><td colspan="4" style="text-align:right; padding-right:8px;">NPS कटौती (-10%)</td><td class="num-nw" style="${colAlignStyle(al[4])}">-${daNps}</td><td></td></tr>` : '')
        + paRowsDa
        + (extraFinalNeeded ? `<tr class="tot-row"><td colspan="4" style="text-align:right; padding-right:8px;">शुद्ध देय अंतर राशि (Net Payable)</td><td class="num-nw" style="${colAlignStyle(al[4])}">${netDa}</td><td></td></tr>` : '');
      const chunks = chunkList(list, c.rowsPerPage);
      return chunks.map((chunk, pIdx) => {
        const isLast = pIdx === chunks.length - 1;
        return wrapSheet(`
          ${vihitHdr('महंगाई भत्ता अंतर राशि — DA Arrear' + (chunks.length > 1 ? ` (पेज ${pIdx + 1}/${chunks.length})` : ''))}
          <table class="arr-print-tbl">
            ${colCfg.colgroup}
            <thead class="style-zone" data-zone="th" onclick="selectStyleZone('th', event)">
              <tr><th>माह का नाम</th><th>मूल वेतन</th><th>पूर्व में प्राप्त महंगाई भत्ता की राशि</th><th>महंगाई भत्ता दावा की राशि</th><th>अंतर राशि</th><th>अभियुक्ति</th></tr>
            </thead>
            <tbody class="style-zone" data-zone="td" onclick="selectStyleZone('td', event)">
              ${chunk.map(r => `<tr><td style="${colAlignStyle(al[0], 'font-weight:600;')}">${esc(hindiMonthLabel(r))}</td><td class="num-nw" style="${colAlignStyle(al[1])}">${r.pBasic}</td><td style="${colAlignStyle(al[2])}">${renderAmtPct(r.rDa, r.rDaPct, c, al[2])}</td><td style="${colAlignStyle(al[3])}">${renderAmtPct(r.pDa, r.pDaPct, c, al[3])}</td><td class="num-nw" style="${colAlignStyle(al[4], 'font-weight:700;')}">${r.dDa}</td><td style="${colAlignStyle(al[5])}">${esc(r.remark || '')}</td></tr>`).join('')}
              ${isLast ? `<tr class="tot-row"><td style="${colAlignStyle(al[0])}">कुल योग</td><td style="${colAlignStyle(al[1])}">—</td><td class="num-nw" style="${colAlignStyle(al[2])}">${rTot}</td><td class="num-nw" style="${colAlignStyle(al[3])}">${pTot}</td><td class="num-nw" style="${colAlignStyle(al[4])}">${dTot}</td><td></td></tr>${npsRowsHtml}` : ''}
            </tbody>
          </table>
          ${isLast ? `<div class="z-summary style-zone" data-zone="summary" onclick="selectStyleZone('summary', event)">${extraFinalNeeded ? `शुद्ध देय राशि :- ₹${netDa} &nbsp;|&nbsp; शब्दों में :- ` : 'कुल अंतर राशि शब्दों में :- '}Rupees ${esc(numberToWords(netDa))}</div>${buildSignatureRowHtml(c, s)}` : `<div style="text-align:right; font-size:0.78rem; font-weight:700; margin-top:6px;">क्रमशः अगले पेज पर (Page ${pIdx + 2}) →</div>`}
        `, `पेज ${pIdx + 1}/${chunks.length} • ${c.orientation}`);
      }).join('');
    }

    if (fmtKey === 'vihit_pdf') {
      const colCfg = getResolvedCols('vihit_pdf', c);
      const al = colCfg.aligns;
      let hdrRecPct = '50', hdrPayPct = '55', bodyRowsHtml = '';
      let totRec = 0, totPay = 0, totDiff = 0, totDaNps = 0;
      if (c.vihitPdfMode === 'fixed2526') {
        const byKey = new Map(computed.map(x => [x.monthKey, x]));
        const block1 = [['2025-01','जनवरी 2025'],['2025-02','फरवरी 2025'],['2025-03','मार्च 2025'],['2025-04','अप्रैल 2025'],['2025-05','मई 2025'],['2025-06','जून 2025']];
        const block2 = [['2026-07','जुलाई 2026'],['2026-08','अगस्त 2026'],['2026-09','सितम्बर 2026'],['2026-10','अक्टूबर 2026']];
        const mkRow = (k, lbl) => {
          const r = byKey.get(k);
          if (r) { totRec += r.rDa; totPay += r.pDa; totDiff += r.dDa; totDaNps += r.dDaNps; }
          return `<tr><td class="m-col" style="${colAlignStyle(al[0])}">${lbl}</td><td style="${colAlignStyle(al[1])}"><div class="vihit-cell-edit" contenteditable="true">${r ? r.pBasic : ''}</div></td><td style="${colAlignStyle(al[2])}"><div class="vihit-cell-edit" contenteditable="true">${r ? r.rDa : ''}</div></td><td style="${colAlignStyle(al[3])}"><div class="vihit-cell-edit" contenteditable="true">${r ? r.pDa : ''}</div></td><td style="${colAlignStyle(al[4], 'font-weight:700;')}"><div class="vihit-cell-edit" contenteditable="true">${r ? r.dDa : ''}</div></td><td style="${colAlignStyle(al[5])}"><div class="vihit-cell-edit" contenteditable="true">${r ? esc(r.remark || '') : ''}</div></td></tr>`;
        };
        bodyRowsHtml = block1.map(([k, l]) => mkRow(k, l)).join('') + `<tr class="slab-div-row"><td></td><td></td><td>@ 60%</td><td>@ 63 %</td><td></td><td></td></tr>` + block2.map(([k, l]) => mkRow(k, l)).join('');
      } else {
        const list = c.vihitPdfOnlyDiff ? computed.filter(x => x.dDa !== 0) : computed;
        if (list.length) {
          hdrRecPct = String(list[0].rDaPct); hdrPayPct = String(list[0].pDaPct);
          let prevSlab = `${list[0].rDaPct}|${list[0].pDaPct}`;
          list.forEach((r, idx) => {
            const curSlab = `${r.rDaPct}|${r.pDaPct}`;
            if (idx > 0 && curSlab !== prevSlab) { bodyRowsHtml += `<tr class="slab-div-row"><td></td><td></td><td>@ ${r.rDaPct}%</td><td>@ ${r.pDaPct} %</td><td></td><td></td></tr>`; prevSlab = curSlab; }
            totRec += r.rDa; totPay += r.pDa; totDiff += r.dDa; totDaNps += r.dDaNps;
            bodyRowsHtml += `<tr><td class="m-col" style="${colAlignStyle(al[0])}">${esc(hindiMonthLabel(r))}</td><td style="${colAlignStyle(al[1])}"><div class="vihit-cell-edit" contenteditable="true">${r.pBasic}</div></td><td style="${colAlignStyle(al[2])}"><div class="vihit-cell-edit" contenteditable="true">${r.rDa}</div></td><td style="${colAlignStyle(al[3])}"><div class="vihit-cell-edit" contenteditable="true">${r.pDa}</div></td><td style="${colAlignStyle(al[4], 'font-weight:700;')}"><div class="vihit-cell-edit" contenteditable="true">${r.dDa}</div></td><td style="${colAlignStyle(al[5])}"><div class="vihit-cell-edit" contenteditable="true">${esc(r.remark || '')}</div></td></tr>`;
          });
        } else {
          bodyRowsHtml = `<tr><td colspan="6" style="padding:16px; color:#64748b;">कोई DA अंतर डेटा नहीं मिला।</td></tr>`;
        }
      }
      const empLine = `${t.name || ''}${t.designation ? ' / ' + t.designation : (t.teacherClass ? ' (' + t.teacherClass + ')' : '')}`;
      let mSn = 1;
      const metaRows = [`<tr><td style="width:235px;">${mSn++}.&nbsp;&nbsp;कर्मचारी का नाम / पदनाम</td><td style="width:22px; text-align:center;">-</td><td><span class="vihit-cell-edit" contenteditable="true">${esc(empLine)}</span></td></tr>`];
      if (c.showMetaPran !== false) metaRows.push(`<tr><td>${mSn++}.&nbsp;&nbsp;प्राण न० .</td><td style="text-align:center;">-</td><td><span class="vihit-cell-edit" contenteditable="true">${esc(t.pran || '')}</span></td></tr>`);
      if (c.showMetaEsks === true) metaRows.push(`<tr><td>${mSn++}.&nbsp;&nbsp;ESKS ID</td><td style="text-align:center;">-</td><td><span class="vihit-cell-edit" contenteditable="true">${esc(t.teacherId || '')}</span></td></tr>`);
      if (c.showMetaEmpId === true) metaRows.push(`<tr><td>${mSn++}.&nbsp;&nbsp;Employee ID</td><td style="text-align:center;">-</td><td><span class="vihit-cell-edit" contenteditable="true">${esc(empId)}</span></td></tr>`);
      if (c.showSchoolLine !== false) metaRows.push(`<tr><td>${mSn++}.&nbsp;&nbsp;विद्यालय का नाम</td><td style="text-align:center;">-</td><td><span class="vihit-cell-edit" contenteditable="true">${esc(s.schoolName || '')}</span></td></tr>`);

      return wrapSheet(`
        <div class="z-title style-zone" data-zone="title" onclick="selectStyleZone('title', event)">विहित प्रपत्र</div>
        <table class="vihit-pdf-meta style-zone" data-zone="meta" onclick="selectStyleZone('meta', event)">
          ${metaRows.join('')}
        </table>
        <table class="vihit-pdf-tbl">
          ${colCfg.colgroup}
          <thead class="style-zone" data-zone="th" onclick="selectStyleZone('th', event)">
            <tr><th>माह का नाम</th><th>मूल वेतन</th><th>पूर्व में प्राप्त महंगाई भत्ता कि<br />राशि @ ${esc(hdrRecPct)}%</th><th>महंगाई भत्ता दावा की राशि<br />@${esc(hdrPayPct)}%</th><th>अंतर राशि</th><th>अभियुक्ति</th></tr>
          </thead>
          <tbody class="style-zone" data-zone="td" onclick="selectStyleZone('td', event)">
            ${bodyRowsHtml}
            <tr class="tot-pdf-row"><td class="m-col" style="${colAlignStyle(al[0])}">कुल योग</td><td></td><td style="${colAlignStyle(al[2])}">${totRec || ''}</td><td style="${colAlignStyle(al[3])}">${totPay || ''}</td><td style="${colAlignStyle(al[4])}">${totDiff || ''}</td><td></td></tr>
            ${c.deductNps && totDiff > 0 ? `<tr class="tot-pdf-row"><td colspan="4" style="text-align:right; padding-right:10px;">NPS कटौती (-10%)</td><td style="${colAlignStyle(al[4])}">-${totDaNps}</td><td></td></tr>` : ''}
            ${pa.displayItems.map(item => `<tr class="tot-pdf-row"><td colspan="4" style="text-align:right; padding-right:10px;">${esc(item.label)}${item.deduct ? ' (-)' : ''}</td><td style="${colAlignStyle(al[4])}">${item.deduct ? '-' + item.net : item.net}</td><td></td></tr>`).join('')}
            ${((c.deductNps && totDiff > 0) || pa.displayItems.length > 0) ? `<tr class="tot-pdf-row"><td colspan="4" style="text-align:right; padding-right:10px;">शुद्ध देय अंतर राशि</td><td style="${colAlignStyle(al[4])}">${totDiff - (c.deductNps ? totDaNps : 0) - pa.deductTotal}</td><td></td></tr>` : ''}
          </tbody>
        </table>
        ${buildSignatureRowHtml(c, s, 'प्रधानाध्यापक का हस्ताक्षर')}
      `);
    }

    if (fmtKey === 'vihit_hra') {
      const colCfg = getResolvedCols('vihit_hra', c);
      const al = colCfg.aligns;
      const list = c.onlyDiffRows ? computed.filter(x => x.dHra !== 0) : computed;
      const rTot = list.reduce((a, b) => a + b.rHra, 0), pTot = list.reduce((a, b) => a + b.pHra, 0), dTot = list.reduce((a, b) => a + b.dHra, 0);
      const chunks = chunkList(list, c.rowsPerPage);
      return chunks.map((chunk, pIdx) => {
        const isLast = pIdx === chunks.length - 1;
        return wrapSheet(`
          ${vihitHdr('आवास भत्ता अंतर राशि — HRA Arrear' + (chunks.length > 1 ? ` (पेज ${pIdx + 1}/${chunks.length})` : ''))}
          <table class="arr-print-tbl">
            ${colCfg.colgroup}
            <thead class="style-zone" data-zone="th" onclick="selectStyleZone('th', event)">
              <tr><th>माह का नाम</th><th>मूल वेतन</th><th>पूर्व में प्राप्त आवास भत्ता (HRA)</th><th>आवास भत्ता (HRA) दावा राशि</th><th>अंतर राशि</th><th>अभियुक्ति</th></tr>
            </thead>
            <tbody class="style-zone" data-zone="td" onclick="selectStyleZone('td', event)">
              ${chunk.map(r => `<tr><td style="${colAlignStyle(al[0], 'font-weight:600;')}">${esc(hindiMonthLabel(r))}</td><td class="num-nw" style="${colAlignStyle(al[1])}">${r.pBasic}</td><td style="${colAlignStyle(al[2])}">${renderAmtPct(r.rHra, r.rHraPct, c, al[2])}</td><td style="${colAlignStyle(al[3])}">${renderAmtPct(r.pHra, r.pHraPct, c, al[3])}</td><td class="num-nw" style="${colAlignStyle(al[4], 'font-weight:700;')}">${r.dHra}</td><td style="${colAlignStyle(al[5])}">${esc(r.remark || '')}</td></tr>`).join('')}
              ${isLast ? `<tr class="tot-row"><td style="${colAlignStyle(al[0])}">कुल योग</td><td style="${colAlignStyle(al[1])}">—</td><td class="num-nw" style="${colAlignStyle(al[2])}">${rTot}</td><td class="num-nw" style="${colAlignStyle(al[3])}">${pTot}</td><td class="num-nw" style="${colAlignStyle(al[4])}">${dTot}</td><td></td></tr>` : ''}
            </tbody>
          </table>
          ${isLast ? `<div class="z-summary style-zone" data-zone="summary" onclick="selectStyleZone('summary', event)">कुल आवास भत्ता अंतर राशि शब्दों में :- Rupees ${esc(numberToWords(dTot))}</div>${buildSignatureRowHtml(c, s)}` : `<div style="text-align:right; font-size:0.78rem; font-weight:700; margin-top:6px;">क्रमशः अगले पेज पर (Page ${pIdx + 2}) →</div>`}
        `, `पेज ${pIdx + 1}/${chunks.length} • ${c.orientation}`);
      }).join('');
    }

    if (fmtKey === 'hra_order') {
      const colCfg = getResolvedCols('hra_order', c);
      const al = colCfg.aligns;
      const list = c.onlyDiffRows ? computed.filter(x => x.dHra !== 0) : computed;
      const bTot = list.reduce((a, b) => a + b.pBasic, 0), rTot = list.reduce((a, b) => a + b.rHra, 0), pTot = list.reduce((a, b) => a + b.pHra, 0), dTot = list.reduce((a, b) => a + b.dHra, 0);
      const uniqPayPct = [...new Set(list.map(x => x.pHraPct))], payPctHdr = uniqPayPct.length === 1 ? `@${uniqPayPct[0]}%` : '@10%';
      const uniqRecPct = [...new Set(list.map(x => x.rHraPct))], recPctHdr = uniqRecPct.length === 1 ? `@${uniqRecPct[0]}%` : '@_';
      const desigDisp = t.pdfTarget === 'EXC'
        ? `EXCLUSIVE-${t.subType || '1'}${t.teacherClass ? ' (' + t.teacherClass + ')' : ''}`
        : `${t.pdfTarget === 'BPSC' ? 'BPSC ' + (t.subType || '') : ''}${t.designation ? ' (' + t.designation + ')' : ''}`.trim() || (t.designation || '');
      const fmtOrderLines = txt => esc(txt || '').replace(/\s*\/\s*/, ' /<br />');
      const remHdr = c.showRemarkCol ? `<th>अभियुक्ति</th>` : '';
      const hraIdSpans = [];
      if (c.showMetaPran !== false) hraIdSpans.push(`<span>प्राण न . :- ${esc(t.pran || '')}</span>`);
      if (c.showHraEmpId) hraIdSpans.push(`<span>Employee ID :- ${esc(empId)}</span>`);
      if (c.showHraEsksId) hraIdSpans.push(`<span>ESKS ID :- ${esc(t.teacherId || '')}</span>`);
      const chunks = chunkList(list, c.rowsPerPage);
      return chunks.map((chunk, pIdx) => {
        const isLast = pIdx === chunks.length - 1;
        const orderSpans = new Array(chunk.length).fill(0), effSpans = new Array(chunk.length).fill(0);
        for (let i = 0; i < chunk.length; ) { const v = (chunk[i].hraOrderNo || '').trim(); let j = i + 1; while (j < chunk.length && (chunk[j].hraOrderNo || '').trim() === v) j++; orderSpans[i] = j - i; i = j; }
        for (let i = 0; i < chunk.length; ) { const v = (chunk[i].hraEffDate || '').trim(); let j = i + 1; while (j < chunk.length && (chunk[j].hraEffDate || '').trim() === v) j++; effSpans[i] = j - i; i = j; }
        return wrapSheet(`
          <div class="hra-ord-hdr style-zone" data-zone="meta" onclick="selectStyleZone('meta', event)">
            <div class="hra-ord-row1"><span class="hra-ord-name">कर्मचारी का नाम - ${esc(t.name || '')}</span><span>पदनाम– ${esc(desigDisp)}${chunks.length > 1 ? ` &nbsp;(पेज ${pIdx + 1}/${chunks.length})` : ''}</span></div>
            <div>विद्यालय नाम- ${esc(s.schoolName || '')}</div>
            ${hraIdSpans.length ? `<div class="z-meta-idrow">${hraIdSpans.join('')}</div>` : ''}
          </div>
          <table class="hra-ord-tbl">
            ${colCfg.colgroup}
            <thead class="style-zone" data-zone="th" onclick="selectStyleZone('th', event)">
              <tr>
                <th>माह का नाम</th>
                <th>मूल वेतन</th>
                <th>पूर्व मे प्राप्त आवास<br />भत्ता की राशि ${esc(recPctHdr)}</th>
                <th>आवास भत्ता दावा<br />की राशि ${esc(payPctHdr)}</th>
                <th>अंतर राशि</th>
                <th>आवास भत्ता मे संशोधन<br />स्वीकृत्यादेश की संख्या</th>
                <th>किस तिथि से वर्धित<br />भुगतान स्वीकृत है</th>
                ${remHdr}
              </tr>
            </thead>
            <tbody class="style-zone" data-zone="td" onclick="selectStyleZone('td', event)">
              ${chunk.length ? chunk.map((r, i) => `
                <tr>
                  <td class="m-col" style="${colAlignStyle(al[0])}">${esc(hindiMonthLabel(r))}</td>
                  <td class="num-nw" style="${colAlignStyle(al[1])}">${r.pBasic}</td><td class="num-nw" style="${colAlignStyle(al[2])}">${r.rHra}</td><td class="num-nw" style="${colAlignStyle(al[3])}">${r.pHra}</td>
                  <td class="num-nw" style="${colAlignStyle(al[4], 'font-weight:700;')}">${r.dHra}</td>
                  ${orderSpans[i] > 0 ? `<td class="ord-merged" style="${colAlignStyle(al[5])}" rowspan="${orderSpans[i]}">${fmtOrderLines(r.hraOrderNo)}</td>` : ''}
                  ${effSpans[i] > 0 ? `<td class="eff-merged" style="${colAlignStyle(al[6])}" rowspan="${effSpans[i]}">${esc(r.hraEffDate || '')}</td>` : ''}
                  ${c.showRemarkCol ? `<td style="${colAlignStyle(al[7])}">${esc(r.remark || '')}</td>` : ''}
                </tr>`).join('') : `<tr><td colspan="${c.showRemarkCol ? 8 : 7}" style="padding:16px; color:#64748b;">Pay Slip PDF अपलोड करें या माह जोड़ें।</td></tr>`}
              ${isLast ? `<tr class="tot-hra-row"><td style="${colAlignStyle(al[0])}">कुल</td><td class="num-nw" style="${colAlignStyle(al[1])}">${bTot}</td><td class="num-nw" style="${colAlignStyle(al[2])}">${rTot}</td><td class="num-nw" style="${colAlignStyle(al[3])}">${pTot}</td><td class="num-nw" style="${colAlignStyle(al[4])}">${dTot}</td><td colspan="${c.showRemarkCol ? 3 : 2}"></td></tr>` : ''}
            </tbody>
          </table>
          ${isLast ? `<div class="z-summary style-zone" data-zone="summary" onclick="selectStyleZone('summary', event)">कुल अंतर राशि शब्दों में :- Rupees ${esc(numberToWords(dTot))}</div>${buildSignatureRowHtml(c, s)}` : `<div style="text-align:right; font-size:0.78rem; font-weight:700; margin-top:6px;">क्रमशः अगले पेज पर (Page ${pIdx + 2}) →</div>`}
        `, `पेज ${pIdx + 1}/${chunks.length} • ${c.orientation}`);
      }).join('');
    }

    if (fmtKey === 'vihit_both') {
      const colCfg = getResolvedCols('vihit_both', c);
      const al = colCfg.aligns;
      const list = c.onlyDiffRows ? computed.filter(x => x.dDa !== 0 || x.dHra !== 0) : computed;
      const rDaT = list.reduce((a, b) => a + b.rDa, 0), pDaT = list.reduce((a, b) => a + b.pDa, 0), dDaT = list.reduce((a, b) => a + b.dDa, 0);
      const rHraT = list.reduce((a, b) => a + b.rHra, 0), pHraT = list.reduce((a, b) => a + b.pHra, 0), dHraT = list.reduce((a, b) => a + b.dHra, 0);
      const gTot = dDaT + dHraT, bothNps = c.deductNps ? list.reduce((a, b) => a + b.dDaNps, 0) : 0;
      const netBoth = gTot - bothNps - pa.deductTotal;
      const paLineBoth = pa.displayItems.map(item => ` &nbsp;|&nbsp; ${esc(item.label)}${item.deduct ? ' (-)' : ''}: ₹${item.net}`).join('');
      const chunks = chunkList(list, c.rowsPerPage);
      return chunks.map((chunk, pIdx) => {
        const isLast = pIdx === chunks.length - 1;
        return wrapSheet(`
          ${vihitHdr('DA एवं HRA दोनों अंतर राशि विवरणी' + (chunks.length > 1 ? ` (पेज ${pIdx + 1}/${chunks.length})` : ''))}
          <table class="arr-print-tbl">
            ${colCfg.colgroup}
            <thead class="style-zone" data-zone="th" onclick="selectStyleZone('th', event)">
              <tr><th rowspan="2">माह का नाम</th><th rowspan="2">मूल वेतन</th><th colspan="3">महंगाई भत्ता (DA)</th><th colspan="3">आवास भत्ता (HRA)</th><th rowspan="2">कुल अंतर<br>(DA + HRA)</th><th rowspan="2">अभियुक्ति</th></tr>
              <tr><th>प्राप्त DA</th><th>दावा DA</th><th>अंतर DA</th><th>प्राप्त HRA</th><th>दावा HRA</th><th>अंतर HRA</th></tr>
            </thead>
            <tbody class="style-zone" data-zone="td" onclick="selectStyleZone('td', event)">
              ${chunk.map(r => `<tr><td style="${colAlignStyle(al[0], 'font-weight:600;')}">${esc(hindiMonthLabel(r))}</td><td class="num-nw" style="${colAlignStyle(al[1])}">${r.pBasic}</td><td style="${colAlignStyle(al[2])}">${renderAmtPct(r.rDa, r.rDaPct, c, al[2])}</td><td style="${colAlignStyle(al[3])}">${renderAmtPct(r.pDa, r.pDaPct, c, al[3])}</td><td class="num-nw" style="${colAlignStyle(al[4], 'font-weight:700;')}">${r.dDa}</td><td style="${colAlignStyle(al[5])}">${renderAmtPct(r.rHra, r.rHraPct, c, al[5])}</td><td style="${colAlignStyle(al[6])}">${renderAmtPct(r.pHra, r.pHraPct, c, al[6])}</td><td class="num-nw" style="${colAlignStyle(al[7], 'font-weight:700;')}">${r.dHra}</td><td class="num-nw" style="${colAlignStyle(al[8], 'font-weight:800;')}">${r.dDa + r.dHra}</td><td style="${colAlignStyle(al[9])}">${esc(r.remark || '')}</td></tr>`).join('')}
              ${isLast ? `<tr class="tot-row"><td style="${colAlignStyle(al[0])}">कुल योग</td><td style="${colAlignStyle(al[1])}">—</td><td class="num-nw" style="${colAlignStyle(al[2])}">${rDaT}</td><td class="num-nw" style="${colAlignStyle(al[3])}">${pDaT}</td><td class="num-nw" style="${colAlignStyle(al[4])}">${dDaT}</td><td class="num-nw" style="${colAlignStyle(al[5])}">${rHraT}</td><td class="num-nw" style="${colAlignStyle(al[6])}">${pHraT}</td><td class="num-nw" style="${colAlignStyle(al[7])}">${dHraT}</td><td class="num-nw" style="${colAlignStyle(al[8])}">${gTot}</td><td></td></tr>` : ''}
            </tbody>
          </table>
          ${isLast ? `<div class="z-summary style-zone" data-zone="summary" onclick="selectStyleZone('summary', event)">कुल DA+HRA अंतर राशि :- ₹${gTot}${c.deductNps ? ` &nbsp;|&nbsp; NPS कटौती (-10% DA पर) :- ₹${bothNps}` : ''}${paLineBoth}${(c.deductNps || pa.displayItems.length) ? ` &nbsp;|&nbsp; <u>शुद्ध देय :- ₹${netBoth}</u>` : ''} &nbsp;|&nbsp; शब्दों में :- Rupees ${esc(numberToWords(netBoth))}</div>${buildSignatureRowHtml(c, s)}` : `<div style="text-align:right; font-size:0.78rem; font-weight:700; margin-top:6px;">क्रमशः अगले पेज पर (Page ${pIdx + 2}) →</div>`}
        `, `पेज ${pIdx + 1}/${chunks.length} • ${c.orientation}`);
      }).join('');
    }

    if (fmtKey === 'register') {
      const colCfg = getResolvedCols('register', c);
      const al = colCfg.aligns;
      const list = c.onlyDiffRows ? computed.filter(x => (x.dBasic !== 0 || x.dDa !== 0 || x.dHra !== 0)) : computed;
      const regMetaSpans = [`<span>नाम: ${esc(t.name || '')}${t.teacherClass ? ' (' + esc(t.teacherClass) + ')' : ''}</span>`];
      if (c.showMetaEsks !== false) regMetaSpans.push(`<span>ESKS ID: ${esc(t.teacherId || '')}</span>`);
      if (c.showMetaEmpId !== false) regMetaSpans.push(`<span>Employee ID: ${esc(empId)}</span>`);
      if (c.showMetaPran !== false) regMetaSpans.push(`<span>PRAN: ${esc(t.pran || '')}</span>`);
      const chunks = chunkList(list, c.rowsPerPage);
      return chunks.map((chunk, pIdx) => {
        const isLast = pIdx === chunks.length - 1;
        return wrapSheet(`
          <div class="z-title style-zone" data-zone="title" onclick="selectStyleZone('title', event)">${esc(s.schoolName || '')} — अंतर वेतन सारणी (प्राप्त / देय / अन्तर)${chunks.length > 1 ? ` (पेज ${pIdx + 1}/${chunks.length})` : ''}</div>
          <div class="z-meta-bar style-zone" data-zone="meta" onclick="selectStyleZone('meta', event)">
            ${regMetaSpans.join('')}
          </div>
          <table class="arr-print-tbl">
            ${colCfg.colgroup}
            <thead class="style-zone" data-zone="th" onclick="selectStyleZone('th', event)">
              <tr><th rowspan="2">माह</th><th colspan="3">प्राप्त राशि</th><th colspan="3">देय राशि</th><th colspan="4">अन्तर राशि</th></tr>
              <tr><th>मूल वेतन</th><th>DA</th><th>HRA</th><th>मूल वेतन</th><th>DA</th><th>HRA</th><th>मूल वेतन</th><th>DA</th><th>HRA</th><th>Total</th></tr>
            </thead>
            <tbody class="style-zone" data-zone="td" onclick="selectStyleZone('td', event)">
              ${chunk.map(r => {
                const rowTot = r.dBasic + r.dDa + r.dHra;
                return `<tr><td style="${colAlignStyle(al[0], 'font-weight:700;')}">${esc(r.label)}</td><td class="num-nw" style="${colAlignStyle(al[1])}">${r.rBasic}</td><td style="${colAlignStyle(al[2])}">${renderAmtPct(r.rDa, r.rDaPct, c, al[2])}</td><td style="${colAlignStyle(al[3])}">${renderAmtPct(r.rHra, r.rHraPct, c, al[3])}</td><td class="num-nw" style="${colAlignStyle(al[4])}">${r.pBasic}</td><td style="${colAlignStyle(al[5])}">${renderAmtPct(r.pDa, r.pDaPct, c, al[5])}</td><td style="${colAlignStyle(al[6])}">${renderAmtPct(r.pHra, r.pHraPct, c, al[6])}</td><td class="num-nw" style="${colAlignStyle(al[7])}">${r.dBasic || '—'}</td><td class="num-nw" style="${colAlignStyle(al[8])}">${r.dDa || '—'}</td><td class="num-nw" style="${colAlignStyle(al[9])}">${r.dHra || '—'}</td><td class="num-nw" style="${colAlignStyle(al[10], 'font-weight:700;')}">${rowTot || '—'}</td></tr>`;
              }).join('')}
              ${isLast ? `<tr class="tot-row"><td style="${colAlignStyle(al[0])}">कुल योग</td><td class="num-nw" style="${colAlignStyle(al[1])}">${tot.rBasic}</td><td class="num-nw" style="${colAlignStyle(al[2])}">${tot.rDa}</td><td class="num-nw" style="${colAlignStyle(al[3])}">${tot.rHra}</td><td class="num-nw" style="${colAlignStyle(al[4])}">${tot.pBasic}</td><td class="num-nw" style="${colAlignStyle(al[5])}">${tot.pDa}</td><td class="num-nw" style="${colAlignStyle(al[6])}">${tot.pHra}</td><td class="num-nw" style="${colAlignStyle(al[7])}">${tot.dBasic}</td><td class="num-nw" style="${colAlignStyle(al[8])}">${tot.dDa}</td><td class="num-nw" style="${colAlignStyle(al[9])}">${tot.dHra}</td><td class="num-nw" style="${colAlignStyle(al[10])}">${tot.dBasic + tot.dDa + tot.dHra}</td></tr>` : ''}
            </tbody>
          </table>
          ${isLast ? `<div class="z-summary style-zone" data-zone="summary" onclick="selectStyleZone('summary', event)"><div style="display:flex; flex-wrap:wrap; align-items:baseline; column-gap:22px; row-gap:2px;"><span>कुल सकल अन्तर: ₹${tot.dBasic + tot.dDa + tot.dHra}${c.deductNps ? ` &nbsp;|&nbsp; NPS कटौती (-): ₹${tot.dNps}` : ''}</span>${pa.displayItems.length ? pa.displayItems.map(item => `<span>${esc(item.label)}${item.deduct ? ' (-)' : ' (सूचनार्थ)'}: ₹${item.net}</span>`).join('') : ''}</div><div><u>शुद्ध देय (Net Arrear): ₹${tot.netArrear}</u> &nbsp;(Rupees ${esc(numberToWords(tot.netArrear))})</div></div>${buildSignatureRowHtml(c, s)}` : `<div style="text-align:right; font-size:0.78rem; font-weight:700; margin-top:6px;">क्रमशः अगले पेज पर (Page ${pIdx + 2}) →</div>`}
        `, `पेज ${pIdx + 1}/${chunks.length} • ${c.orientation}`);
      }).join('');
    }

    if (fmtKey === 'full29') {
      /* V11 UPGRADE: Wide right summary (colspan 11 + 2 = 13 cols -> NO wrapping!) + Rupees in Words merged inside left empty space (colspan 16)! + DOJ EXCLUSIVE with 1.3cm spacing! */
      const sheetTitle = ctx.sheetTitle || 'YEARLY INCREMENT, DA & HRA ARREAR';
      const rpp = Number(c.rowsPerPage29) || 12;
      const chunks = [];
      if (rpp >= 999 || computed.length <= rpp) chunks.push(computed);
      else { for (let i = 0; i < computed.length; i += rpp) chunks.push(computed.slice(i, i + rpp)); }

      const rightSummaryLines = [
        { cls: 'sum29-row', label: 'Basic Arrear', val: tot.dBasic },
        { cls: 'sum29-row', label: 'DA Arrear', val: tot.dDa },
        { cls: 'sum29-row', label: 'HRA Arrear', val: tot.dHra }
      ];
      if (c.deductNps) rightSummaryLines.push({ cls: 'sum29-row', label: 'DEDUCTION (NPS) Arrear (-)', val: tot.dNps });
      pa.displayItems.forEach(item => {
        rightSummaryLines.push({ cls: 'sum29-row', label: `${item.label}${item.deduct ? ' (-)' : ' (Info)'}`, val: item.net });
      });
      rightSummaryLines.push({ cls: 'net29-row', label: 'Net Arrear (₹)', val: tot.netArrear });

      const isBpscTeacher = String(t.pdfTarget || '').toUpperCase() === 'BPSC';
      const dojSvcLabel = (isBpscTeacher && t.subType) ? `DOJ SERVICE (${esc(t.subType)})` : 'DOJ SERVICE';
      const dojParts = [
        c.showDojService ? `<span>${dojSvcLabel}: ${esc(t.dojService || '')}</span>` : '',
        (!isBpscTeacher && c.showDojExcl) ? `<span>DOJ EXCLUSIVE: ${esc(t.dojExclusive || '')}</span>` : '',
        c.showDojSchool ? `<span>DOJ SCHOOL: ${esc(t.dojCurrent || '')}</span>` : ''
      ].filter(Boolean);

      return chunks.map((chunk, pIdx) => {
        const isLast = pIdx === chunks.length - 1;
        const startSn = (rpp >= 999) ? 0 : pIdx * rpp;
        const wordsCellHtml = `<td colspan="16" rowspan="${rightSummaryLines.length}" class="style-zone" data-zone="summary" onclick="selectStyleZone('summary', event)" style="border:none; text-align:center; vertical-align:middle; white-space:normal; padding:6px 12px; font-size:calc(var(--pdf-sum-size) + 0.6pt); font-weight:var(--z-sum-w); text-decoration:underline; line-height:1.45;">Rupees ${esc(numberToWords(tot.netArrear))}</td>`;

        const summaryRows = isLast ? `
          <tr class="tot29-row">
            <td colspan="2">TOTAL</td>
            <td>${tot.pBasic}</td><td>${tot.pDa}</td><td>${tot.pHra}</td><td>${tot.pMed}</td><td>${tot.pGross}</td><td>${tot.pNps}</td><td>${tot.pGis}</td><td>${tot.pPtax}</td><td>${tot.pTotDed}</td><td>${tot.pNet}</td>
            <td>${tot.rBasic}</td><td>${tot.rDa}</td><td>${tot.rHra}</td><td>${tot.rMed}</td><td>${tot.rGross}</td><td>${tot.rNps}</td><td>${tot.rGis}</td><td>${tot.rPtax}</td><td>${tot.rTotDed}</td><td>${tot.rNet}</td>
            <td>${tot.dBasic}</td><td>${tot.dDa}</td><td>${tot.dHra}</td><td>${tot.dMed}</td><td>${tot.effNps}</td><td>${tot.dGis}</td><td>${tot.dNet}</td>
          </tr>
          ${rightSummaryLines.map((ln, lIdx) => `
            <tr class="${ln.cls}">
              ${lIdx === 0 ? wordsCellHtml : ''}
              <td colspan="11" style="text-align:right; padding-right:6px; white-space:normal;">${esc(ln.label)}</td>
              <td colspan="2" style="text-align:center;">${ln.val}</td>
            </tr>`).join('')}
        ` : '';

        const footerHtml = isLast
          ? buildSignatureRowHtml(c, s, 'Signature of Headmaster')
          : `<div style="text-align:right; font-size:0.78rem; font-weight:700; margin-top:6px;">क्रमशः अगले पेज पर (Continued on Page ${pIdx + 2}) →</div>`;

        return wrapSheet(`
          <table class="meta-29">
            <tr><td colspan="2" class="style-zone" data-zone="title" onclick="selectStyleZone('title', event)" style="text-align:center; font-size:calc(var(--pdf-header-size) - 1pt); font-weight:var(--z-title-w);">${esc(sheetTitle)}${chunks.length > 1 ? ` (Page ${pIdx + 1}/${chunks.length})` : ''}</td></tr>
            <tr class="style-zone" data-zone="meta" onclick="selectStyleZone('meta', event)"><td>NAME: ${esc(t.name || '')}</td><td>PRAN NO: ${esc(t.pran || '')}</td></tr>
            <tr class="style-zone" data-zone="meta" onclick="selectStyleZone('meta', event)">
              ${c.showFull29Esks
                ? `<td style="padding:0;"><div class="meta-29-split"><span>EMPLOYEE ID: ${esc(empId)}</span><span>ESKS ID: ${esc(t.teacherId || '')}</span></div></td>`
                : `<td>EMPLOYEE ID: ${esc(empId)}</td>`}
              <td>ACCOUNT NO: ${esc(t.bankAccount || '')}</td>
            </tr>
            <tr class="style-zone" data-zone="meta" onclick="selectStyleZone('meta', event)"><td>SCHOOL NAME: ${esc(s.schoolName || '')}</td><td>IFSC: ${esc(t.ifsc || '')}</td></tr>
            <tr class="style-zone" data-zone="meta" onclick="selectStyleZone('meta', event)">
              <td><div style="display:flex; flex-wrap:wrap; column-gap:1.3cm; row-gap:2px;">${dojParts.join('')}</div></td>
              <td>PAN NO: ${esc(t.pan || '')}</td>
            </tr>
          </table>
          <table class="full29-tbl">
            ${COLGROUP_29}
            <thead class="style-zone" data-zone="th" onclick="selectStyleZone('th', event)">
              <tr><th colspan="12">Amount Payable</th><th colspan="10">Received Amount</th><th colspan="7">Difference Amount</th></tr>
              <tr>
                <th>SN</th><th>Month</th><th>Basic</th><th>DA</th><th>HRA</th><th>Med</th><th>Gross</th><th>NPS</th><th>GIS</th><th>PTax</th><th>Tot<br>Ded</th><th>Net<br>Pay</th>
                <th>Basic</th><th>DA</th><th>HRA</th><th>Med</th><th>Gross</th><th>NPS</th><th>GIS</th><th>PTax</th><th>Tot<br>Ded</th><th>Net<br>Pay</th>
                <th>Basic</th><th>DA</th><th>HRA</th><th>Med</th><th>NPS</th><th>GIS</th><th>Net<br>Diff</th>
              </tr>
            </thead>
            <tbody class="style-zone" data-zone="td" onclick="selectStyleZone('td', event)">
              ${chunk.map((r, i) => `
                <tr>
                  <td>${startSn + i + 1}</td><td style="font-weight:700;">${esc(r.label)}</td>
                  <td>${r.pBasic}</td><td>${r.pDa}</td><td>${r.pHra}</td><td>${r.pMed}</td><td>${r.pGross}</td><td>${r.pNps}</td><td>${r.pGis}</td><td>${r.pPtax || ''}</td><td>${r.pTotDed}</td><td style="font-weight:700;">${r.pNet}</td>
                  <td>${r.rBasic}</td><td>${r.rDa}</td><td>${r.rHra}</td><td>${r.rMed}</td><td>${r.rGross}</td><td>${r.rNps}</td><td>${r.rGis}</td><td>${r.rPtax || ''}</td><td>${r.rTotDed}</td><td style="font-weight:700;">${r.rNet}</td>
                  <td>${r.dBasic}</td><td>${r.dDa}</td><td>${r.dHra}</td><td>${r.dMed}</td><td>${c.deductNps ? r.dNps : 0}</td><td>${r.dGis}</td><td style="font-weight:800;">${c.deductNps ? r.dNet : r.dNetNoNps}</td>
                </tr>`).join('')}
              ${summaryRows}
            </tbody>
          </table>
          ${footerHtml}
        `, `पेज ${pIdx + 1}/${chunks.length} • ${c.orientation}`);
      }).join('');
    }

    if (fmtKey === 'shapath') {
      const sh = ctx.shapath || {};
      const lang = sh.lang || 'hi';
      const father = sh.father || t.fatherName || '____________________';
      const addr = sh.address || t.address || '____________________________________________';
      const dojSchool = sh.dojCurrent || t.dojCurrent || t.dojService || '____________';
      const dFrom = sh.from || '____________';
      const dTo = sh.to || '____________';
      const idPrint = sh.idPrintOnly || '____________________';
      const desig = t.designation || `विद्यालय अध्यापक (${t.teacherClass || ''})`;
      const amtMode = sh.amtMode || 'net';
      let claimAmt = '';
      const effDaClaim = c.deductNps ? (tot.dDa - tot.dDaNps) : tot.dDa;
      const effDaHraClaim = c.deductNps ? (tot.dDa + tot.dHra - tot.dDaNps) : (tot.dDa + tot.dHra);
      if (amtMode === 'net' && tot.netArrear > 0) claimAmt = String(tot.netArrear);
      else if (amtMode === 'da' && effDaClaim > 0) claimAmt = String(effDaClaim);
      else if (amtMode === 'hra' && tot.dHra > 0) claimAmt = String(tot.dHra);
      else if (amtMode === 'da_hra' && effDaHraClaim > 0) claimAmt = String(effDaHraClaim);

      const bodyHtml = lang === 'hi' ? `
        <div class="affidavit-box style-zone" data-zone="td" onclick="selectStyleZone('td', event)">
          <div style="text-align:center; font-weight:700; line-height:1.5;">समक्ष<br />नोटरी पदाधिकारी, ${esc(dst)}</div>
          <h2 class="style-zone" data-zone="title" onclick="selectStyleZone('title', event)">शपथ पत्र</h2>
          <p>मैं <span class="aff-fill">${esc(t.name || '')}</span>, पिता/पति <span class="aff-fill">${esc(father)}</span>, स्थायी पता <span class="aff-fill">${esc(addr)}</span>, पहचान संख्या <span class="aff-fill">${esc(idPrint)}</span>, सत्यनिष्ठा पूर्वक यह शपथ लेता/लेती हूँ कि :-</p>
          <ol>
            <li>मैं उपरोक्त पते का स्थाई निवासी हूँ।</li>
            <li>मैं <span class="aff-fill">${esc(s.schoolName || '')}</span> में <span class="aff-fill">${esc(desig)}</span> के पद पर दिनांक <span class="aff-fill">${esc(dojSchool)}</span> से कार्यरत हूँ।</li>
            <li>मेरा अवधि दिनांक <span class="aff-fill">${esc(dFrom)}</span> से दिनांक <span class="aff-fill">${esc(dTo)}</span> तक का बकाया अंतर वेतन (राशि ₹ <span class="aff-fill">${claimAmt || '________'}</span>) का भुगतान विभाग द्वारा किया जाना है।</li>
            <li>इस दावे की राशि का भुगतान पूर्व में कभी नहीं किया गया है।</li>
            <li>मेरे द्वारा इस संबंध में कोई भी गलत जानकारी देने पर विभाग मेरे ऊपर कार्रवाई के लिए स्वतंत्र है।</li>
          </ol>
          <p>उपरोक्त सभी तथ्य मेरी जानकारी में पूर्णतः सत्य एवं सही हैं। ऊपर वर्णित सभी तथ्यों को पढ़कर एवं समझकर मैंने अपना हस्ताक्षर बना दिया।</p>
          <div class="style-zone" data-zone="sig" onclick="selectStyleZone('sig', event)" style="margin-top:var(--pdf-sig-gap); display:flex; justify-content:space-between; align-items:flex-end;">
            <div style="font-size:0.85em; line-height:1.5;"><strong>Advocate</strong><br />I identify the deponent who has signed / LTI<br />in my presence.<br />दिनांक : ________________</div>
            <div style="text-align:center; font-weight:700;">__________________________<br />शपथकर्ता का हस्ताक्षर</div>
          </div>
        </div>` : `
        <div class="affidavit-box style-zone" data-zone="td" onclick="selectStyleZone('td', event)">
          <div style="text-align:center; font-weight:700; line-height:1.5;">BEFORE THE NOTARY PUBLIC, ${esc(dst.toUpperCase())}</div>
          <h2 class="style-zone" data-zone="title" onclick="selectStyleZone('title', event)">AFFIDAVIT</h2>
          <p>I, <span class="aff-fill">${esc(t.name || '')}</span>, S/o / W/o <span class="aff-fill">${esc(father)}</span>, permanent resident of <span class="aff-fill">${esc(addr)}</span>, ID No. <span class="aff-fill">${esc(idPrint)}</span>, do hereby solemnly affirm and declare as under:</p>
          <ol>
            <li>That I am a permanent resident of the above-mentioned address.</li>
            <li>That I am working as <span class="aff-fill">${esc(desig)}</span> at <span class="aff-fill">${esc(s.schoolName || '')}</span> since <span class="aff-fill">${esc(dojSchool)}</span>.</li>
            <li>That my arrear / difference salary claim for the period from <span class="aff-fill">${esc(dFrom)}</span> to <span class="aff-fill">${esc(dTo)}</span> amounting to ₹ <span class="aff-fill">${claimAmt || '________'}</span> is due to be paid by the Education Department.</li>
            <li>That the claimed arrear amount has never been drawn or paid to me earlier.</li>
            <li>That if any information furnished by me is found false or incorrect, the Department shall be free to take appropriate action against me.</li>
          </ol>
          <p>Verified that the contents of this affidavit are true and correct to the best of my knowledge and belief.</p>
          <div class="style-zone" data-zone="sig" onclick="selectStyleZone('sig', event)" style="margin-top:var(--pdf-sig-gap); display:flex; justify-content:space-between; align-items:flex-end;">
            <div style="font-size:0.85em; line-height:1.5;"><strong>Advocate</strong><br />I identify the deponent who has signed / LTI<br />in my presence.<br />Date: ________________</div>
            <div style="text-align:center; font-weight:700;">__________________________<br />Signature of Deponent</div>
          </div>
        </div>`;
      return wrapSheet(bodyHtml);
    }

    // Consolidated School Abstract
    const list = Object.values(ctx.allArrearsMap || {}).sort((a, b) => String(a.teacherName || '').localeCompare(String(b.teacherName || '')));
    const absBasis = c.prevArrearBasis || 'gross';
    const calcAbs = a => {
      const bA = Number(a.summary?.basicArrear) || 0, dA = Number(a.summary?.daArrear) || 0, hA = Number(a.summary?.hraArrear) || 0;
      const nA = c.deductNps ? (Number(a.summary?.npsArrear) || 0) : 0;
      const pRaw = absBasis === 'gross'
        ? (Number(a.summary?.prevArrearGross) || Number(a.summary?.prevDa) || 0)
        : (Number(a.summary?.prevArrearNet) || Number(a.summary?.prevDa) || 0);
      const pD = (c.prevArrearMode !== 'off') ? pRaw : 0;
      return { bA, dA, hA, nA, pD, net: bA + dA + hA - nA - pD };
    };
    const absRows = list.map(a => ({ a, v: calcAbs(a) }));
    const gTot = k => absRows.reduce((acc, x) => acc + x.v[k], 0);
    const colSpanEmpty = 9 + (c.deductNps ? 1 : 0) + (c.prevArrearMode !== 'off' ? 1 : 0);
    return wrapSheet(`
      <div class="z-title style-zone" data-zone="title" onclick="selectStyleZone('title', event)">${esc(s.schoolName || '')} — विद्यालय समेकित अंतर वेतन गोश्वारा (Consolidated Arrear Abstract)</div>
      <table class="arr-print-tbl">
        <thead class="style-zone" data-zone="th" onclick="selectStyleZone('th', event)">
          <tr>
            <th>SL</th><th>शिक्षक का नाम</th><th>श्रेणी</th><th>PRAN NO</th><th>अवधि</th>
            <th>Basic Arrear</th><th>DA Arrear</th><th>HRA Arrear</th>
            ${c.deductNps ? '<th>NPS (-)</th>' : ''}
            ${c.prevArrearMode !== 'off' ? `<th>पूर्व प्राप्त एरियर [${absBasis === 'gross' ? 'Gross' : 'Net'}] (-)</th>` : ''}
            <th>Net Arrear (₹)</th>
          </tr>
        </thead>
        <tbody class="style-zone" data-zone="td" onclick="selectStyleZone('td', event)">
          ${absRows.length ? absRows.map(({ a, v }, i) => `<tr><td>${i + 1}</td><td style="text-align:left; padding-left:5px; font-weight:600;">${esc(a.teacherName)}</td><td>${esc(a.pdfTarget)}</td><td class="num-nw">${esc(a.pran)}</td><td>${esc(a.period)}</td><td class="num-nw">${v.bA}</td><td class="num-nw">${v.dA}</td><td class="num-nw">${v.hA}</td>${c.deductNps ? `<td class="num-nw">${v.nA}</td>` : ''}${c.prevArrearMode !== 'off' ? `<td class="num-nw">${v.pD}</td>` : ''}<td class="num-nw" style="font-weight:800;">${v.net}</td></tr>`).join('') : `<tr><td colspan="${colSpanEmpty}" style="padding:16px;">अभी किसी शिक्षक का एरियर क्लाउड में सेव नहीं किया गया है।</td></tr>`}
          <tr class="tot-row"><td colspan="5">विद्यालय कुल योग (${list.length} शिक्षक)</td><td class="num-nw">${gTot('bA')}</td><td class="num-nw">${gTot('dA')}</td><td class="num-nw">${gTot('hA')}</td>${c.deductNps ? `<td class="num-nw">${gTot('nA')}</td>` : ''}${c.prevArrearMode !== 'off' ? `<td class="num-nw">${gTot('pD')}</td>` : ''}<td class="num-nw">${gTot('net')}</td></tr>
        </tbody>
      </table>
      <div class="words-line style-zone" data-zone="summary" onclick="selectStyleZone('summary', event)">Total Net Arrear: Rupees ${esc(numberToWords(gTot('net')))}</div>
      ${buildSignatureRowHtml(c, s)}
    `);
  }

  /* ===== MOBILE-FIXED PDF.JS IN-APP VIEWER RENDERER (ZERO VERTICAL COMPRESSION!) ===== */
  async function renderPdfCanvasPages(source, containerEl, countEl, zoom, tokenObj) {
    const token = ++tokenObj.renderToken;
    if (countEl) countEl.textContent = 'लोड हो रहा...';
    containerEl.innerHTML = `<div style="color:#e2e8f0; padding:32px; font-weight:600;">⏳ PDF पेज तैयार हो रहे हैं...</div>`;
    try {
      if (source.type === 'url' && /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(source.url)) {
        if (countEl) countEl.textContent = 'इमेज';
        containerEl.innerHTML = `<img src="${esc(source.url)}" style="max-width:100%; border-radius:6px; box-shadow:0 4px 16px rgba(0,0,0,0.4);" />`;
        return;
      }
      let loadArg;
      if (source.type === 'file') {
        loadArg = { data: await source.file.arrayBuffer() };
      } else {
        const resp = await fetch(source.url);
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        loadArg = { data: await resp.arrayBuffer() };
      }
      if (token !== tokenObj.renderToken) return;
      const pdf = await pdfjsLib.getDocument(loadArg).promise;
      if (token !== tokenObj.renderToken) return;

      if (countEl) countEl.textContent = `${pdf.numPages} पेज`;
      containerEl.innerHTML = '';
      const availW = Math.max(280, containerEl.clientWidth - 24);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      for (let p = 1; p <= pdf.numPages; p++) {
        if (token !== tokenObj.renderToken) return;
        const page = await pdf.getPage(p);
        const baseVp = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: (availW / baseVp.width) * (zoom || 1) });
        const dispW = Math.round(vp.width);
        const dispH = Math.round(vp.height);

        const card = document.createElement('div');
        card.className = 'pdf-canvas-card';
        card.style.width = dispW + 'px';
        card.style.height = dispH + 'px';
        card.style.flexShrink = '0';

        const badge = document.createElement('div');
        badge.className = 'pdf-page-badge';
        badge.textContent = `पेज ${p} / ${pdf.numPages}`;
        card.appendChild(badge);

        const canvas = document.createElement('canvas');
        canvas.width = Math.round(dispW * dpr);
        canvas.height = Math.round(dispH * dpr);
        canvas.style.width = dispW + 'px';
        canvas.style.height = dispH + 'px';
        card.appendChild(canvas);
        containerEl.appendChild(card);

        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
      }
    } catch (err) {
      if (token !== tokenObj.renderToken) return;
      if (countEl) countEl.textContent = 'प्रीव्यू त्रुटि';
      containerEl.innerHTML = `
        <div style="background:#fff; color:#0f172a; padding:22px; border-radius:12px; max-width:420px; text-align:center; margin-top:24px;">
          <div style="font-size:1.8rem; margin-bottom:6px;">📄</div>
          <strong>इन-ऐप PDF प्रीव्यू लोड नहीं हो सका</strong>
          <p style="font-size:0.8rem; color:#475569; margin:8px 0 14px;">कृपया ऊपर <strong>↗️ नया टैब</strong> बटन से PDF खोलें।</p>
        </div>`;
    }
  }


  /* ===== V11.3: TRUE WYSIWYG A4 VERTICAL AUTO-FIT ENGINE (100% FULL WIDTH + ZERO 2-PAGE SPLIT!) ===== */
  function getExactPagePx(node, c) {
    const isPort = node.classList.contains('portrait') || (c && c.orientation === 'portrait');
    const isLetter = node.classList.contains('paper-letter') || (c && c.paper === 'Letter');
    const wMm = isLetter ? (isPort ? 215.9 : 279.4) : (isPort ? 210 : 297);
    const hMm = isLetter ? (isPort ? 279.4 : 215.9) : (isPort ? 297 : 210);
    const pxPerMm = 96 / 25.4;
    return { wMm, hMm, wPx: wMm * pxPerMm, hPx: hMm * pxPerMm };
  }

  function autoFitSingleSheet(node, cfg) {
    if (!node) return { fits: true, pagesEst: 1 };
    const c = cfg || BASE_FMT_DEFAULTS;
    const autoOn = c.autoFitOnePage !== false;
    const { hMm, hPx } = getExactPagePx(node, c);
    const targetH = hPx - 14;

    node.classList.remove('sheet-autofit-tight');
    node.style.removeProperty('--pdf-row-height');
    node.style.removeProperty('--pdf-sig-gap');
    node.style.removeProperty('--pdf-font-size');
    node.style.removeProperty('--pdf-th-size');
    node.style.removeProperty('--pdf-meta-size');
    node.style.removeProperty('--pdf-header-size');
    node.style.removeProperty('--pdf-sum-size');
    node.style.removeProperty('--pdf-sig-size');
    node.style.zoom = '';
    delete node.dataset.printZoom;
    node.querySelectorAll('.a4-cut-line').forEach(el => el.remove());

    const prevMinH = node.style.minHeight;
    node.style.minHeight = '0';
    let curH = node.scrollHeight;

    if (autoOn && curH > targetH) {
      node.classList.add('sheet-autofit-tight');
      curH = node.scrollHeight;

      const rowHBase = Number(c.rowHeight ?? 22);
      const sigGBase = Number(c.sigGapPx ?? 30);
      const minRowH = (node.dataset.fmt === 'full29') ? 10 : 12;
      if (curH > targetH) {
        const ratio = targetH / curH;
        const estRowH = Math.max(minRowH, Math.floor(rowHBase * ratio * 0.92));
        const estSigG = Math.max(8, Math.floor(sigGBase * ratio * 0.8));
        node.style.setProperty('--pdf-row-height', estRowH + 'px');
        node.style.setProperty('--pdf-sig-gap', estSigG + 'px');
        curH = node.scrollHeight;
      }

      let rH = parseFloat(node.style.getPropertyValue('--pdf-row-height')) || rowHBase;
      let fS = Number(c.fontSize ?? 8.5);
      let thS = Number(c.thSize ?? 8.5);
      let mS = Number(c.metaSize ?? 9.2);
      let hS = Number(c.headerSize ?? 12.0);
      let sumS = Number(c.sumSize ?? 8.8);
      let sigS = Number(c.sigSize ?? 8.8);
      const minFont = (node.dataset.fmt === 'full29') ? 6.8 : 6.0;

      for (let step = 0; step < 12 && curH > targetH; step++) {
        if (rH > minRowH) {
          rH = Math.max(minRowH, rH - 2);
          node.style.setProperty('--pdf-row-height', rH + 'px');
        }
        if (fS > minFont) {
          fS = Math.max(minFont, +(fS - 0.35).toFixed(2));
          thS = Math.max(minFont, +(thS - 0.3).toFixed(2));
          mS = Math.max(minFont + 0.4, +(mS - 0.35).toFixed(2));
          hS = Math.max(8.5, +(hS - 0.4).toFixed(2));
          sumS = Math.max(minFont + 0.2, +(sumS - 0.3).toFixed(2));
          sigS = Math.max(minFont + 0.2, +(sigS - 0.3).toFixed(2));
          node.style.setProperty('--pdf-font-size', fS + 'pt');
          node.style.setProperty('--pdf-th-size', thS + 'pt');
          node.style.setProperty('--pdf-meta-size', mS + 'pt');
          node.style.setProperty('--pdf-header-size', hS + 'pt');
          node.style.setProperty('--pdf-sum-size', sumS + 'pt');
          node.style.setProperty('--pdf-sig-size', sigS + 'pt');
        }
        curH = node.scrollHeight;
        if (rH <= minRowH && fS <= minFont) break;
      }

      if (curH > targetH) {
        const z = Math.max(0.62, Math.min(0.99, (targetH / curH) * 0.985));
        node.dataset.printZoom = z.toFixed(4);
      }
    }

    node.style.minHeight = prevMinH;

    const tag = node.querySelector('.page-tag');
    if (curH > hPx + 2 && !node.dataset.printZoom) {
      const cut = document.createElement('div');
      cut.className = 'a4-cut-line no-print';
      cut.style.top = Math.round(hPx) + 'px';
      cut.innerHTML = `<span>✂️ A4 पेज सीमा (${Math.round(hMm)}mm) — इसके नीचे प्रिंट में पेज 2 पर जाएगा</span>`;
      node.appendChild(cut);
      if (tag && !tag.textContent.includes('पेज 2')) {
        tag.style.background = '#b91c1c';
        tag.textContent = `⚠️ ${Math.ceil(curH / hPx)} पेज में कटेगा • ${tag.textContent}`;
      }
      return { fits: false, pagesEst: Math.ceil(curH / hPx) };
    } else if (tag) {
      tag.style.background = '#065f46';
      if (!tag.textContent.includes('A4 फ़िट')) tag.textContent += ' • ✅ A4 फ़िट';
    }
    return { fits: true, pagesEst: 1 };
  }

  function applyExactA4AutoFit(viewportOrSel, cfg) {
    const vp = typeof viewportOrSel === 'string' ? document.querySelector(viewportOrSel) : viewportOrSel;
    if (!vp) return;
    Array.from(vp.querySelectorAll('.pdf-sheet')).forEach(sh => autoFitSingleSheet(sh, cfg));
  }

  function prepareForNativePrint(viewportOrSel, cfg) {
    const vp = typeof viewportOrSel === 'string' ? document.querySelector(viewportOrSel) : viewportOrSel;
    if (!vp) return;
    fitViewport(vp, true);
    Array.from(vp.querySelectorAll('.pdf-sheet')).forEach(sh => {
      autoFitSingleSheet(sh, cfg);
      if (sh.dataset.printZoom) sh.style.zoom = sh.dataset.printZoom;
    });
  }

  function restoreAfterNativePrint(viewportOrSel) {
    const vp = typeof viewportOrSel === 'string' ? document.querySelector(viewportOrSel) : viewportOrSel;
    if (!vp) return;
    Array.from(vp.querySelectorAll('.pdf-sheet')).forEach(sh => { sh.style.zoom = ''; });
    fitViewport(vp);
  }

  /* ===== PDF CAPTURE + DOWNLOAD + WHATSAPP WEB SHARE ===== */
  async function appendDomSheetsToPdfDoc(pdfDoc, sheetNodes, cfgProvider) {
    for (const node of sheetNodes) {
      const isPortrait = node.classList.contains('portrait');
      const pageW = isPortrait ? 595.28 : 841.89;
      const pageH = isPortrait ? 841.89 : 595.28;
      const prevBorder = node.style.border, prevShadow = node.style.boxShadow, prevMinH = node.style.minHeight, prevZoom = node.style.zoom;
      if (typeof cfgProvider === 'function') {
        autoFitSingleSheet(node, cfgProvider(node.dataset.fmt));
      }
      node.style.zoom = '';
      node.style.border = 'none';
      node.style.boxShadow = 'none';
      node.style.minHeight = '0';
      try {
        const capW = Math.max(node.offsetWidth, node.scrollWidth);
        const capH = node.scrollHeight;
        const canvas = await html2canvas(node, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
          logging: false,
          width: capW,
          height: capH,
          windowWidth: capW,
          windowHeight: capH
        });
        const pngImg = await pdfDoc.embedPng(canvas.toDataURL('image/png'));
        const page = pdfDoc.addPage([pageW, pageH]);
        const scale = Math.min(pageW / pngImg.width, pageH / pngImg.height);
        const drawW = pngImg.width * scale;
        const drawH = pngImg.height * scale;
        page.drawImage(pngImg, { x: (pageW - drawW) / 2, y: pageH - drawH, width: drawW, height: drawH });
      } finally {
        node.style.border = prevBorder;
        node.style.boxShadow = prevShadow;
        node.style.minHeight = prevMinH;
        node.style.zoom = prevZoom;
      }
    }
  }

  function downloadBlob(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }

  async function deliverPdfBytes(bytes, filename, action, teacherName, toastFn) {
    const notify = toastFn || (msg => (global.MBHS && global.MBHS.showToast ? global.MBHS.showToast(msg) : alert(msg)));
    const blob = new Blob([bytes], { type: 'application/pdf' });
    if (action === 'share') {
      const file = new File([blob], filename, { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: filename.replace(/\.pdf$/i, ''), text: `${teacherName || ''} — ${filename}` });
          notify('📤 PDF शेयर शीट खुल गई!');
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      downloadBlob(blob, filename);
      notify('📥 PDF डाउनलोड हो गई — अब इसे WhatsApp पर अटैच करें');
    } else {
      downloadBlob(blob, filename);
      notify(`📥 "${filename}" डाउनलोड हो गई!`);
    }
  }

  /* ===== STANDALONE MOBILE AUTO-FIT SCALER (WORKS ON BOTH SCHOOL & PUBLIC PORTALS) ===== */
  function fitViewport(vp, force100) {
    if (global.MBHS && typeof global.MBHS.fitSheetsToViewport === 'function') {
      global.MBHS.fitSheetsToViewport(vp, force100);
      return;
    }
    const el = typeof vp === 'string' ? document.querySelector(vp) : vp;
    if (!el) return;
    const directSheets = Array.from(el.children).filter(x => x.classList && x.classList.contains('pdf-sheet'));
    directSheets.forEach(sh => {
      const wrap = document.createElement('div');
      wrap.className = 'sheet-scale-wrap';
      sh.parentNode.insertBefore(wrap, sh);
      wrap.appendChild(sh);
    });
    const wraps = Array.from(el.querySelectorAll(':scope > .sheet-scale-wrap'));
    const availW = Math.max(260, (el.clientWidth || window.innerWidth) - 10);
    let anyScaled = false;
    wraps.forEach(wrap => {
      const sh = wrap.querySelector('.pdf-sheet');
      if (!sh) return;
      sh.style.transform = 'none';
      wrap.style.height = 'auto';
      if (force100 || document.body.classList.contains('pdf-capturing')) return;
      const w = sh.offsetWidth, h = sh.offsetHeight;
      if (w > availW + 4) {
        const sc = Math.max(0.24, Math.min(1, availW / w));
        sh.style.transform = `scale(${sc.toFixed(4)})`;
        wrap.style.height = Math.ceil(h * sc) + 'px';
        anyScaled = true;
      }
    });
    el.classList.toggle('fit-mobile-active', anyScaled);
  }

  global.ArrearEngine = {
    MONTHS_EN,
    MONTHS_HI,
    COLGROUP_29,
    FORMAT_META,
    FORMAT_COL_DEFS,
    getFormatColDefs,
    getResolvedCols,
    BASE_FMT_DEFAULTS,
    PER_FORMAT_OVERRIDES,
    DEFAULT_HRA_ORDER_PRESETS,
    esc,
    sanitizeFilename,
    numberToWords,
    normMonthKey,
    hindiMonthLabel,
    biharDefaultDAPct,
    buildFormatStore,
    extractPdfPageItems,
    parseHrmsPdfFiles,
    mergePriorArrears,
    getPriorArrearAmt,
    getPriorArrearDisplayLabel,
    getEffectivePriorArrears,
    computeRow,
    computeTotals,
    getMissingPrintFields,
    renderAmtPct,
    buildSignatureRowHtml,
    applyCssVarsForConfig,
    buildFormatSheetsHtml,
    renderPdfCanvasPages,
    autoFitSingleSheet,
    applyExactA4AutoFit,
    prepareForNativePrint,
    restoreAfterNativePrint,
    appendDomSheetsToPdfDoc,
    downloadBlob,
    deliverPdfBytes,
    fitViewport
  };
})(window);
