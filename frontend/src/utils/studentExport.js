function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function downloadBlob(filename, content, mimeType) {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function getStudentFilePrefix(student) {
  const raw = String(student?.prn || student?.roll_no || 'student').trim().toLowerCase()
  return raw.replace(/[^a-z0-9_-]+/g, '-') || 'student'
}

function buildStudentRows(activities = []) {
  return activities.map((a) => [
    a.name || '',
    a.category || '',
    a.level || '',
    a.date || '',
    a.organizer || '',
    a.achievement || '',
    a.status || '',
    a.certificate || '',
  ])
}

const COLUMNS = ['Activity Title', 'Category', 'Level', 'Date', 'Organizer', 'Achievement', 'Status', 'Certificate']

export function exportStudentActivitiesCsv(student, activities = []) {
  const rows = buildStudentRows(activities)
  const csv = [COLUMNS, ...rows]
    .map((row) => row.map((cell) => `"${String(cell ?? '').replaceAll('"', '""')}"`).join(','))
    .join('\n')
  downloadBlob(`${getStudentFilePrefix(student)}-activities.csv`, csv, 'text/csv;charset=utf-8')
}

function formatStudentIdMeta(student, separator = ' | ') {
  const prn = String(student?.prn || '').trim()
  const roll = String(student?.roll_no || '').trim()
  const parts = [`PRN: ${escapeHtml(prn || '—')}`]
  if (roll && roll.toUpperCase() !== prn.toUpperCase()) {
    parts.push(`Roll No: ${escapeHtml(roll)}`)
  }
  parts.push(escapeHtml(student?.department || 'Information Technology'))
  return parts.join(separator)
}

export function exportStudentActivitiesExcel(student, activities = []) {
  const rows = buildStudentRows(activities)
  const tableRows = [COLUMNS, ...rows]
    .map(
      (row, idx) =>
        `<tr style="${idx === 0 ? 'background:#1e293b;color:#fff;font-weight:bold;' : 'border-bottom:1px solid #e2e8f0;'}">${row
          .map((cell) => `<td style="padding:6px 10px;">${escapeHtml(cell)}</td>`)
          .join('')}</tr>`
    )
    .join('')

  const html = `<html><meta charset="utf-8"><body>
    <h2>${escapeHtml(student?.name || 'Student')} — Activities Report</h2>
    <p>${formatStudentIdMeta(student, ' | ')}</p>
    <table>${tableRows}</table>
  </body></html>`

  downloadBlob(`${getStudentFilePrefix(student)}-activities.xls`, html, 'application/vnd.ms-excel')
}

export function exportStudentActivitiesPdf(student, activities = []) {
  const rows = buildStudentRows(activities)
  const bodyRows = rows.length
    ? rows
        .map(
          (row) =>
            `<tr>${row.map((cell) => `<td style="padding:8px;border-bottom:1px solid #e2e8f0;">${escapeHtml(cell || '—')}</td>`).join('')}</tr>`
        )
        .join('')
    : `<tr><td colspan="${COLUMNS.length}" style="padding:16px;text-align:center;color:#64748b;">No activities recorded.</td></tr>`

  const html = `<!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <title>${escapeHtml(student?.name || 'Student')} — Activities Report</title>
      <style>
        body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; padding: 24px; }
        h1 { margin: 0 0 6px; font-size: 20px; }
        p { margin: 0 0 18px; color: #475569; font-size: 13px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        th { background: #0f172a; color: #ffffff; text-align: left; padding: 8px; }
      </style>
    </head>
    <body>
      <h1>${escapeHtml(student?.name || 'Student')} — My Activities (${activities.length})</h1>
      <p>${formatStudentIdMeta(student, ' &bull; ')}</p>
      <table>
        <thead><tr>${COLUMNS.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>
        <tbody>${bodyRows}</tbody>
      </table>
      <script>window.onload = function () { window.focus(); window.print(); };</script>
    </body>
  </html>`

  const printWindow = window.open('', '_blank', 'noopener,noreferrer')
  if (printWindow) {
    printWindow.document.open()
    printWindow.document.write(html)
    printWindow.document.close()
    return true
  }
  downloadBlob(`${getStudentFilePrefix(student)}-activities.html`, html, 'text/html;charset=utf-8')
  return false
}
