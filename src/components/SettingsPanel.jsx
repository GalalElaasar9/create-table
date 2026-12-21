import React, { useMemo, useState } from "react";
import DepartmentManager from "./DepartmentManager";
import { MONTH_NAMES } from "../utils/scheduleHelpers";

export default function SettingsPanel({
  state,
  onUpdateState,
  onUploadLogo,
  onResetLogo,
  onAddDepartment,
  onRemoveDepartment,
  onSaveArchive,
  onLoadArchive,
  onDeleteArchive
}) {
  const [filterYear, setFilterYear] = useState("all");
  const [filterMonth, setFilterMonth] = useState("all");

  const archiveEntries = useMemo(() => {
    return Object.keys(state.archive || {})
      .sort()
      .reverse()
      .map((key) => ({ key, item: state.archive[key] }));
  }, [state.archive]);

  const availableYears = useMemo(() => {
    const years = new Set();
    archiveEntries.forEach(({ item }) => {
      if (item?.year) years.add(String(item.year));
    });
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [archiveEntries]);

  const filteredArchive = useMemo(() => {
    return archiveEntries.filter(({ item }) => {
      if (filterYear !== "all" && String(item?.year) !== filterYear) return false;
      if (filterMonth !== "all" && String(item?.month) !== filterMonth) return false;
      return true;
    });
  }, [archiveEntries, filterYear, filterMonth]);

  return (
    <div className="settings-grid">
      {/* Column 1: Identity + Formatting */}
      <div className="settings-col">
        <section className="card settings-card">
          <h3>بيانات المدرسة والشعار</h3>

          <label className="field">
            <span>اسم المدرسة (أعلى اليسار)</span>
            <input
              type="text"
              dir="ltr"
              value={state.schoolName}
              onChange={(e) => onUpdateState({ schoolName: e.target.value })}
            />
          </label>

          <label className="field">
            <span>عنوان الجدول</span>
            <div className="input-with-action">
              <input
                type="text"
                value={state.docTitle}
                onChange={(e) => onUpdateState({ docTitle: e.target.value })}
              />
              <button
                type="button"
                className="btn btn-sm btn-soft"
                onClick={() =>
                  onUpdateState({
                    docTitle: `جدول الإذاعة المدرسية شهر ${state.month}`
                  })
                }
              >
                تلقائي
              </button>
            </div>
          </label>

          <div className="logo-upload-card">
            <div className="logo-thumb-wrap">
              <img src={state.logoDataUrl} alt="شعار المدرسة" />
            </div>
            <div className="logo-upload-actions">
              <label className="btn btn-sm btn-primary upload-label">
                🖼️ رفع صورة الشعار الأصلية
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadLogo(file);
                    e.target.value = "";
                  }}
                />
              </label>
              <button type="button" className="btn btn-sm btn-soft" onClick={onResetLogo}>
                استعادة الشعار المدمج
              </button>
            </div>
          </div>
        </section>

        <section className="card settings-card">
          <h3>تنسيق الجدول والملفات</h3>

          <div className="form-grid-2">
            <label className="field">
              <span>لون رأس الجدول</span>
              <input
                type="color"
                value={state.headerColor}
                onChange={(e) => onUpdateState({ headerColor: e.target.value })}
              />
            </label>
            <label className="field">
              <span>حجم الخط (pt)</span>
              <select
                value={state.fontSize}
                onChange={(e) => onUpdateState({ fontSize: Number(e.target.value) })}
              >
                <option value={11}>11 (مضغوط)</option>
                <option value={12}>12 (متوسط)</option>
                <option value={13}>13 (كبير)</option>
                <option value={14}>14 (أكبر)</option>
              </select>
            </label>
          </div>

          <div className="form-grid-2">
            <label className="field">
              <span>عرض الجدول</span>
              <select
                value={state.tableWidth}
                onChange={(e) => onUpdateState({ tableWidth: Number(e.target.value) })}
              >
                <option value={65}>ضيق (65%)</option>
                <option value={78}>متوسط (78%)</option>
                <option value={92}>واسع (92%)</option>
                <option value={100}>كامل (100%)</option>
              </select>
            </label>
            <label className="field">
              <span>ارتفاع الصف</span>
              <select
                value={state.rowDensity}
                onChange={(e) => onUpdateState({ rowDensity: e.target.value })}
              >
                <option value="compact">مضغوط</option>
                <option value="normal">قياسي</option>
                <option value="relaxed">مريح</option>
              </select>
            </label>
          </div>

          <div className="checkbox-stack">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={state.includeNextWeek}
                onChange={(e) => onUpdateState({ includeNextWeek: e.target.checked })}
              />
              <span>إكمال الأسبوع الأخير من الشهر التالي</span>
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={state.padDates}
                onChange={(e) => onUpdateState({ padDates: e.target.checked })}
              />
              <span>تنسيق التاريخ بصفر (01/12)</span>
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={state.doubleWeekBorders}
                onChange={(e) => onUpdateState({ doubleWeekBorders: e.target.checked })}
              />
              <span>خط مزدوج فاصل بين الأسابيع</span>
            </label>
          </div>
        </section>
      </div>

      {/* Column 2: Departments + Monthly Archive */}
      <div className="settings-col">
        <section className="card settings-card">
          <h3>إدارة الأقسام ({state.departments.length})</h3>
          <p className="card-sub">قائمة منظمة لا تتأثر بزيادة عدد الأقسام</p>
          <DepartmentManager
            departments={state.departments}
            onAdd={onAddDepartment}
            onRemove={onRemoveDepartment}
          />
        </section>

        <section className="card settings-card">
          <h3>الأرشيف الشهري ({archiveEntries.length})</h3>
          <p className="card-sub">احفظ جدول كل شهر وفلتره بالسنة أو الشهر للرجوع إليه لاحقاً</p>

          <div className="archive-stack">
            <button type="button" className="btn btn-soft-primary btn-full" onClick={onSaveArchive}>
              💾 حفظ الشهر الحالي ({state.month}/{state.year})
            </button>

            {archiveEntries.length > 0 && (
              <div className="archive-filters">
                <label className="field">
                  <span>تصفية بالسنة</span>
                  <select
                    value={filterYear}
                    onChange={(e) => setFilterYear(e.target.value)}
                    aria-label="تصفية الأرشيف بالسنة"
                  >
                    <option value="all">كل السنوات</option>
                    {availableYears.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>تصفية بالشهر</span>
                  <select
                    value={filterMonth}
                    onChange={(e) => setFilterMonth(e.target.value)}
                    aria-label="تصفية الأرشيف بالشهر"
                  >
                    <option value="all">كل الشهور</option>
                    {MONTH_NAMES.map((name, idx) => (
                      <option key={name} value={String(idx + 1)}>
                        {idx + 1} - {name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {archiveEntries.length === 0 ? (
              <div className="dept-empty">لا توجد أشهر محفوظة بعد.</div>
            ) : filteredArchive.length === 0 ? (
              <div className="dept-empty">
                <p style={{ margin: "0 0 8px" }}>لا توجد نتائج مطابقة للفلتر المحدد.</p>
                <button
                  type="button"
                  className="btn btn-sm btn-soft"
                  onClick={() => {
                    setFilterYear("all");
                    setFilterMonth("all");
                  }}
                >
                  عرض كل الشهور
                </button>
              </div>
            ) : (
              <div className="archive-list-box" role="list">
                {filteredArchive.map(({ key, item }) => (
                  <div key={key} className="dept-list-row" role="listitem">
                    <button
                      type="button"
                      className="archive-load-btn"
                      onClick={() => onLoadArchive(key)}
                      title="اضغط لفتح هذا الجدول"
                    >
                      <span>📂 {item.label || key}</span>
                      {Array.isArray(item.rows) && (
                        <span className="archive-days-badge">{item.rows.length} يوم</span>
                      )}
                    </button>
                    <button
                      type="button"
                      className="dept-del-btn"
                      onClick={() => onDeleteArchive(key)}
                    >
                      حذف
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
