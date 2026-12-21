import React, { useState } from "react";

export default function DepartmentManager({ departments, onAdd, onRemove }) {
  const [newDept, setNewDept] = useState("");
  const [filter, setFilter] = useState("");

  function handleAdd(e) {
    e.preventDefault();
    const val = newDept.trim();
    if (!val) return;
    onAdd(val);
    setNewDept("");
  }

  const visible = filter.trim()
    ? departments.filter((d) => d.toLowerCase().includes(filter.trim().toLowerCase()))
    : departments;

  return (
    <div className="dept-manager">
      <form className="dept-add-form" onSubmit={handleAdd}>
        <input
          type="text"
          value={newDept}
          onChange={(e) => setNewDept(e.target.value)}
          placeholder="أضف قسماً جديداً (مثلاً: تربية دينية)"
        />
        <button type="submit" className="btn btn-sm btn-primary">
          + إضافة
        </button>
      </form>

      {departments.length > 8 && (
        <input
          type="text"
          className="dept-filter-input"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="🔍 تصفية قائمة الأقسام..."
        />
      )}

      <div className="dept-list-box" role="list">
        {visible.map((dept, idx) => (
          <div key={dept} className="dept-list-row" role="listitem">
            <div className="dept-list-info">
              <span className="dept-index">{idx + 1}</span>
              <span className="dept-name">{dept}</span>
            </div>
            <button
              type="button"
              className="dept-del-btn"
              onClick={() => onRemove(dept)}
              title={`حذف ${dept}`}
              aria-label={`حذف ${dept}`}
            >
              حذف
            </button>
          </div>
        ))}
        {visible.length === 0 && (
          <div className="dept-empty">لا توجد أقسام مطابقة للبحث.</div>
        )}
      </div>
    </div>
  );
}
