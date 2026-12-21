export const ARABIC_DAYS = [
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت"
];

export const MONTH_NAMES = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر"
];

export const DEFAULT_DEPARTMENTS = [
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

export function generateMonthRows(year, month, opts = {}) {
  const { includePrevWeek = true, includeNextWeek = false, padDates = false } = opts;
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

export function buildInitialDec2026Rows() {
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

export function autoAssignDepartments(rows, departments, fixSunMon) {
  const rotating = departments.filter((d) => {
    const clean = d.trim();
    if (!clean) return false;
    if (/إجازة|عطلة/i.test(clean)) return false;
    if (fixSunMon && (clean === "لغة عربية" || clean === "English")) return false;
    return true;
  });

  const pool = rotating.length > 0 ? rotating : ["Science", "Ict", "رياضيات"];
  let rotIdx = 0;

  return rows.map((row) => {
    const day = (row.day || "").trim();
    let department = "";
    if (fixSunMon && day === "الأحد") {
      department = "لغة عربية";
    } else if (fixSunMon && (day === "الإثنين" || day === "الاثنين")) {
      department = "English";
    } else {
      department = pool[rotIdx % pool.length];
      rotIdx++;
    }
    return { ...row, department };
  });
}

function drawArcText(ctx, text, cx, cy, radius, startAngle, endAngle) {
  const chars = Array.from(text);
  if (chars.length === 0) return;
  const step = chars.length > 1 ? (endAngle - startAngle) / (chars.length - 1) : 0;

  ctx.save();
  for (let i = 0; i < chars.length; i++) {
    const angle = startAngle + step * i;
    ctx.save();
    ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

export function createDefaultLogoPng() {
  const size = 320;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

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

  ctx.beginPath();
  ctx.arc(cx, cy, 102, 0, Math.PI * 2);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = "#e0a928";
  ctx.stroke();

  ctx.fillStyle = "#eab308";
  ctx.beginPath();
  ctx.arc(cx - 122, cy, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + 122, cy, 6.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1e2952";
  ctx.font = "900 19px 'Arial Black', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  drawArcText(ctx, "SALLAM PRIVATE SCHOOL", cx, cy, 122, -Math.PI * 0.86, -Math.PI * 0.14);

  ctx.fillStyle = "#1e2952";
  ctx.font = "800 17px 'Cairo', Tahoma, Arial, sans-serif";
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

  ctx.fillStyle = "#fef08a";
  ctx.fillRect(cx - 56, cy - 28, 112, 62);
  ctx.strokeStyle = "#b45309";
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 56, cy - 28, 112, 62);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(cx - 51, cy - 24, 49, 53);
  ctx.fillRect(cx + 2, cy - 24, 49, 53);
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 1;
  ctx.strokeRect(cx - 51, cy - 24, 49, 53);
  ctx.strokeRect(cx + 2, cy - 24, 49, 53);

  ctx.beginPath();
  ctx.moveTo(cx, cy - 26);
  ctx.lineTo(cx, cy + 32);
  ctx.strokeStyle = "#78350f";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#1e2952";
  ctx.font = "800 8.5px Arial, sans-serif";
  ctx.fillText("EDUCATION", cx - 26, cy - 9);
  ctx.fillText("IS", cx - 26, cy + 3);
  ctx.fillText("LIFE", cx - 26, cy + 15);

  ctx.font = "800 11px 'Cairo', Tahoma, Arial, sans-serif";
  ctx.fillText("التعليم", cx + 26, cy - 10);
  ctx.fillText("منهج", cx + 26, cy + 3);
  ctx.fillText("حياة", cx + 26, cy + 16);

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

export function convertImageFileToPngDataUrl(file) {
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
