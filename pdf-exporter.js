/**
 * Pure-JS A4 PDF (.pdf) exporter with zero external dependencies.
 * Renders the schedule onto a high-DPI A4 canvas (using native browser HarfBuzz/DirectWrite
 * Arabic & English shaping) and wraps it into a standard PDF 1.4 document with DCTDecode JPEG.
 */
(function (global) {
  "use strict";

  function hasArabic(text) {
    return /[\u0600-\u06FF]/.test(String(text || ""));
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      if (!src) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function dataUrlToBytes(dataUrl) {
    const base64 = dataUrl.split(",")[1];
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  function encodeAscii(str) {
    const bytes = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) {
      bytes[i] = str.charCodeAt(i) & 0xff;
    }
    return bytes;
  }

  /**
   * Builds a valid single-page A4 PDF (595.28 x 841.89 pt) from JPEG bytes.
   */
  function wrapJpegInPdf(jpegBytes, imgWidth, imgHeight) {
    const chunks = [];
    let offset = 0;
    const objOffsets = {};

    function pushBytes(arr) {
      chunks.push(arr);
      offset += arr.length;
    }

    function pushStr(str) {
      pushBytes(encodeAscii(str));
    }

    // PDF 1.4 header + binary marker comment
    pushBytes(new Uint8Array([
      0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a,
      0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a
    ]));

    // 1: Catalog
    objOffsets[1] = offset;
    pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

    // 2: Pages
    objOffsets[2] = offset;
    pushStr("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

    // 3: Page (A4 portrait in PDF points)
    objOffsets[3] = offset;
    pushStr(
      "3 0 obj\n" +
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] " +
      "/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\n" +
      "endobj\n"
    );

    // 4: Image XObject
    objOffsets[4] = offset;
    pushStr(
      `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushStr("\nendstream\nendobj\n");

    // 5: Drawing stream
    const streamContent = "q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n";
    objOffsets[5] = offset;
    pushStr(`5 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}endstream\nendobj\n`);

    // xref table
    const xrefOffset = offset;
    let xref = "xref\n0 6\n0000000000 65535 f \n";
    for (let i = 1; i <= 5; i++) {
      xref += `${String(objOffsets[i]).padStart(10, "0")} 00000 n \n`;
    }
    xref += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    pushStr(xref);

    const out = new Uint8Array(offset);
    let pos = 0;
    for (const chunk of chunks) {
      out.set(chunk, pos);
      pos += chunk.length;
    }
    return new Blob([out], { type: "application/pdf" });
  }

  function drawWrappedText(ctx, text, x, y, maxWidth, font, color, align, direction) {
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    if ("direction" in ctx) {
      ctx.direction = direction;
    }
    ctx.fillText(String(text || ""), x, y, maxWidth);
    ctx.restore();
  }

  /**
   * Generates a downloadable A4 .pdf Blob matching the exact schedule layout.
   */
  async function generateSchedulePdf(config) {
    const {
      schoolName = "Sallam Private School",
      docTitle = "جدول الإذاعة المدرسية",
      rows = [],
      headerColor = "#595959",
      fontSizePt = 12,
      tableWidthPercent = 78,
      doubleWeekBorders = true,
      darkMode = false,
      logoPngDataUrl = null,
      rowDensity = "normal"
    } = config;

    // Wait for web fonts (Cairo/Tajawal) if available
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch (_) {}
    }

    const logoImg = await loadImage(logoPngDataUrl);

    // 200 DPI A4 canvas (210mm x 297mm)
    const W = 1654;
    const H = 2339;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const bgColor = darkMode ? "#2B2B2B" : "#FFFFFF";
    const textColor = darkMode ? "#FFFFFF" : "#111827";
    const borderColor = darkMode ? "#FFFFFF" : "#1F2937";

    // Page background
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, W, H);

    const marginX = 115;
    const marginY = 92;

    // Top-left school name
    drawWrappedText(
      ctx,
      schoolName,
      marginX,
      marginY + 34,
      W - marginX * 2 - 200,
      '700 38px "Calibri", "Cairo", "Arial", sans-serif',
      textColor,
      "left",
      hasArabic(schoolName) ? "rtl" : "ltr"
    );

    // Top-right logo
    const logoSize = 158;
    const logoX = W - marginX - logoSize;
    const logoY = marginY;
    if (logoImg) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(logoX - 4, logoY - 4, logoSize + 8, logoSize + 8);
      ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
    }

    // Centered document title
    const titleY = marginY + 205;
    drawWrappedText(
      ctx,
      docTitle,
      W / 2,
      titleY,
      W - marginX * 2,
      '800 50px "Cairo", "Calibri", "Arial", sans-serif',
      textColor,
      "center",
      hasArabic(docTitle) ? "rtl" : "ltr"
    );

    // Table geometry
    const usableW = W - marginX * 2;
    const tblW = Math.round((usableW * Math.min(100, Math.max(55, Number(tableWidthPercent) || 78))) / 100);
    const tblX = Math.round((W - tblW) / 2);
    const tblY = titleY + 62;

    // RTL Column order (left-to-right on canvas): القسم (50%) | التاريخ (26%) | اليوم (24%)
    const colDeptW = Math.round(tblW * 0.50);
    const colDateW = Math.round(tblW * 0.26);
    const colDayW = tblW - colDeptW - colDateW;

    const xDept = tblX;
    const xDate = tblX + colDeptW;
    const xDay = tblX + colDeptW + colDateW;

    const scaleFont = Number(fontSizePt) || 12;
    const pxFont = Math.round(scaleFont * 2.75);
    const headerPxFont = pxFont + 3;

    const baseRowH = rowDensity === "compact" ? 50 : rowDensity === "relaxed" ? 68 : 58;
    const headerH = baseRowH + 6;
    const maxTableH = H - marginY - tblY;
    const rowCount = Math.max(1, rows.length);
    const rowH = Math.min(baseRowH, Math.floor((maxTableH - headerH) / rowCount));

    // Draw header background
    ctx.fillStyle = headerColor || "#595959";
    ctx.fillRect(tblX, tblY, tblW, headerH);

    const headerFont = `700 ${headerPxFont}px "Cairo", "Calibri", "Arial", sans-serif`;
    const bodyFont = `700 ${pxFont}px "Cairo", "Calibri", "Arial", sans-serif`;

    // Header labels
    drawWrappedText(ctx, "القسم", xDept + colDeptW / 2, tblY + headerH / 2, colDeptW - 16, headerFont, "#FFFFFF", "center", "rtl");
    drawWrappedText(ctx, "التاريخ", xDate + colDateW / 2, tblY + headerH / 2, colDateW - 16, headerFont, "#FFFFFF", "center", "rtl");
    drawWrappedText(ctx, "اليوم", xDay + colDayW / 2, tblY + headerH / 2, colDayW - 16, headerFont, "#FFFFFF", "center", "rtl");

    // Draw data rows
    const totalH = headerH + rows.length * rowH;

    rows.forEach((row, idx) => {
      const ry = tblY + headerH + idx * rowH;
      const midY = ry + rowH / 2;
      const deptText = row.department || "";
      const isHoliday = /إجازة|عطلة/i.test(deptText);
      const deptColor = isHoliday ? (darkMode ? "#FCA5A5" : "#B91C1C") : textColor;

      drawWrappedText(
        ctx,
        deptText,
        xDept + colDeptW / 2,
        midY,
        colDeptW - 18,
        bodyFont,
        deptColor,
        "center",
        hasArabic(deptText) ? "rtl" : "ltr"
      );
      drawWrappedText(
        ctx,
        row.date || "",
        xDate + colDateW / 2,
        midY,
        colDateW - 14,
        bodyFont,
        textColor,
        "center",
        "ltr"
      );
      drawWrappedText(
        ctx,
        row.day || "",
        xDay + colDayW / 2,
        midY,
        colDayW - 14,
        bodyFont,
        textColor,
        "center",
        hasArabic(row.day) ? "rtl" : "ltr"
      );
    });

    // Draw crisp grid borders
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2.6;

    // Outer box
    ctx.strokeRect(tblX, tblY, tblW, totalH);

    // Vertical dividers
    ctx.beginPath();
    ctx.moveTo(xDate, tblY);
    ctx.lineTo(xDate, tblY + totalH);
    ctx.moveTo(xDay, tblY);
    ctx.lineTo(xDay, tblY + totalH);
    ctx.stroke();

    // Header bottom line
    ctx.beginPath();
    ctx.moveTo(tblX, tblY + headerH);
    ctx.lineTo(tblX + tblW, tblY + headerH);
    ctx.stroke();

    // Horizontal row borders (with double line for weekEnd)
    for (let idx = 0; idx < rows.length - 1; idx++) {
      const yLine = tblY + headerH + (idx + 1) * rowH;
      const isDouble = Boolean(doubleWeekBorders && rows[idx].isWeekEnd);
      if (isDouble) {
        // Erase subtle gap and draw double horizontal border
        ctx.fillStyle = bgColor;
        ctx.fillRect(tblX + 2, yLine - 4, tblW - 4, 8);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(tblX, yLine - 3);
        ctx.lineTo(tblX + tblW, yLine - 3);
        ctx.moveTo(tblX, yLine + 3);
        ctx.lineTo(tblX + tblW, yLine + 3);
        ctx.stroke();
      } else {
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(tblX, yLine);
        ctx.lineTo(tblX + tblW, yLine);
        ctx.stroke();
      }
    }

    const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.94);
    const jpegBytes = dataUrlToBytes(jpegDataUrl);
    return wrapJpegInPdf(jpegBytes, W, H);
  }

  global.SchedulePdfExporter = {
    generateSchedulePdf
  };
})(window);
