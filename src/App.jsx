import React, { useEffect, useState } from "react";
import ScheduleEditor from "./components/ScheduleEditor";
import A4Preview from "./components/A4Preview";
import SettingsPanel from "./components/SettingsPanel";
import DepartmentPickerModal from "./components/DepartmentPickerModal";
import InstallPwaButton from "./components/InstallPwaButton";
import { generateScheduleDocx } from "./utils/docxExporter";
import { generateSchedulePdf } from "./utils/pdfExporter";
import {
  DEFAULT_DEPARTMENTS,
  MONTH_NAMES,
  autoAssignDepartments,
  buildInitialDec2026Rows,
  convertImageFileToPngDataUrl,
  createDefaultLogoPng,
  generateMonthRows
} from "./utils/scheduleHelpers";

const STORAGE_KEY = "sallam_schedule_react_v1";
const LEGACY_KEYS = ["school_radio_schedule_v2", "school_radio_schedule_v1"];

function createInitialState() {
  const base = {
    month: 12,
    year: 2026,
    includePrevWeek: true,
    includeNextWeek: false,
    padDates: false,
    fixSunMon: true,
    schoolName: "Sallam Private School",
    docTitle: "جدول الإذاعة المدرسية شهر 12",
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

  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      for (const k of LEGACY_KEYS) {
        raw = localStorage.getItem(k);
        if (raw) break;
      }
    }
    if (raw) {
      const parsed = JSON.parse(raw);
      const merged = { ...base, ...parsed };
      if (!Array.isArray(merged.departments) || merged.departments.length === 0) {
        merged.departments = [...DEFAULT_DEPARTMENTS];
      }
      if (!Array.isArray(merged.rows) || merged.rows.length === 0) {
        merged.rows = buildInitialDec2026Rows();
      }
      if (!merged.logoDataUrl || !merged.customLogoUploaded) {
        merged.logoDataUrl = createDefaultLogoPng();
      }
      if (!merged.archive || typeof merged.archive !== "object") {
        merged.archive = {};
      }
      return merged;
    }
  } catch (_) {}

  return {
    ...base,
    logoDataUrl: createDefaultLogoPng(),
    rows: buildInitialDec2026Rows()
  };
}

