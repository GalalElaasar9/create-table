import React, { useEffect, useRef, useState } from "react";

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;

export default function A4Preview({
  schoolName,
  docTitle,
  logoDataUrl,
  rows,
  headerColor,
  fontSize,
  tableWidth,
  rowDensity,
  doubleWeekBorders
}) {
  const scrollerRef = useRef(null);
  const sheetRef = useRef(null);
  const [zoomMode, setZoomMode] = useState("fit"); // "fit" or number
  const [computedScale, setComputedScale] = useState(1);
  const [sheetHeight, setSheetHeight] = useState(A4_HEIGHT_PX);

  useEffect(() => {
    function recalc() {
      const scroller = scrollerRef.current;
      const sheet = sheetRef.current;
      if (!scroller || !sheet) return;

      const measuredH = Math.max(A4_HEIGHT_PX, sheet.offsetHeight || A4_HEIGHT_PX);
      setSheetHeight(measuredH);

      if (zoomMode === "fit") {
        const style = getComputedStyle(scroller);
        const padX =
          (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
        const availW = Math.max(220, scroller.clientWidth - padX - 4);
        const fit = Math.min(1, availW / A4_WIDTH_PX);
        setComputedScale(Math.round(fit * 1000) / 1000);
      } else {
        setComputedScale(Number(zoomMode));
      }
    }

    recalc();
    const rafId = requestAnimationFrame(recalc);
    const ro = "ResizeObserver" in window ? new ResizeObserver(recalc) : null;
    if (ro && scrollerRef.current) ro.observe(scrollerRef.current);
    if (ro && sheetRef.current) ro.observe(sheetRef.current);
    window.addEventListener("resize", recalc);

    return () => {
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      window.removeEventListener("resize", recalc);
    };
  }, [zoomMode, rows.length, rowDensity, fontSize]);

  function handleZoomIn() {
    setZoomMode((prev) => {
      const base = prev === "fit" ? computedScale : Number(prev);
      return Math.min(1.6, Math.round((base + 0.15) * 100) / 100);
    });
  }

  function handleZoomOut() {
    setZoomMode((prev) => {
      const base = prev === "fit" ? computedScale : Number(prev);
      return Math.max(0.35, Math.round((base - 0.15) * 100) / 100);
    });
  }

  const sizerW = Math.round(A4_WIDTH_PX * computedScale);
  const sizerH = Math.round(sheetHeight * computedScale);

  return (
    <div className="preview-wrapper">
      <div className="preview-toolbar">
        <span className="preview-badge">📄 معاينة A4</span>

        <div className="zoom-controls">
          <button type="button" className="zoom-btn" onClick={handleZoomOut} aria-label="تصغير">
            −
          </button>
          <button
            type="button"
            className={`zoom-label ${zoomMode === "fit" ? "is-fit" : ""}`}
            onClick={() => setZoomMode("fit")}
            title="ملاءمة عرض الشاشة"
          >
            {zoomMode === "fit"
              ? `تلقائي (${Math.round(computedScale * 100)}%)`
              : `${Math.round(computedScale * 100)}%`}
          </button>
          <button type="button" className="zoom-btn" onClick={handleZoomIn} aria-label="تكبير">
            +
          </button>
          {computedScale !== 1 && (
            <button
              type="button"
              className="zoom-btn zoom-100"
              onClick={() => setZoomMode(1)}
              title="الحجم الطبيعي 100%"
            >
              100%
            </button>
          )}
        </div>
      </div>

      {/* Studio Canvas without max-height; min-width:0 on parent keeps it strictly inside viewport */}
      <div className="paper-scroller" ref={scrollerRef} dir="ltr">
        <div
          className="paper-sizer"
          style={{
            width: `${sizerW}px`,
            height: `${sizerH}px`
          }}
        >
          <div
            ref={sheetRef}
            className="a4-sheet theme-light"
            data-density={rowDensity}
            style={{
              "--doc-header-bg": headerColor,
              "--doc-font-size": `${fontSize}pt`,
              "--doc-table-width": `${tableWidth}%`,
              transform: `scale(${computedScale})`,
              transformOrigin: "top left"
            }}
          >
            <div className="doc-header" dir="ltr">
              <div className="school-name">{schoolName}</div>
              <div className="school-logo-wrap">
                <img src={logoDataUrl} alt="School Logo" className="school-logo" />
              </div>
            </div>

            <h2 className="doc-title" dir="rtl">
              {docTitle}
            </h2>

            <div className="table-container">
              <table
                className={`a4-table ${doubleWeekBorders ? "double-week-borders" : ""}`}
                dir="rtl"
              >
                <thead>
                  <tr>
                    <th className="col-day">اليوم</th>
                    <th className="col-date">التاريخ</th>
                    <th className="col-dept">القسم</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => {
                    const isLast = idx === rows.length - 1;
                    const weekEndClass = row.isWeekEnd && !isLast ? "week-end" : "";
                    const isHoliday = /إجازة|عطلة/i.test(row.department || "");
                    return (
                      <tr key={row.id} className={weekEndClass}>
                        <td>{row.day}</td>
                        <td dir="ltr">{row.date}</td>
                        <td className={isHoliday ? "is-holiday" : ""}>{row.department}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
