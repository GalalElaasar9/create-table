import React from "react";
import { MONTH_NAMES } from "../utils/scheduleHelpers";

export default function ScheduleEditor({
  month,
  year,
  includePrevWeek,
  fixSunMon,
  rows,
  onChangeMonth,
  onChangeYear,
  onTogglePrevWeek,
  onToggleFixSunMon,
  onGenerateMonth,
  onAutoFill,
  onUpdateRow,
  onOpenPicker,
  onToggleWeekEnd,
  onInsertRow,
  onDeleteRow,
  onAddRowBottom
}) {
  return (
    <div className="editor-stack">
      {/* Simple Month Generator Bar */}
      <section className="card generator-card">
        <div className="gen-grid">
          <label className="field">
            <span>الشهر</span>
            <select value={month} onChange={(e) => onChangeMonth(Number(e.target.value))}>
              {MONTH_NAMES.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {idx + 1} - {name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>السنة</span>
            <input
              type="number"
              min="2020"
              max="2040"
              value={year}
              onChange={(e) => onChangeYear(Number(e.target.value) || 2026)}
            />
          </label>
        </div>

        <div className="gen-options">
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={includePrevWeek}
              onChange={(e) => onTogglePrevWeek(e.target.checked)}
            />
            <span>إكمال الأسبوع الأول من الشهر السابق</span>
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={fixSunMon}
              onChange={(e) => onToggleFixSunMon(e.target.checked)}
            />
            <span>الأحد (لغة عربية) والإثنين (English)</span>
          </label>
        </div>

        <div className="gen-actions">
          <button type="button" className="btn btn-primary" onClick={onGenerateMonth}>
            🔄 إنشاء جدول الشهر
          </button>
          <button type="button" className="btn btn-soft-primary" onClick={onAutoFill}>
            ✨ توزيع تلقائي للأقسام
          </button>
        </div>
      </section>

      {/* Clean Mobile-Friendly Schedule Table */}
      <section className="card table-card">
        <div className="table-card-header">
          <div>
            <h3>جدول الأيام ({rows.length} يوم)</h3>
            <span className="table-card-hint">اضغط على خانة القسم لاختياره بسهولة</span>
          </div>
          <button type="button" className="btn btn-sm btn-soft-primary" onClick={onAddRowBottom}>
            + إضافة يوم
          </button>
        </div>

        <div className="mobile-table-wrap">
          <table className="editor-table" dir="rtl">
            <thead>
              <tr>
                <th>اليوم</th>
                <th>التاريخ</th>
                <th>القسم</th>
                <th className="th-actions">إجراء</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => {
                const isLast = idx === rows.length - 1;
                const isHoliday = /إجازة|عطلة/i.test(row.department || "");
                return (
                  <tr
                    key={row.id}
                    className={row.isWeekEnd && !isLast ? "editor-week-end" : ""}
                  >
                    <td className="td-day">
                      <input
                        type="text"
                        className="ed-input"
                        value={row.day}
                        onChange={(e) => onUpdateRow(idx, { day: e.target.value })}
                        aria-label="اليوم"
                      />
                    </td>
                    <td className="td-date">
                      <input
                        type="text"
                        dir="ltr"
                        className="ed-input ed-date"
                        value={row.date}
                        onChange={(e) => onUpdateRow(idx, { date: e.target.value })}
                        aria-label="التاريخ"
                      />
                    </td>
                    <td className="td-dept">
                      <button
                        type="button"
                        className={`dept-select-btn ${
                          !row.department ? "is-empty" : ""
                        } ${isHoliday ? "is-holiday" : ""}`}
                        onClick={() => onOpenPicker(idx)}
                      >
                        <span>{row.department || "اختر القسم..."}</span>
                        <span className="dept-caret">▾</span>
                      </button>
                    </td>
                    <td className="td-actions">
                      <div className="row-actions">
                        <button
                          type="button"
                          className={`mini-btn ${row.isWeekEnd ? "is-active" : ""}`}
                          onClick={() => onToggleWeekEnd(idx)}
                          title="فاصل نهاية أسبوع"
                        >
                          ═
                        </button>
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() => onInsertRow(idx)}
                          title="إضافة صف أسفل"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          className="mini-btn is-del"
                          onClick={() => onDeleteRow(idx)}
                          title="حذف الصف"
                        >
                          ×
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
