/**
 * Pure-JS OOXML (.docx) exporter with zero external dependencies.
 * Generates a valid Microsoft Word document matching the school broadcast schedule layout:
 * - Left-aligned school name + Right-aligned embedded PNG logo
 * - Centered Arabic title
 * - RTL 3-column table (اليوم | التاريخ | القسم) with header shading and double week-separator borders
 */
(function (global) {
  "use strict";

  // Precomputed CRC32 table for ZIP archive entries
  const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[i] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function encodeUtf8(str) {
    return new TextEncoder().encode(str);
  }

  function escapeXml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function hasArabic(text) {
    return /[\u0600-\u06FF]/.test(String(text || ""));
  }

  function stripHexHash(hex, fallback) {
    const clean = String(hex || "").replace(/^#/, "").trim();
    return /^[0-9a-fA-F]{6}$/.test(clean) ? clean.toUpperCase() : fallback;
  }

  /**
   * Builds an uncompressed (STORE) ZIP Uint8Array from [{ name, data: Uint8Array }].
   */
  function buildZip(entries) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBytes = encodeUtf8(entry.name);
      const data = entry.data;
      const crc = crc32(data);
      const size = data.length;

      // Local file header (30 bytes + name)
      const local = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true); // version needed
      lv.setUint16(6, 0x0800, true); // UTF-8 flag
      lv.setUint16(8, 0, true); // compression: STORE
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      local.set(nameBytes, 30);

      localParts.push(local, data);

      // Central directory header (46 bytes + name)
      const central = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(central.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true); // UTF-8 flag
      cv.setUint16(10, 0, true); // STORE
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      central.set(nameBytes, 46);

      centralParts.push(central);
      offset += local.length + data.length;
    }

    const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0);

    // End of central directory (22 bytes)
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const totalLength = offset + centralSize + eocd.length;
    const out = new Uint8Array(totalLength);
    let pos = 0;
    for (const part of localParts) {
      out.set(part, pos);
      pos += part.length;
    }
    for (const part of centralParts) {
      out.set(part, pos);
      pos += part.length;
    }
    out.set(eocd, pos);
    return out;
  }

  function dataUrlToUint8Array(dataUrl) {
    if (!dataUrl || !dataUrl.includes(",")) return null;
    const base64 = dataUrl.split(",")[1];
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  function buildRunXml(text, opts = {}) {
    const sizeHalfPt = Math.round((opts.fontSizePt || 12) * 2);
    const color = stripHexHash(opts.color, "000000");
    const boldXml = opts.bold !== false ? "<w:b/><w:bCs/>" : "";
    const rtlXml = opts.rtl ? "<w:rtl/>" : "";
    const fontName = opts.font || "Calibri";

    return `<w:r>
      <w:rPr>
        <w:rFonts w:ascii="${fontName}" w:hAnsi="${fontName}" w:cs="Arial"/>
        ${boldXml}
        <w:color w:val="${color}"/>
        <w:sz w:val="${sizeHalfPt}"/>
        <w:szCs w:val="${sizeHalfPt}"/>
        ${rtlXml}
      </w:rPr>
      <w:t xml:space="preserve">${escapeXml(text)}</w:t>
    </w:r>`;
  }

  function buildLogoDrawingXml(relId, sizePx) {
    // 1 px at 96 DPI = 9525 EMUs
    const emu = Math.round((sizePx || 76) * 9525);
    return `<w:r>
      <w:drawing>
        <wp:inline distT="0" distB="0" distL="0" distR="0"
          xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">
          <wp:extent cx="${emu}" cy="${emu}"/>
          <wp:effectExtent l="0" t="0" r="0" b="0"/>
          <wp:docPr id="1" name="SchoolLogo"/>
          <wp:cNvGraphicFramePr>
            <a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/>
          </wp:cNvGraphicFramePr>
          <a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
            <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
              <pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
                <pic:nvPicPr>
                  <pic:cNvPr id="1" name="logo.png"/>
                  <pic:cNvPicPr/>
                </pic:nvPicPr>
                <pic:blipFill>
                  <a:blip r:embed="${relId}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/>
                  <a:stretch><a:fillRect/></a:stretch>
                </pic:blipFill>
                <pic:spPr>
                  <a:xfrm>
                    <a:off x="0" y="0"/>
                    <a:ext cx="${emu}" cy="${emu}"/>
                  </a:xfrm>
                  <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
                </pic:spPr>
              </pic:pic>
            </a:graphicData>
          </a:graphic>
        </wp:inline>
      </w:drawing>
    </w:r>`;
  }

  /**
   * Generates a .docx Blob from the current schedule state.
   */
  function generateScheduleDocx(config) {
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

    const logoBytes = dataUrlToUint8Array(logoPngDataUrl);
    const hasLogo = Boolean(logoBytes && logoBytes.length > 0);

    const headerHex = stripHexHash(headerColor, "595959");
    const pageBgHex = darkMode ? "2B2B2B" : null;
    const textHex = darkMode ? "FFFFFF" : "111827";
    const borderHex = darkMode ? "FFFFFF" : "1F2937";

    // A4 width = 11906 twips; margins left=850 right=850 => usable width = 10206 twips
    const usableTwips = 10206;
    const tblTwips = Math.round((usableTwips * Math.min(100, Math.max(55, Number(tableWidthPercent) || 78))) / 100);
    const colDayW = Math.round(tblTwips * 0.24);
    const colDateW = Math.round(tblTwips * 0.26);
    const colDeptW = tblTwips - colDayW - colDateW;

    const cellPadY = rowDensity === "compact" ? 28 : rowDensity === "relaxed" ? 80 : 48;

    // Header bar table (Left: schoolName, Right: logo)
    const headerTableXml = `<w:tbl>
      <w:tblPr>
        <w:tblW w:w="${usableTwips}" w:type="dxa"/>
        <w:tblBorders>
          <w:top w:val="none" w:sz="0" w:space="0" w:color="auto"/>
          <w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/>
          <w:bottom w:val="none" w:sz="0" w:space="0" w:color="auto"/>
          <w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/>
          <w:insideH w:val="none" w:sz="0" w:space="0" w:color="auto"/>
          <w:insideV w:val="none" w:sz="0" w:space="0" w:color="auto"/>
        </w:tblBorders>
      </w:tblPr>
      <w:tblGrid>
        <w:gridCol w:w="${usableTwips - 1800}"/>
        <w:gridCol w:w="1800"/>
      </w:tblGrid>
      <w:tr>
        <w:tc>
          <w:tcPr>
            <w:tcW w:w="${usableTwips - 1800}" w:type="dxa"/>
            <w:vAlign w:val="top"/>
          </w:tcPr>
          <w:p>
            <w:pPr><w:jc w:val="left"/><w:spacing w:before="0" w:after="0"/></w:pPr>
            ${buildRunXml(schoolName, { fontSizePt: 14, color: textHex, bold: true, rtl: hasArabic(schoolName) })}
          </w:p>
        </w:tc>
        <w:tc>
          <w:tcPr>
            <w:tcW w:w="1800" w:type="dxa"/>
            <w:vAlign w:val="top"/>
            ${hasLogo ? '<w:shd w:val="clear" w:color="auto" w:fill="FFFFFF"/>' : ""}
          </w:tcPr>
          <w:p>
            <w:pPr><w:jc w:val="right"/><w:spacing w:before="0" w:after="0"/></w:pPr>
            ${hasLogo ? buildLogoDrawingXml("rId1", 76) : buildRunXml("", { fontSizePt: 10, color: textHex })}
          </w:p>
        </w:tc>
      </w:tr>
    </w:tbl>`;

    // Title paragraph
    const titleXml = `<w:p>
      <w:pPr>
        <w:bidi/>
        <w:jc w:val="center"/>
        <w:spacing w:before="100" w:after="160"/>
      </w:pPr>
      ${buildRunXml(docTitle, { fontSizePt: 18, color: textHex, bold: true, rtl: true })}
    </w:p>`;

    function makeCellXml(text, widthTwips, opts = {}) {
      const fillXml = opts.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${opts.fill}"/>` : "";
      const bottomVal = opts.doubleBottom ? "double" : "single";
      const bottomSz = opts.doubleBottom ? "6" : "8";
      const rtlRun = opts.forceRtl !== undefined ? opts.forceRtl : hasArabic(text);

      return `<w:tc>
        <w:tcPr>
          <w:tcW w:w="${widthTwips}" w:type="dxa"/>
          <w:tcBorders>
            <w:top w:val="single" w:sz="8" w:space="0" w:color="${borderHex}"/>
            <w:left w:val="single" w:sz="8" w:space="0" w:color="${borderHex}"/>
            <w:bottom w:val="${bottomVal}" w:sz="${bottomSz}" w:space="0" w:color="${borderHex}"/>
            <w:right w:val="single" w:sz="8" w:space="0" w:color="${borderHex}"/>
          </w:tcBorders>
          ${fillXml}
          <w:tcMar>
            <w:top w:w="${opts.padY ?? cellPadY}" w:type="dxa"/>
            <w:bottom w:w="${opts.padY ?? cellPadY}" w:type="dxa"/>
            <w:left w:w="100" w:type="dxa"/>
            <w:right w:w="100" w:type="dxa"/>
          </w:tcMar>
          <w:vAlign w:val="center"/>
        </w:tcPr>
        <w:p>
          <w:pPr>
            ${rtlRun ? "<w:bidi/>" : ""}
            <w:jc w:val="center"/>
            <w:spacing w:before="0" w:after="0"/>
          </w:pPr>
          ${buildRunXml(text, {
            fontSizePt: opts.fontSizePt || fontSizePt,
            color: opts.color || textHex,
            bold: true,
            rtl: rtlRun
          })}
        </w:p>
      </w:tc>`;
    }

    // Header Row (RTL order in Word with bidiVisual: col 0 = اليوم, col 1 = التاريخ, col 2 = القسم)
    const headerRowXml = `<w:tr>
      <w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>
      ${makeCellXml("اليوم", colDayW, { fill: headerHex, color: "FFFFFF", fontSizePt: Number(fontSizePt) + 1, padY: cellPadY + 15, forceRtl: true })}
      ${makeCellXml("التاريخ", colDateW, { fill: headerHex, color: "FFFFFF", fontSizePt: Number(fontSizePt) + 1, padY: cellPadY + 15, forceRtl: true })}
      ${makeCellXml("القسم", colDeptW, { fill: headerHex, color: "FFFFFF", fontSizePt: Number(fontSizePt) + 1, padY: cellPadY + 15, forceRtl: true })}
    </w:tr>`;

    // Data Rows
    const dataRowsXml = rows.map((row, idx) => {
      const isLast = idx === rows.length - 1;
      const doubleBottom = Boolean(doubleWeekBorders && row.isWeekEnd && !isLast);
      return `<w:tr>
        <w:trPr><w:cantSplit/></w:trPr>
        ${makeCellXml(row.day || "", colDayW, { doubleBottom, forceRtl: hasArabic(row.day) })}
        ${makeCellXml(row.date || "", colDateW, { doubleBottom, forceRtl: false })}
        ${makeCellXml(row.department || "", colDeptW, { doubleBottom })}
      </w:tr>`;
    }).join("\n");

    const scheduleTableXml = `<w:tbl>
      <w:tblPr>
        <w:tblW w:w="${tblTwips}" w:type="dxa"/>
        <w:jc w:val="center"/>
        <w:bidiVisual/>
        <w:tblBorders>
          <w:top w:val="single" w:sz="8" w:space="0" w:color="${borderHex}"/>
          <w:left w:val="single" w:sz="8" w:space="0" w:color="${borderHex}"/>
          <w:bottom w:val="single" w:sz="8" w:space="0" w:color="${borderHex}"/>
          <w:right w:val="single" w:sz="8" w:space="0" w:color="${borderHex}"/>
          <w:insideH w:val="single" w:sz="8" w:space="0" w:color="${borderHex}"/>
          <w:insideV w:val="single" w:sz="8" w:space="0" w:color="${borderHex}"/>
        </w:tblBorders>
      </w:tblPr>
      <w:tblGrid>
        <w:gridCol w:w="${colDayW}"/>
        <w:gridCol w:w="${colDateW}"/>
        <w:gridCol w:w="${colDeptW}"/>
      </w:tblGrid>
      ${headerRowXml}
      ${dataRowsXml}
    </w:tbl>`;

    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document
  xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
  xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
  xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
  ${pageBgHex ? `<w:background w:color="${pageBgHex}"/>` : ""}
  <w:body>
    ${headerTableXml}
    ${titleXml}
    ${scheduleTableXml}
    <w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p>
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="680" w:right="850" w:bottom="680" w:left="850" w:header="400" w:footer="400" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.settings+xml"/>
</Types>`;

    const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

    const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId0" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>
  ${hasLogo ? '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/logo.png"/>' : ""}
</Relationships>`;

    const settingsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  ${pageBgHex ? "<w:displayBackgroundShape/>" : ""}
  <w:compat>
    <w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/>
  </w:compat>
</w:settings>`;

    const zipEntries = [
      { name: "[Content_Types].xml", data: encodeUtf8(contentTypesXml) },
      { name: "_rels/.rels", data: encodeUtf8(rootRelsXml) },
      { name: "word/_rels/document.xml.rels", data: encodeUtf8(docRelsXml) },
      { name: "word/settings.xml", data: encodeUtf8(settingsXml) },
      { name: "word/document.xml", data: encodeUtf8(documentXml) }
    ];

    if (hasLogo) {
      zipEntries.push({ name: "word/media/logo.png", data: logoBytes });
    }

    const zipBytes = buildZip(zipEntries);
    return new Blob([zipBytes], {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    });
  }

  global.ScheduleDocxExporter = {
    generateScheduleDocx
  };
})(window);
