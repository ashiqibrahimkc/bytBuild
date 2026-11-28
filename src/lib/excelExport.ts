/**
 * Zero-dependency Excel Spreadsheet (.xls / XML) export utility.
 * Generates Excel-compliant spreadsheets with formatted styling,
 * auto-detected numeric formatting, company header, and totals.
 */

export interface ExcelExportOptions {
  fileName: string;
  sheetName?: string;
  companyName?: string;
  reportTitle: string;
  reportSubtitle?: string;
  summaryCards?: { label: string; value: string | number; color?: string }[];
  columns: {
    header: string;
    align?: "left" | "right" | "center";
    isNumeric?: boolean;
    width?: number;
  }[];
  rows: (string | number | undefined | null)[][];
  totalsRow?: (string | number | undefined | null)[];
}

export function exportToExcel({
  fileName,
  sheetName = "Report",
  companyName = "MK BUILDERS",
  reportTitle,
  reportSubtitle,
  summaryCards = [],
  columns,
  rows,
  totalsRow,
}: ExcelExportOptions): void {
  const sanitize = (val: string | number | undefined | null): string => {
    if (val === undefined || val === null) return "";
    return String(val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  const colCount = Math.max(columns.length, 4);

  // Generate HTML table structure formatted for Microsoft Excel
  let html = `
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>${sanitize(sheetName)}</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; }
    .company-header { font-size: 16pt; font-weight: bold; color: #0f172a; }
    .report-title { font-size: 13pt; font-weight: bold; color: #1e293b; }
    .report-subtitle { font-size: 9.5pt; color: #64748b; }
    .summary-card-label { font-size: 8.5pt; color: #64748b; font-weight: bold; text-transform: uppercase; }
    .summary-card-val { font-size: 12pt; font-weight: bold; color: #0f172a; }
    .th-header { background-color: #0f172a; color: #ffffff; font-weight: bold; font-size: 10pt; border: 1px solid #334155; padding: 6px 10px; }
    .td-cell { font-size: 9.5pt; border: 1px solid #e2e8f0; padding: 5px 8px; }
    .td-even { background-color: #f8fafc; }
    .td-total { font-size: 10pt; font-weight: bold; background-color: #f1f5f9; border-top: 2px solid #0f172a; border-bottom: 2px solid #0f172a; padding: 6px 8px; }
    .align-left { text-align: left; }
    .align-center { text-align: center; }
    .align-right { text-align: right; }
    .num-cell { mso-number-format: "\\#\\,\\#\\#0\\.00"; text-align: right; }
    .date-cell { mso-number-format: "yyyy\\-mm\\-dd"; text-align: center; }
  </style>
</head>
<body>
  <table>
    <!-- Company & Report Header -->
    <tr>
      <td colspan="${colCount}" class="company-header">${sanitize(companyName)}</td>
    </tr>
    <tr>
      <td colspan="${colCount}" class="report-title">${sanitize(reportTitle)}</td>
    </tr>
    ${
      reportSubtitle
        ? `<tr><td colspan="${colCount}" class="report-subtitle">${sanitize(reportSubtitle)}</td></tr>`
        : ""
    }
    <tr><td colspan="${colCount}"></td></tr>
`;

  // Summary Cards block if present
  if (summaryCards.length > 0) {
    html += `<tr>`;
    summaryCards.forEach((c) => {
      html += `<td class="summary-card-label" style="border: 1px solid #cbd5e1; background: #f8fafc;">${sanitize(c.label)}</td>`;
    });
    html += `</tr><tr>`;
    summaryCards.forEach((c) => {
      html += `<td class="summary-card-val" style="border: 1px solid #cbd5e1;">${sanitize(c.value)}</td>`;
    });
    html += `</tr><tr><td colspan="${colCount}"></td></tr>`;
  }

  // Column Headers
  html += `<tr>`;
  columns.forEach((col) => {
    const alignClass =
      col.align === "right" || col.isNumeric
        ? "align-right"
        : col.align === "center"
        ? "align-center"
        : "align-left";
    html += `<th class="th-header ${alignClass}">${sanitize(col.header)}</th>`;
  });
  html += `</tr>`;

  // Data Rows
  rows.forEach((row, rowIdx) => {
    const bgClass = rowIdx % 2 === 1 ? "td-even" : "";
    html += `<tr>`;
    columns.forEach((col, colIdx) => {
      const val = row[colIdx];
      const isNum = col.isNumeric || typeof val === "number";
      const alignClass =
        col.align === "right" || isNum
          ? "align-right num-cell"
          : col.align === "center"
          ? "align-center"
          : "align-left";
      html += `<td class="td-cell ${bgClass} ${alignClass}">${sanitize(val)}</td>`;
    });
    html += `</tr>`;
  });

  // Totals Row if provided
  if (totalsRow && totalsRow.length > 0) {
    html += `<tr>`;
    columns.forEach((col, colIdx) => {
      const val = totalsRow[colIdx];
      const alignClass =
        col.align === "right" || col.isNumeric ? "align-right" : col.align === "center" ? "align-center" : "align-left";
      html += `<td class="td-total ${alignClass}">${sanitize(val)}</td>`;
    });
    html += `</tr>`;
  }

  html += `
  </table>
</body>
</html>
`;

  // Trigger download as .xls
  const blob = new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const safeName = fileName.endsWith(".xls") ? fileName : `${fileName}.xls`;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
