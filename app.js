(function () {
  "use strict";

  const STORAGE_KEY = "school_radio_schedule_v2";
  const LEGACY_STORAGE_KEY = "school_radio_schedule_v1";
  const ARABIC_DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const MONTH_NAMES = [
    "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
    "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
  ];

  const DEFAULT_DEPARTMENTS = [
    "لغة عربية",
    "English",
    "Tokatsu",
    "Science",
    "Ict",
    "رياضيات",
    "Economy",
    "P.E",
    "Social Studies",
    "French",
    "Art",
    "إجازة"
  ];

  /**
   * Draws curved text along a circular arc on Canvas.
   */
  function drawArcText(ctx, text, cx, cy, radius, startAngle, endAngle, isBottom) {
    const chars = Array.from(text);
    if (chars.length === 0) return;
    const totalAngle = endAngle - startAngle;
    const step = chars.length > 1 ? totalAngle / (chars.length - 1) : 0;

    ctx.save();
    for (let i = 0; i < chars.length; i++) {
      const angle = startAngle + step * i;
      ctx.save();
      ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
      ctx.rotate(angle + (isBottom ? -Math.PI / 2 : Math.PI / 2));
      ctx.fillText(chars[i], 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  /**
   * Generates a crisp high-resolution recreation of the Sallam Private School crest
   * as a PNG Data URL (zero-CORS so Word & PDF export always work offline on file://).
   * Uploading the original PNG image replaces this permanently in localStorage.
   */
  function createDefaultLogoPng() {
    const size = 320;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;

    // Outer double gold rings
    ctx.beginPath();
    ctx.arc(cx, cy, 148, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#e0a928";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 141, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#e0a928";
    ctx.stroke();

    // Inner gold ring
    ctx.beginPath();
    ctx.arc(cx, cy, 102, 0, Math.PI * 2);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#e0a928";
    ctx.stroke();

    // Side gold dots at 9 and 3 o'clock
    ctx.fillStyle = "#eab308";
    ctx.beginPath();
    ctx.arc(cx - 122, cy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 122, cy, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Top curved English school name
    ctx.fillStyle = "#1e2952";
    ctx.font = "900 19px 'Arial Black', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    drawArcText(ctx, "SALLAM PRIVATE SCHOOL", cx, cy, 122, -Math.PI * 0.86, -Math.PI * 0.14, false);

    // Bottom curved Arabic motto
    ctx.fillStyle = "#1e2952";
    ctx.font = "800 17px 'Cairo', Tahoma, Arial, sans-serif";
    // Render as solid centered arc-aligned Arabic phrase for clean ligature connection
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 122, Math.PI * 0.15, Math.PI * 0.85);
    ctx.restore();
    // Draw bottom text in 3 cleanly connected segments along the lower arc
    const bottomSegments = [
      { txt: "لغات", angle: Math.PI * 0.78 },
      { txt: "-", angle: Math.PI * 0.67 },
      { txt: "متميز", angle: Math.PI * 0.57 },
      { txt: "عربي", angle: Math.PI * 0.45 },
      { txt: "-", angle: Math.PI * 0.36 },
      { txt: "مدارس سلام", angle: Math.PI * 0.24 }
    ];
    ctx.save();
    if ("direction" in ctx) ctx.direction = "rtl";
    bottomSegments.forEach((seg) => {
      ctx.save();
      ctx.translate(cx + Math.cos(seg.angle) * 121, cy + Math.sin(seg.angle) * 121);
      ctx.rotate(seg.angle - Math.PI / 2);
      ctx.fillText(seg.txt, 0, 0);
      ctx.restore();
    });
    ctx.restore();

    // Inner circle sunburst rays
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 100, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - 105, cy - 105, 210, 210);

    ctx.fillStyle = "#f5bd38";
    for (let i = 0; i < 11; i++) {
      const a = -Math.PI * 0.94 + (i * Math.PI * 0.88) / 10;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 8);
      ctx.lineTo(cx + Math.cos(a - 0.055) * 115, cy + 8 + Math.sin(a - 0.055) * 115);
      ctx.lineTo(cx + Math.cos(a + 0.055) * 115, cy + 8 + Math.sin(a + 0.055) * 115);
      ctx.closePath();
      ctx.fill();
    }

    // Torch bowl & flame
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy - 46);
    ctx.lineTo(cx + 16, cy - 46);
    ctx.lineTo(cx + 10, cy - 30);
    ctx.lineTo(cx - 10, cy - 30);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Flame
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 78);
    ctx.quadraticCurveTo(cx + 16, cy - 62, cx + 8, cy - 47);
    ctx.lineTo(cx - 8, cy - 47);
    ctx.quadraticCurveTo(cx - 16, cy - 62, cx, cy - 78);
    ctx.fill();

    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 68);
    ctx.quadraticCurveTo(cx + 7, cy - 58, cx + 4, cy - 48);
    ctx.lineTo(cx - 4, cy - 48);
    ctx.quadraticCurveTo(cx - 7, cy - 58, cx, cy - 68);
    ctx.fill();

    // Open book
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(cx - 56, cy - 28, 112, 62);
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 56, cy - 28, 112, 62);

    // Left & right white pages
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - 51, cy - 24, 49, 53);
    ctx.fillRect(cx + 2, cy - 24, 49, 53);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 51, cy - 24, 49, 53);
    ctx.strokeRect(cx + 2, cy - 24, 49, 53);

    // Center spine
    ctx.beginPath();
    ctx.moveTo(cx, cy - 26);
    ctx.lineTo(cx, cy + 32);
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Book left text
    ctx.fillStyle = "#1e2952";
    ctx.font = "800 8.5px Arial, sans-serif";
    ctx.fillText("EDUCATION", cx - 26, cy - 9);
    ctx.fillText("IS", cx - 26, cy + 3);
    ctx.fillText("LIFE", cx - 26, cy + 15);

    // Book right text
    ctx.font = "800 11px 'Cairo', Tahoma, Arial, sans-serif";
    ctx.fillText("التعليم", cx + 26, cy - 10);
    ctx.fillText("منهج", cx + 26, cy + 3);
    ctx.fillText("حياة", cx + 26, cy + 16);

    // Handshake emblem below book
    ctx.fillStyle = "#eab308";
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 1.6;
    const hx = cx - 32;
    const hy = cy + 44;
    const hw = 64;
    const hh = 18;
    const hr = 8;
    ctx.beginPath();
    ctx.moveTo(hx + hr, hy);
    ctx.lineTo(hx + hw - hr, hy);
    ctx.quadraticCurveTo(hx + hw, hy, hx + hw, hy + hr);
    ctx.lineTo(hx + hw, hy + hh - hr);
    ctx.quadraticCurveTo(hx + hw, hy + hh, hx + hw - hr, hy + hh);
    ctx.lineTo(hx + hr, hy + hh);
    ctx.quadraticCurveTo(hx, hy + hh, hx, hy + hh - hr);
    ctx.lineTo(hx, hy + hr);
    ctx.quadraticCurveTo(hx, hy, hx + hr, hy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 46);
    ctx.lineTo(cx + 4, cy + 60);
    ctx.moveTo(cx, cy + 45);
    ctx.lineTo(cx + 12, cy + 59);
    ctx.stroke();

    ctx.restore();

    return canvas.toDataURL("image/png");
  }

  function buildInitialDec2026Rows() {
    const presetDepts = [
      "لغة عربية", "English", "Tokatsu", "Science", "Ict",
      "لغة عربية", "English", "رياضيات", "Economy", "P.E",
      "لغة عربية", "English", "Social Studies", "French", "Art",
      "لغة عربية", "English", "Science", "Ict", "رياضيات",
      "لغة عربية", "English", "Social Studies", "Art"
    ];
    const generated = generateMonthRows(2026, 12, {
      includePrevWeek: true,
      includeNextWeek: false,
      padDates: false
    });
    return generated.map((row, idx) => ({
      ...row,
      department: presetDepts[idx] || ""
    }));
  }

  function generateMonthRows(year, month, opts) {
    const { includePrevWeek = true, includeNextWeek = false, padDates = false } = opts || {};
    const firstOfMonth = new Date(year, month - 1, 1);
    const lastOfMonth = new Date(year, month, 0);

    const startDate = new Date(firstOfMonth);
    const firstDow = firstOfMonth.getDay();

    if (includePrevWeek && firstDow >= 1 && firstDow <= 4) {
      startDate.setDate(startDate.getDate() - firstDow);
    } else if (firstDow === 5) {
      startDate.setDate(startDate.getDate() + 2);
    } else if (firstDow === 6) {
      startDate.setDate(startDate.getDate() + 1);
    }

    const endDate = new Date(lastOfMonth);
    const lastDow = lastOfMonth.getDay();
    if (includeNextWeek && lastDow >= 0 && lastDow <= 3) {
      endDate.setDate(endDate.getDate() + (4 - lastDow));
    }

    const rows = [];
    const cursor = new Date(startDate);
    while (cursor <= endDate) {
      const dow = cursor.getDay();
      if (dow >= 0 && dow <= 4) {
        const d = cursor.getDate();
        const m = cursor.getMonth() + 1;
        const dateStr = padDates
          ? `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`
          : `${d}/${m}`;

        rows.push({
          id: `r_${cursor.getFullYear()}_${m}_${d}_${Math.random().toString(36).slice(2, 6)}`,
          day: ARABIC_DAYS[dow],
          date: dateStr,
          department: "",
          dayOfWeek: dow,
          isWeekEnd: dow === 4
        });
      }
      cursor.setDate(cursor.getDate() + 1);
    }

    for (let i = 0; i < rows.length - 1; i++) {
      if (rows[i + 1].day === "الأحد") {
        rows[i].isWeekEnd = true;
      }
    }
    return rows;
  }

  const defaultState = {
    month: 12,
    year: 2026,
    includePrevWeek: true,
    includeNextWeek: false,
    padDates: false,
    fixSunMon: true,
    schoolName: "Sallam Private School",
    docTitle: "جدول الإذاعة المدرسية شهر 12",
    previewTheme: "light",
    exportDarkWord: false,
    headerColor: "#595959",
    fontSize: 12,
    tableWidth: 78,
    rowDensity: "normal",
    doubleWeekBorders: true,
    departments: [...DEFAULT_DEPARTMENTS],
    logoDataUrl: null,
    customLogoUploaded: false,
    rows: [],
    archive: {}
  };

  let state = loadState();
  let selectedRowIndex = 0;
  let zoomMode = "fit"; // "fit" or numeric scale (0.45 .. 1.25)

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const merged = { ...defaultState, ...parsed };
        if (!Array.isArray(merged.departments) || merged.departments.length === 0) {
          merged.departments = [...DEFAULT_DEPARTMENTS];
        }
        if (!Array.isArray(merged.rows) || merged.rows.length === 0) {
          merged.rows = buildInitialDec2026Rows();
        }
        // Upgrade built-in logo if user hasn't uploaded a custom photo yet
        if (!merged.logoDataUrl || !merged.customLogoUploaded) {
          merged.logoDataUrl = createDefaultLogoPng();
        }
        if (!merged.archive || typeof merged.archive !== "object") {
          merged.archive = {};
        }
        return merged;
      }
    } catch (err) {
      console.warn("Failed to load saved state:", err);
    }

    const fresh = { ...defaultState };
    fresh.logoDataUrl = createDefaultLogoPng();
    fresh.rows = buildInitialDec2026Rows();
    return fresh;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn("Failed to persist state:", err);
    }
  }

  const els = {
    workspace: document.querySelector(".workspace"),
    mobileTabBtns: document.querySelectorAll(".mobile-tab-btn"),
    headerMonthPill: document.getElementById("headerMonthPill"),
    topbarLogoImg: document.getElementById("topbarLogoImg"),

    selectMonth: document.getElementById("selectMonth"),
    inputYear: document.getElementById("inputYear"),
    chkIncludePrevWeek: document.getElementById("chkIncludePrevWeek"),
    chkIncludeNextWeek: document.getElementById("chkIncludeNextWeek"),
    chkPadDates: document.getElementById("chkPadDates"),
    btnGenerateDates: document.getElementById("btnGenerateDates"),

    chkFixSunMon: document.getElementById("chkFixSunMon"),
    btnAutoFillDepts: document.getElementById("btnAutoFillDepts"),
    btnClearDepts: document.getElementById("btnClearDepts"),
    deptBankChips: document.getElementById("deptBankChips"),
    quickRibbonChips: document.getElementById("quickRibbonChips"),
    inputNewDept: document.getElementById("inputNewDept"),
    btnAddDept: document.getElementById("btnAddDept"),
    deptDatalist: document.getElementById("deptDatalist"),

    inputSchoolName: document.getElementById("inputSchoolName"),
    inputDocTitle: document.getElementById("inputDocTitle"),
    btnSyncTitle: document.getElementById("btnSyncTitle"),
    inputLogoFile: document.getElementById("inputLogoFile"),
    btnResetLogo: document.getElementById("btnResetLogo"),
    sidebarLogoPreview: document.getElementById("sidebarLogoPreview"),

    inputHeaderColor: document.getElementById("inputHeaderColor"),
    selectFontSize: document.getElementById("selectFontSize"),
    selectTableWidth: document.getElementById("selectTableWidth"),
    selectRowDensity: document.getElementById("selectRowDensity"),
    chkDoubleWeekBorder: document.getElementById("chkDoubleWeekBorder"),
    chkExportDarkWord: document.getElementById("chkExportDarkWord"),

    btnSaveArchive: document.getElementById("btnSaveArchive"),
    selectArchiveMonth: document.getElementById("selectArchiveMonth"),
    btnDeleteArchive: document.getElementById("btnDeleteArchive"),

    btnTogglePreviewTheme: document.getElementById("btnTogglePreviewTheme"),
    themeToggleIcon: document.getElementById("themeToggleIcon"),
    themeToggleText: document.getElementById("themeToggleText"),
    btnExportWord: document.getElementById("btnExportWord"),
    btnExportPdf: document.getElementById("btnExportPdf"),
    btnPrintPdf: document.getElementById("btnPrintPdf"),

    btnZoomOut: document.getElementById("btnZoomOut"),
    btnZoomFit: document.getElementById("btnZoomFit"),
    btnZoomIn: document.getElementById("btnZoomIn"),
    btnAddRow: document.getElementById("btnAddRow"),
    rowCountBadge: document.getElementById("rowCountBadge"),
    paperScroller: document.getElementById("paperScroller"),
    paperScaleBox: document.getElementById("paperScaleBox"),
    printSheet: document.getElementById("printSheet"),
    previewSchoolName: document.getElementById("previewSchoolName"),
    previewLogo: document.getElementById("previewLogo"),
    previewDocTitle: document.getElementById("previewDocTitle"),
    scheduleTable: document.getElementById("scheduleTable"),
    scheduleTableBody: document.getElementById("scheduleTableBody"),
    toast: document.getElementById("toast")
  };

  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove("show");
    }, 2600);
  }

  function updateLogoImages() {
    els.sidebarLogoPreview.src = state.logoDataUrl;
    els.previewLogo.src = state.logoDataUrl;
    if (els.topbarLogoImg) {
      els.topbarLogoImg.src = state.logoDataUrl;
    }
  }

  function updatePaperScale() {
    if (!els.paperScroller || !els.printSheet || !els.paperScaleBox) return;
    const scrollerWidth = els.paperScroller.clientWidth;
    if (scrollerWidth <= 0) return;

    const sheetW = els.printSheet.offsetWidth || 794;
    const sheetH = els.printSheet.offsetHeight || 1123;
    const availableW = Math.max(240, scrollerWidth - 28);

    let scale = 1;
    if (zoomMode === "fit") {
      scale = Math.min(1, availableW / sheetW);
      els.btnZoomFit.textContent = scale < 0.99 ? `${Math.round(scale * 100)}%` : "تلقائي";
    } else {
      scale = Number(zoomMode) || 1;
      els.btnZoomFit.textContent = `${Math.round(scale * 100)}%`;
    }

    document.documentElement.style.setProperty("--paper-scale", scale.toFixed(3));
    // Match outer box height to scaled paper height so mobile doesn't leave empty whitespace
    els.paperScaleBox.style.height = `${Math.ceil(sheetH * scale)}px`;
  }

  function syncControlsFromState() {
    els.selectMonth.value = String(state.month);
    els.inputYear.value = String(state.year);
    els.headerMonthPill.textContent = `شهر ${state.month} • ${state.year}`;
    els.chkIncludePrevWeek.checked = state.includePrevWeek;
    els.chkIncludeNextWeek.checked = state.includeNextWeek;
    els.chkPadDates.checked = state.padDates;
    els.chkFixSunMon.checked = state.fixSunMon;

    els.inputSchoolName.value = state.schoolName;
    els.inputDocTitle.value = state.docTitle;
    els.previewSchoolName.textContent = state.schoolName;
    els.previewDocTitle.textContent = state.docTitle;

    updateLogoImages();

    els.inputHeaderColor.value = state.headerColor;
    els.selectFontSize.value = String(state.fontSize);
    els.selectTableWidth.value = String(state.tableWidth);
    els.selectRowDensity.value = state.rowDensity;
    els.chkDoubleWeekBorder.checked = state.doubleWeekBorders;
    els.chkExportDarkWord.checked = state.exportDarkWord;

    applySheetStyles();
    renderDepartmentBank();
    renderArchiveSelect();
    renderTable();
  }

  function applySheetStyles() {
    const root = document.documentElement;
    root.style.setProperty("--doc-header-bg", state.headerColor);
    root.style.setProperty("--doc-font-size", `${state.fontSize}pt`);
    root.style.setProperty("--doc-table-width", `${state.tableWidth}%`);

    els.printSheet.setAttribute("data-density", state.rowDensity);

    if (state.previewTheme === "dark") {
      els.printSheet.classList.remove("theme-light");
      els.printSheet.classList.add("theme-dark");
      els.themeToggleIcon.textContent = "☀️";
      els.themeToggleText.textContent = "وضع الطباعة الأبيض";
    } else {
      els.printSheet.classList.remove("theme-dark");
      els.printSheet.classList.add("theme-light");
      els.themeToggleIcon.textContent = "🌙";
      els.themeToggleText.textContent = "وضع وورد الداكن";
    }

    els.scheduleTable.classList.toggle("double-week-borders", state.doubleWeekBorders);
    requestAnimationFrame(updatePaperScale);
  }

  function assignDeptToSelectedRow(dept) {
    if (state.rows.length === 0) return;
    const targetIdx = Math.min(Math.max(selectedRowIndex, 0), state.rows.length - 1);
    state.rows[targetIdx].department = dept;
    selectedRowIndex = Math.min(targetIdx + 1, state.rows.length - 1);
    saveState();
    renderTable();
    focusDepartmentInput(selectedRowIndex);
  }

  function renderDepartmentBank() {
    els.deptBankChips.innerHTML = "";
    els.quickRibbonChips.innerHTML = "";
    els.deptDatalist.innerHTML = "";

    state.departments.forEach((dept, idx) => {
      const opt = document.createElement("option");
      opt.value = dept;
      els.deptDatalist.appendChild(opt);

      // Sidebar chip (with delete button)
      const chip = document.createElement("div");
      chip.className = "dept-chip";
      chip.title = "اضغط لإدراج القسم في الصف المحدد والانتقال للصف التالي";

      const labelSpan = document.createElement("span");
      labelSpan.textContent = dept;
      chip.appendChild(labelSpan);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "chip-del";
      delBtn.textContent = "×";
      delBtn.title = "حذف من القائمة";
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        state.departments.splice(idx, 1);
        saveState();
        renderDepartmentBank();
      });
      chip.appendChild(delBtn);

      chip.addEventListener("click", () => assignDeptToSelectedRow(dept));
      els.deptBankChips.appendChild(chip);

      // Quick-insert ribbon chip above the preview
      const rChip = document.createElement("button");
      rChip.type = "button";
      rChip.className = "ribbon-chip";
      rChip.textContent = dept;
      rChip.addEventListener("click", () => assignDeptToSelectedRow(dept));
      els.quickRibbonChips.appendChild(rChip);
    });
  }

  function focusDepartmentInput(rowIndex) {
    const rowEl = els.scheduleTableBody.children[rowIndex];
    if (!rowEl) return;
    const deptInput = rowEl.querySelector("input.dept-input");
    if (deptInput) {
      deptInput.focus();
    }
  }

  function renderTable() {
    els.scheduleTableBody.innerHTML = "";
    els.rowCountBadge.textContent = `${state.rows.length} صف`;

    state.rows.forEach((row, idx) => {
      const tr = document.createElement("tr");
      if (idx === selectedRowIndex) tr.classList.add("is-selected");
      const isLast = idx === state.rows.length - 1;
      if (row.isWeekEnd && !isLast) tr.classList.add("week-end");

      // Day
      const tdDay = document.createElement("td");
      const dayInput = document.createElement("input");
      dayInput.type = "text";
      dayInput.className = "cell-input";
      dayInput.value = row.day;
      dayInput.setAttribute("aria-label", "اليوم");
      dayInput.addEventListener("focus", () => selectRow(idx));
      dayInput.addEventListener("input", () => {
        state.rows[idx].day = dayInput.value;
        saveState();
      });
      tdDay.appendChild(dayInput);

      // Date
      const tdDate = document.createElement("td");
      const dateInput = document.createElement("input");
      dateInput.type = "text";
      dateInput.dir = "ltr";
      dateInput.className = "cell-input";
      dateInput.value = row.date;
      dateInput.setAttribute("aria-label", "التاريخ");
      dateInput.addEventListener("focus", () => selectRow(idx));
      dateInput.addEventListener("input", () => {
        state.rows[idx].date = dateInput.value;
        saveState();
      });
      tdDate.appendChild(dateInput);

      // Department
      const tdDept = document.createElement("td");
      const deptInput = document.createElement("input");
      deptInput.type = "text";
      deptInput.className = "cell-input dept-input";
      deptInput.setAttribute("list", "deptDatalist");
      deptInput.value = row.department;
      deptInput.placeholder = "اختر أو اكتب القسم...";
      deptInput.setAttribute("aria-label", "القسم");
      if (/إجازة|عطلة/i.test(row.department)) {
        deptInput.classList.add("is-holiday");
      }
      deptInput.addEventListener("focus", () => selectRow(idx));
      deptInput.addEventListener("input", () => {
        state.rows[idx].department = deptInput.value;
        deptInput.classList.toggle("is-holiday", /إجازة|عطلة/i.test(deptInput.value));
        saveState();
      });
      deptInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === "ArrowDown") {
          e.preventDefault();
          const next = Math.min(idx + 1, state.rows.length - 1);
          selectRow(next);
          focusDepartmentInput(next);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          const prev = Math.max(idx - 1, 0);
          selectRow(prev);
          focusDepartmentInput(prev);
        }
      });
      tdDept.appendChild(deptInput);

      // Row actions (no-print)
      const tdActions = document.createElement("td");
      tdActions.className = "cell-actions no-print";
      const actGroup = document.createElement("div");
      actGroup.className = "row-action-group";

      const btnSep = document.createElement("button");
      btnSep.type = "button";
      btnSep.className = `row-btn ${row.isWeekEnd ? "active-week-sep" : ""}`;
      btnSep.textContent = "═";
      btnSep.title = "تبديل الخط المزدوج الفاصل نهاية الأسبوع أسفل هذا الصف";
      btnSep.addEventListener("click", () => {
        state.rows[idx].isWeekEnd = !state.rows[idx].isWeekEnd;
        saveState();
        renderTable();
      });

      const btnInsert = document.createElement("button");
      btnInsert.type = "button";
      btnInsert.className = "row-btn";
      btnInsert.textContent = "+";
      btnInsert.title = "إضافة صف جديد أسفل هذا الصف";
      btnInsert.addEventListener("click", () => {
        state.rows.splice(idx + 1, 0, {
          id: `r_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          day: "الأحد",
          date: "",
          department: "",
          isWeekEnd: false
        });
        selectedRowIndex = idx + 1;
        saveState();
        renderTable();
      });

      const btnDel = document.createElement("button");
      btnDel.type = "button";
      btnDel.className = "row-btn btn-del";
      btnDel.textContent = "×";
      btnDel.title = "حذف هذا الصف";
      btnDel.addEventListener("click", () => {
        state.rows.splice(idx, 1);
        selectedRowIndex = Math.min(idx, Math.max(0, state.rows.length - 1));
        saveState();
        renderTable();
      });

      actGroup.append(btnSep, btnInsert, btnDel);
      tdActions.appendChild(actGroup);

      tr.append(tdDay, tdDate, tdDept, tdActions);
      els.scheduleTableBody.appendChild(tr);
    });

    requestAnimationFrame(updatePaperScale);
  }

  function selectRow(idx) {
    selectedRowIndex = idx;
    Array.from(els.scheduleTableBody.children).forEach((tr, i) => {
      tr.classList.toggle("is-selected", i === idx);
    });
  }

  function autoFillDepartments() {
    const rotating = state.departments.filter((d) => {
      const clean = d.trim();
      if (!clean) return false;
      if (/إجازة|عطلة/i.test(clean)) return false;
      if (state.fixSunMon && (clean === "لغة عربية" || clean === "English")) return false;
      return true;
    });

    const fallbackPool = rotating.length > 0 ? rotating : ["Science", "Ict", "رياضيات"];
    let rotIdx = 0;

    state.rows.forEach((row) => {
      const day = (row.day || "").trim();
      if (state.fixSunMon && day === "الأحد") {
        row.department = "لغة عربية";
      } else if (state.fixSunMon && (day === "الإثنين" || day === "الاثنين")) {
        row.department = "English";
      } else {
        row.department = fallbackPool[rotIdx % fallbackPool.length];
        rotIdx++;
      }
    });

    saveState();
    renderTable();
    showToast("تم توزيع الأقسام تلقائياً بنجاح");
  }

  function handleGenerateMonth() {
    const month = Number(els.selectMonth.value);
    const year = Number(els.inputYear.value) || 2026;
    state.month = month;
    state.year = year;
    state.includePrevWeek = els.chkIncludePrevWeek.checked;
    state.includeNextWeek = els.chkIncludeNextWeek.checked;
    state.padDates = els.chkPadDates.checked;

    els.headerMonthPill.textContent = `شهر ${month} • ${year}`;

    const newRows = generateMonthRows(year, month, {
      includePrevWeek: state.includePrevWeek,
      includeNextWeek: state.includeNextWeek,
      padDates: state.padDates
    });

    state.rows = newRows;
    state.docTitle = `جدول الإذاعة المدرسية شهر ${month}`;
    els.inputDocTitle.value = state.docTitle;
    els.previewDocTitle.textContent = state.docTitle;

    selectedRowIndex = 0;
    autoFillDepartments();
    showToast(`تم إنشاء جدول شهر ${month} (${MONTH_NAMES[month - 1]}) ${year}`);
  }

  function renderArchiveSelect() {
    const keys = Object.keys(state.archive).sort().reverse();
    els.selectArchiveMonth.innerHTML = '<option value="">-- اختر شهراً محفوظاً --</option>';
    keys.forEach((key) => {
      const item = state.archive[key];
      const opt = document.createElement("option");
      opt.value = key;
      opt.textContent = item.label || key;
      els.selectArchiveMonth.appendChild(opt);
    });
  }

  function convertImageFileToPngDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const maxDim = 340;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/png"));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // Mobile Tab Switching
  els.mobileTabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.getAttribute("data-tab") || "all";
      els.workspace.setAttribute("data-mobile-tab", tab);
      els.mobileTabBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      requestAnimationFrame(updatePaperScale);
    });
  });

  // Zoom Controls
  els.btnZoomIn.addEventListener("click", () => {
    const current = zoomMode === "fit"
      ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--paper-scale")) || 1
      : Number(zoomMode);
    zoomMode = Math.min(1.25, Math.round((current + 0.1) * 100) / 100);
    updatePaperScale();
  });

  els.btnZoomOut.addEventListener("click", () => {
    const current = zoomMode === "fit"
      ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--paper-scale")) || 1
      : Number(zoomMode);
    zoomMode = Math.max(0.4, Math.round((current - 0.1) * 100) / 100);
    updatePaperScale();
  });

  els.btnZoomFit.addEventListener("click", () => {
    zoomMode = "fit";
    updatePaperScale();
  });

  // Responsive ResizeObserver
  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(() => updatePaperScale());
    ro.observe(els.paperScroller);
  }
  window.addEventListener("resize", updatePaperScale);

  // Event Listeners
  els.selectMonth.addEventListener("change", () => {
    state.month = Number(els.selectMonth.value);
    els.headerMonthPill.textContent = `شهر ${state.month} • ${state.year}`;
    saveState();
  });

  els.inputYear.addEventListener("change", () => {
    state.year = Number(els.inputYear.value) || 2026;
    els.headerMonthPill.textContent = `شهر ${state.month} • ${state.year}`;
    saveState();
  });

  els.chkIncludePrevWeek.addEventListener("change", () => {
    state.includePrevWeek = els.chkIncludePrevWeek.checked;
    saveState();
  });
  els.chkIncludeNextWeek.addEventListener("change", () => {
    state.includeNextWeek = els.chkIncludeNextWeek.checked;
    saveState();
  });
  els.chkPadDates.addEventListener("change", () => {
    state.padDates = els.chkPadDates.checked;
    saveState();
  });
  els.chkFixSunMon.addEventListener("change", () => {
    state.fixSunMon = els.chkFixSunMon.checked;
    saveState();
  });

  els.btnGenerateDates.addEventListener("click", handleGenerateMonth);
  els.btnAutoFillDepts.addEventListener("click", autoFillDepartments);

  els.btnClearDepts.addEventListener("click", () => {
    state.rows.forEach((r) => { r.department = ""; });
    saveState();
    renderTable();
    showToast("تم مسح الأقسام");
  });

  function addNewDepartment() {
    const val = els.inputNewDept.value.trim();
    if (!val) return;
    if (!state.departments.includes(val)) {
      state.departments.push(val);
      saveState();
      renderDepartmentBank();
      showToast(`تمت إضافة "${val}" لبنك الأقسام`);
    }
    els.inputNewDept.value = "";
  }

  els.btnAddDept.addEventListener("click", addNewDepartment);
  els.inputNewDept.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addNewDepartment();
    }
  });

  els.inputSchoolName.addEventListener("input", () => {
    state.schoolName = els.inputSchoolName.value;
    els.previewSchoolName.textContent = state.schoolName;
    saveState();
  });
  els.previewSchoolName.addEventListener("input", () => {
    state.schoolName = els.previewSchoolName.textContent;
    els.inputSchoolName.value = state.schoolName;
    saveState();
  });

  els.inputDocTitle.addEventListener("input", () => {
    state.docTitle = els.inputDocTitle.value;
    els.previewDocTitle.textContent = state.docTitle;
    saveState();
  });
  els.previewDocTitle.addEventListener("input", () => {
    state.docTitle = els.previewDocTitle.textContent;
    els.inputDocTitle.value = state.docTitle;
    saveState();
  });

  els.btnSyncTitle.addEventListener("click", () => {
    state.docTitle = `جدول الإذاعة المدرسية شهر ${state.month}`;
    els.inputDocTitle.value = state.docTitle;
    els.previewDocTitle.textContent = state.docTitle;
    saveState();
  });

  els.inputLogoFile.addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const pngUrl = await convertImageFileToPngDataUrl(file);
      state.logoDataUrl = pngUrl;
      state.customLogoUploaded = true;
      updateLogoImages();
      saveState();
      showToast("تم تحديث شعار المدرسة الأصلي وحفظه بنجاح");
    } catch (err) {
      showToast("تعذر قراءة ملف الصورة");
    }
    e.target.value = "";
  });

  els.btnResetLogo.addEventListener("click", () => {
    state.logoDataUrl = createDefaultLogoPng();
    state.customLogoUploaded = false;
    updateLogoImages();
    saveState();
    showToast("تمت استعادة الشعار المدمج");
  });

  els.inputHeaderColor.addEventListener("input", () => {
    state.headerColor = els.inputHeaderColor.value;
    saveState();
    applySheetStyles();
  });

  els.selectFontSize.addEventListener("change", () => {
    state.fontSize = Number(els.selectFontSize.value);
    saveState();
    applySheetStyles();
  });

  els.selectTableWidth.addEventListener("change", () => {
    state.tableWidth = Number(els.selectTableWidth.value);
    saveState();
    applySheetStyles();
  });

  els.selectRowDensity.addEventListener("change", () => {
    state.rowDensity = els.selectRowDensity.value;
    saveState();
    applySheetStyles();
  });

  els.chkDoubleWeekBorder.addEventListener("change", () => {
    state.doubleWeekBorders = els.chkDoubleWeekBorder.checked;
    saveState();
    applySheetStyles();
  });

  els.chkExportDarkWord.addEventListener("change", () => {
    state.exportDarkWord = els.chkExportDarkWord.checked;
    saveState();
  });

  els.btnTogglePreviewTheme.addEventListener("click", () => {
    state.previewTheme = state.previewTheme === "dark" ? "light" : "dark";
    saveState();
    applySheetStyles();
  });

  els.btnAddRow.addEventListener("click", () => {
    state.rows.push({
      id: `r_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      day: "الأحد",
      date: "",
      department: "",
      isWeekEnd: false
    });
    selectedRowIndex = state.rows.length - 1;
    saveState();
    renderTable();
  });

  // Archive Save / Load / Delete
  els.btnSaveArchive.addEventListener("click", () => {
    const key = `${state.year}-${String(state.month).padStart(2, "0")}`;
    state.archive[key] = {
      label: `شهر ${state.month} (${MONTH_NAMES[state.month - 1]}) ${state.year}`,
      month: state.month,
      year: state.year,
      docTitle: state.docTitle,
      rows: JSON.parse(JSON.stringify(state.rows))
    };
    saveState();
    renderArchiveSelect();
    els.selectArchiveMonth.value = key;
    showToast(`تم حفظ جدول شهر ${state.month}/${state.year} في الأرشيف`);
  });

  els.selectArchiveMonth.addEventListener("change", () => {
    const key = els.selectArchiveMonth.value;
    if (!key || !state.archive[key]) return;
    const item = state.archive[key];
    state.month = item.month;
    state.year = item.year;
    state.docTitle = item.docTitle;
    state.rows = JSON.parse(JSON.stringify(item.rows));
    selectedRowIndex = 0;
    saveState();
    syncControlsFromState();
    showToast(`تم استرجاع ${item.label}`);
  });

  els.btnDeleteArchive.addEventListener("click", () => {
    const key = els.selectArchiveMonth.value;
    if (!key || !state.archive[key]) {
      showToast("اختر شهراً محفوظاً أولاً لحذفه");
      return;
    }
    const label = state.archive[key].label || key;
    delete state.archive[key];
    saveState();
    renderArchiveSelect();
    showToast(`تم حذف ${label} من الأرشيف`);
  });

  // Export Word (.docx)
  els.btnExportWord.addEventListener("click", () => {
    try {
      const blob = window.ScheduleDocxExporter.generateScheduleDocx({
        schoolName: state.schoolName,
        docTitle: state.docTitle,
        rows: state.rows,
        headerColor: state.headerColor,
        fontSizePt: state.fontSize,
        tableWidthPercent: state.tableWidth,
        doubleWeekBorders: state.doubleWeekBorders,
        darkMode: state.exportDarkWord,
        logoPngDataUrl: state.logoDataUrl,
        rowDensity: state.rowDensity
      });

      const fileName = `جدول_الإذاعة_شهر_${state.month}_${state.year}.docx`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast(`تم تنزيل ملف Word: ${fileName}`);
    } catch (err) {
      console.error("Word export failed:", err);
      showToast("حدث خطأ أثناء إنشاء ملف Word");
    }
  });

  // Export PDF (.pdf)
  els.btnExportPdf.addEventListener("click", async () => {
    try {
      els.btnExportPdf.disabled = true;
      const blob = await window.SchedulePdfExporter.generateSchedulePdf({
        schoolName: state.schoolName,
        docTitle: state.docTitle,
        rows: state.rows,
        headerColor: state.headerColor,
        fontSizePt: state.fontSize,
        tableWidthPercent: state.tableWidth,
        doubleWeekBorders: state.doubleWeekBorders,
        darkMode: state.exportDarkWord,
        logoPngDataUrl: state.logoDataUrl,
        rowDensity: state.rowDensity
      });

      const fileName = `جدول_الإذاعة_شهر_${state.month}_${state.year}.pdf`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast(`تم تنزيل ملف PDF: ${fileName}`);
    } catch (err) {
      console.error("PDF export failed:", err);
      showToast("حدث خطأ أثناء إنشاء ملف PDF");
    } finally {
      els.btnExportPdf.disabled = false;
    }
  });

  // Print dialog
  els.btnPrintPdf.addEventListener("click", () => {
    const prevTheme = state.previewTheme;
    const shouldForceLight = !state.exportDarkWord && prevTheme === "dark";

    if (shouldForceLight) {
      els.printSheet.classList.remove("theme-dark");
      els.printSheet.classList.add("theme-light");
    }

    const restore = () => {
      if (shouldForceLight) {
        els.printSheet.classList.remove("theme-light");
        els.printSheet.classList.add("theme-dark");
      }
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);

    setTimeout(() => {
      window.print();
    }, 60);
  });

  // Boot
  syncControlsFromState();
})();
