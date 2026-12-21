import React, { useState, useEffect } from "react";

export default function DepartmentPickerModal({
  isOpen,
  row,
  departments,
  onSelect,
  onAddAndSelect,
  onClose
}) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (isOpen) setQuery("");
  }, [isOpen, row?.id]);

  if (!isOpen || !row) return null;

  const trimmed = query.trim();
  const filtered = trimmed
    ? departments.filter((d) => d.toLowerCase().includes(trimmed.toLowerCase()))
    : departments;

  const exactExists = departments.some(
    (d) => d.toLowerCase() === trimmed.toLowerCase()
  );

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3>اختر القسم</h3>
            <p>
              {row.day} — <span dir="ltr">{row.date || "بدون تاريخ"}</span>
            </p>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="إغلاق">
            ✕
          </button>
        </div>

        <div className="modal-search-bar">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن قسم أو اكتب اسماً جديداً..."
            autoFocus
          />
          {trimmed && !exactExists && (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => {
                onAddAndSelect(trimmed);
                onClose();
              }}
            >
              إضافة واختيار
            </button>
          )}
        </div>

        <div className="picker-grid">
          {filtered.map((dept) => {
            const isActive = row.department === dept;
            const isHoliday = /إجازة|عطلة/i.test(dept);
            return (
              <button
                key={dept}
                type="button"
                className={`picker-item ${isActive ? "is-active" : ""} ${
                  isHoliday ? "is-holiday" : ""
                }`}
                onClick={() => {
                  onSelect(dept);
                  onClose();
                }}
              >
                <span className="picker-item-text">{dept}</span>
                {isActive && <span className="picker-check">✓</span>}
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="picker-empty">
              لا يوجد قسم مطابق. اضغط &quot;إضافة واختيار&quot; لاستخدام &quot;{trimmed}&quot;.
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-sm btn-outline-danger"
            onClick={() => {
              onSelect("");
              onClose();
            }}
          >
            مسح القسم من هذا اليوم
          </button>
          <button type="button" className="btn btn-sm btn-soft" onClick={onClose}>
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
}
