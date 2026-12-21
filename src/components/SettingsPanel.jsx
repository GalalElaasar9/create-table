import React from "react";
import DepartmentManager from "./DepartmentManager";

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
  const archiveKeys = Object.keys(state.archive || {}).sort().reverse();

  return (
    <div className="settings-grid">
      {/* School Identity */}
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

      {/* Clean Department Manager */}
      <section className="card settings-card">
        <h3>إدارة الأقسام ({state.departments.length})</h3>
        <p className="card-sub">قائمة منظمة لا تتأثر بزيادة عدد الأقسام</p>
        <DepartmentManager
          departments={state.departments}
          onAdd={onAddDepartment}
          onRemove={onRemoveDepartment}
        />
      </section>

      {/* Formatting & Options */}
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

      {/* Saved Months Archive */}
      <section className="card settings-card">
        <h3>الأرشيف الشهري</h3>
        <p className="card-sub">احفظ جدول كل شهر للرجوع إليه لاحقاً</p>
        <div className="archive-stack">
          <button type="button" className="btn btn-soft-primary btn-full" onClick={onSaveArchive}>
            💾 حفظ الشهر الحالي ({state.month}/{state.year})
          </button>

          {archiveKeys.length > 0 ? (
            <div className="dept-list-box">
              {archiveKeys.map((key) => {
                const item = state.archive[key];
                return (
                  <div key={key} className="dept-list-row">
                    <button
                      type="button"
                      className="archive-load-btn"
                      onClick={() => onLoadArchive(key)}
                    >
                      📂 {item.label || key}
                    </button>
                    <button
                      type="button"
                      className="dept-del-btn"
                      onClick={() => onDeleteArchive(key)}
                    >
                      حذف
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="dept-empty">لا توجد أشهر محفوظة بعد.</div>
          )}
        </div>
      </section>
    </div>
  );
}