export default function App() {
  const [state, setState] = useState(createInitialState);
  const [activeTab, setActiveTab] = useState("editor"); // "editor" | "preview" | "settings"
  const [pickerRowIndex, setPickerRowIndex] = useState(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }, [state]);

  function notify(msg) {
    setToastMsg(msg);
  }

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(""), 2600);
    return () => clearTimeout(t);
  }, [toastMsg]);

  function updateState(patch) {
    setState((prev) => ({ ...prev, ...patch }));
  }

  function handleGenerateMonth() {
    const generated = generateMonthRows(state.year, state.month, {
      includePrevWeek: state.includePrevWeek,
      includeNextWeek: state.includeNextWeek,
      padDates: state.padDates
    });
    const filled = autoAssignDepartments(generated, state.departments, state.fixSunMon);
    updateState({
      rows: filled,
      docTitle: `جدول الإذاعة المدرسية شهر ${state.month}`
    });
    notify(`تم إنشاء جدول شهر ${state.month} (${MONTH_NAMES[state.month - 1]}) ${state.year}`);
  }

  function handleAutoFill() {
    const filled = autoAssignDepartments(state.rows, state.departments, state.fixSunMon);
    updateState({ rows: filled });
    notify("تم توزيع الأقسام تلقائياً");
  }

  function handleUpdateRow(idx, patch) {
    setState((prev) => {
      const nextRows = prev.rows.map((r, i) => (i === idx ? { ...r, ...patch } : r));
      return { ...prev, rows: nextRows };
    });
  }

  function handleToggleWeekEnd(idx) {
    setState((prev) => {
      const nextRows = prev.rows.map((r, i) =>
        i === idx ? { ...r, isWeekEnd: !r.isWeekEnd } : r
      );
      return { ...prev, rows: nextRows };
    });
  }

  function handleInsertRow(idx) {
    setState((prev) => {
      const nextRows = [...prev.rows];
      nextRows.splice(idx + 1, 0, {
        id: `r_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        day: "الأحد",
        date: "",
        department: "",
        isWeekEnd: false
      });
      return { ...prev, rows: nextRows };
    });
  }

  function handleAddRowBottom() {
    setState((prev) => ({
      ...prev,
      rows: [
        ...prev.rows,
        {
          id: `r_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          day: "الأحد",
          date: "",
          department: "",
          isWeekEnd: false
        }
      ]
    }));
  }

  function handleDeleteRow(idx) {
    setState((prev) => ({
      ...prev,
      rows: prev.rows.filter((_, i) => i !== idx)
    }));
  }

  function handleAddDepartment(name) {
    const clean = name.trim();
    if (!clean) return;
    if (state.departments.includes(clean)) {
      notify(`القسم "${clean}" موجود بالفعل`);
      return;
    }
    updateState({ departments: [...state.departments, clean] });
    notify(`تمت إضافة "${clean}"`);
  }

  function handleRemoveDepartment(name) {
    updateState({
      departments: state.departments.filter((d) => d !== name)
    });
  }

  async function handleUploadLogo(file) {
    try {
      const pngUrl = await convertImageFileToPngDataUrl(file);
      updateState({ logoDataUrl: pngUrl, customLogoUploaded: true });
      notify("تم حفظ شعار المدرسة بنجاح");
    } catch (_) {
      notify("تعذر قراءة ملف الصورة");
    }
  }

  function handleResetLogo() {
    updateState({ logoDataUrl: createDefaultLogoPng(), customLogoUploaded: false });
    notify("تمت استعادة الشعار المدمج");
  }

  function handleSaveArchive() {
    const key = `${state.year}-${String(state.month).padStart(2, "0")}`;
    const nextArchive = {
      ...state.archive,
      [key]: {
        label: `شهر ${state.month} (${MONTH_NAMES[state.month - 1]}) ${state.year}`,
        month: state.month,
        year: state.year,
        docTitle: state.docTitle,
        rows: JSON.parse(JSON.stringify(state.rows))
      }
    };
    updateState({ archive: nextArchive });
    notify(`تم حفظ شهر ${state.month}/${state.year} في الأرشيف`);
  }

  function handleLoadArchive(key) {
    const item = state.archive[key];
    if (!item) return;
    updateState({
      month: item.month,
      year: item.year,
      docTitle: item.docTitle,
      rows: JSON.parse(JSON.stringify(item.rows))
    });
    setActiveTab("editor");
    notify(`تم استرجاع ${item.label}`);
  }

  function handleDeleteArchive(key) {
    const label = state.archive[key]?.label || key;
    const nextArchive = { ...state.archive };
    delete nextArchive[key];
    updateState({ archive: nextArchive });
    notify(`تم حذف ${label}`);
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function handleExportWord() {
    try {
      const blob = generateScheduleDocx({
        schoolName: state.schoolName,
        docTitle: state.docTitle,
        rows: state.rows,
        headerColor: state.headerColor,
        fontSizePt: state.fontSize,
        tableWidthPercent: state.tableWidth,
        doubleWeekBorders: state.doubleWeekBorders,
        darkMode: false,
        logoPngDataUrl: state.logoDataUrl,
        rowDensity: state.rowDensity
      });
      const filename = `جدول_الإذاعة_شهر_${state.month}_${state.year}.docx`;
      triggerDownload(blob, filename);
      notify(`تم تنزيل ملف Word: ${filename}`);
    } catch (err) {
      console.error(err);
      notify("حدث خطأ أثناء إنشاء ملف Word");
    }
  }

  async function handleExportPdf() {
    try {
      setIsExportingPdf(true);
      const blob = await generateSchedulePdf({
        schoolName: state.schoolName,
        docTitle: state.docTitle,
        rows: state.rows,
        headerColor: state.headerColor,
        fontSizePt: state.fontSize,
        tableWidthPercent: state.tableWidth,
        doubleWeekBorders: state.doubleWeekBorders,
        darkMode: false,
        logoPngDataUrl: state.logoDataUrl,
        rowDensity: state.rowDensity
      });
      const filename = `جدول_الإذاعة_شهر_${state.month}_${state.year}.pdf`;
      triggerDownload(blob, filename);
      notify(`تم تنزيل ملف PDF: ${filename}`);
    } catch (err) {
      console.error(err);
      notify("حدث خطأ أثناء إنشاء ملف PDF");
    } finally {
      setIsExportingPdf(false);
    }
  }

  const pickerRow = pickerRowIndex !== null ? state.rows[pickerRowIndex] : null;

  return (
    <div className="app-shell">
      {/* Top Bar */}
      <header className="topbar">
        <div className="topbar-brand">
          <div className="brand-logo-frame">
            <img src={state.logoDataUrl} alt="شعار المدرسة" />
          </div>
          <div className="brand-text">
            <div className="brand-title-row">
              <h1>جدول الإذاعة المدرسية</h1>
              <span className="brand-pill">
                شهر {state.month} • {state.year}
              </span>
            </div>
            <p>{state.schoolName}</p>
          </div>
        </div>

        <div className="topbar-actions">
          <InstallPwaButton />
          <button type="button" className="btn btn-word" onClick={handleExportWord}>
            <span>📄</span>
            <span>حفظ Word</span>
          </button>
          <button
            type="button"
            className="btn btn-pdf"
            onClick={handleExportPdf}
            disabled={isExportingPdf}
          >
            <span>📕</span>
            <span>{isExportingPdf ? "جارٍ التجهيز..." : "حفظ PDF"}</span>
          </button>
        </div>
      </header>

      {/* Simple Navigation Tabs */}
      <nav className="nav-tabs" aria-label="أقسام التطبيق">
        <button
          type="button"
          className={`nav-tab ${activeTab === "editor" ? "is-active" : ""}`}
          onClick={() => setActiveTab("editor")}
        >
          <span className="mobile-only">📝 الجدول</span>
          <span className="desktop-only">📝 الجدول والمعاينة</span>
        </button>
        <button
          type="button"
          className={`nav-tab mobile-only-tab ${activeTab === "preview" ? "is-active" : ""}`}
          onClick={() => setActiveTab("preview")}
        >
          📄 المعاينة (A4)
        </button>
        <button
          type="button"
          className={`nav-tab ${activeTab === "settings" ? "is-active" : ""}`}
          onClick={() => setActiveTab("settings")}
        >
          ⚙️ الإعدادات والأقسام
        </button>
      </nav>

      {/* Main Content */}
      <main className="main-content">
        {activeTab === "settings" ? (
          <SettingsPanel
            state={state}
            onUpdateState={updateState}
            onUploadLogo={handleUploadLogo}
            onResetLogo={handleResetLogo}
            onAddDepartment={handleAddDepartment}
            onRemoveDepartment={handleRemoveDepartment}
            onSaveArchive={handleSaveArchive}
            onLoadArchive={handleLoadArchive}
            onDeleteArchive={handleDeleteArchive}
          />
        ) : (
          <div className={`split-workspace tab-${activeTab}`}>
            <div className="pane-editor">
              <ScheduleEditor
                month={state.month}
                year={state.year}
                includePrevWeek={state.includePrevWeek}
                fixSunMon={state.fixSunMon}
                rows={state.rows}
                onChangeMonth={(m) => updateState({ month: m })}
                onChangeYear={(y) => updateState({ year: y })}
                onTogglePrevWeek={(v) => updateState({ includePrevWeek: v })}
                onToggleFixSunMon={(v) => updateState({ fixSunMon: v })}
                onGenerateMonth={handleGenerateMonth}
                onAutoFill={handleAutoFill}
                onUpdateRow={handleUpdateRow}
                onOpenPicker={(idx) => setPickerRowIndex(idx)}
                onToggleWeekEnd={handleToggleWeekEnd}
                onInsertRow={handleInsertRow}
                onDeleteRow={handleDeleteRow}
                onAddRowBottom={handleAddRowBottom}
              />
            </div>

            <div className="pane-preview">
              <A4Preview
                schoolName={state.schoolName}
                docTitle={state.docTitle}
                logoDataUrl={state.logoDataUrl}
                rows={state.rows}
                headerColor={state.headerColor}
                fontSize={state.fontSize}
                tableWidth={state.tableWidth}
                rowDensity={state.rowDensity}
                doubleWeekBorders={state.doubleWeekBorders}
              />
            </div>
          </div>
        )}
      </main>

      {/* Clean Department Picker Modal (replaces messy tag cloud) */}
      <DepartmentPickerModal
        isOpen={pickerRow !== null}
        row={pickerRow}
        departments={state.departments}
        onSelect={(dept) => {
          if (pickerRowIndex !== null) {
            handleUpdateRow(pickerRowIndex, { department: dept });
          }
        }}
        onAddAndSelect={(newDept) => {
          handleAddDepartment(newDept);
          if (pickerRowIndex !== null) {
            handleUpdateRow(pickerRowIndex, { department: newDept });
          }
        }}
        onClose={() => setPickerRowIndex(null)}
      />

      {toastMsg && (
        <div className="toast" role="status" aria-live="polite">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
