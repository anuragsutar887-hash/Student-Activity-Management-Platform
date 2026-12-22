import * as pdfjsLib from 'pdfjs-dist'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc

const SESSION_PATTERN = /^(19|20)\d{2}[-/]\d{2,4}$/
const DATE_PATTERN = /^\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}$/
const YEAR_PATTERN = /^(19|20)\d{2}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const HEADER_NOISE_WORDS = new Set([
  'PRN',
  'NO',
  'NUM',
  'NUMBER',
  'SR',
  'SRNO',
  'SNO',
  'SL',
  'ROLL',
  'ROLLNO',
  'NAME',
  'STUDENT',
  'STUDENTS',
  'FULL',
  'FULLNAME',
  'STUDENTNAME',
  'SIGNATURE',
  'SIGN',
  'PAGE',
  'TOTAL',
  'BATCH',
  'CLASS',
  'DIV',
  'DIVISION',
  'YEAR',
  'ACADEMIC',
  'SESSION',
  'DEPARTMENT',
  'DEPT',
  'INFORMATION',
  'TECHNOLOGY',
  'ENGINEERING',
  'COLLEGE',
  'INSTITUTE',
  'UNIVERSITY',
  'LIST',
  'REPORT',
  'HOD',
  'PRINCIPAL',
  'COORDINATOR',
  'FACULTY',
  'STAFF',
  'DATE',
  'EMAIL',
  'MOBILE',
  'PHONE',
  'CONTACT',
  'PASSWORD',
  'STATUS',
  'REMARKS',
  'GENDER',
  'SEM',
  'SEMESTER',
  'FY',
  'SY',
  'TY',
  'BE',
  'BTECH',
])

const NOISE_PHRASES = [
  'student name',
  'full name',
  'prn number',
  'prn no',
  'roll no',
  'roll number',
  'sr no',
  'serial no',
  'department of',
  'academic year',
  'academic session',
  'information technology',
  'page ',
  'signature of',
  'batch list',
  'student list',
  'class list',
  'total students',
]

function isHeaderNoiseName(name) {
  const clean = name.trim().toLowerCase()
  if (!clean) return true
  if (NOISE_PHRASES.some((phrase) => clean === phrase || clean.startsWith(phrase))) {
    const words = clean.split(/\s+/).filter(Boolean)
    if (words.length <= 4) return true
  }
  const tokens = clean
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
  if (!tokens.length) return true
  return tokens.every((t) => HEADER_NOISE_WORDS.has(t.toUpperCase()))
}

/**
 * Scores a token as a PRN candidate. Returns 0 if not a valid PRN.
 */
function scorePrnCandidate(rawToken) {
  const token = String(rawToken || '')
    .trim()
    .replace(/^(prn|id|reg|uid)[:#.-]*/i, '')
    .replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '')
    .toUpperCase()

  if (!token || token.length < 4 || token.length > 25) return 0
  if (!/^[A-Z0-9_-]+$/.test(token)) return 0
  if (!/\d/.test(token)) return 0
  if (SESSION_PATTERN.test(token) || DATE_PATTERN.test(token) || YEAR_PATTERN.test(token)) return 0
  if (EMAIL_PATTERN.test(rawToken)) return 0

  const hasLetters = /[A-Z]/.test(token)
  const isPureDigits = /^\d+$/.test(token)

  if (isPureDigits) {
    // Exclude serial numbers (1-5 digits)
    if (token.length < 6 || token.length > 16) return 0
    return 40 + token.length
  }

  // Alphanumeric PRNs (e.g., IT25OB1016, PRN2024IT001, BT24IT001, 24IT1001)
  if (hasLetters) {
    // Short roll-like codes (e.g., C1, A60, B05) get a lower score than real PRNs
    if (/^[A-Z]{1,2}\d{1,3}$/.test(token)) return 15
    if (token.length >= 6) return 100 + token.length
    return 50 + token.length
  }

  return 0
}

function normalizeNameCase(name) {
  const trimmed = name.replace(/\s+/g, ' ').trim()
  if (!trimmed) return ''
  const letters = trimmed.replace(/[^A-Za-z]/g, '')
  // Convert pure ALL-CAPS names (e.g. "SUTAR ANURAG") to Title Case for readability
  if (letters.length > 2 && letters === letters.toUpperCase()) {
    return trimmed
      .toLowerCase()
      .replace(/(^|[\s.'-])([a-z])/g, (_, sep, ch) => `${sep}${ch.toUpperCase()}`)
  }
  return trimmed
}

function cleanNameFromTokens(tokens) {
  const cleaned = tokens
    .map((t) => t.trim())
    .filter(Boolean)
    .filter((t) => !EMAIL_PATTERN.test(t))
    .filter((t) => !/^(sr\.?|no\.?|prn|roll|div\.?|fy|sy|ty|be|b\.?tech|it|cs|entc|mech|civil|active|inactive|verified|pending)$/i.test(t))
    .filter((t) => !/^\d{1,4}\.?$/.test(t)) // drop serial numbers like "1", "12.", "60"
    .filter((t) => !/^\d{10,12}$/.test(t)) // drop phone numbers
    .filter((t) => !DATE_PATTERN.test(t) && !SESSION_PATTERN.test(t))
    .filter((t) => !/^[A-Z]{1,2}\d{1,3}$/i.test(t)) // drop short roll numbers like C60, A12
    .map((t) => t.replace(/^[^A-Za-z]+|[^A-Za-z.']+$/g, ''))
    .filter((t) => /[A-Za-z]/.test(t))

  const joined = cleaned.join(' ').replace(/\s+/g, ' ').trim()
  if (joined.length < 2) return ''
  if (isHeaderNoiseName(joined)) return ''
  return normalizeNameCase(joined)
}

/**
 * Parses a single text line into { prn, name, roll_no } or null.
 */
function parseStudentLine(rawLine) {
  const line = String(rawLine || '')
    .replace(/\u00a0/g, ' ')
    .replace(/[\t|,;]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!line || line.length < 5) return null

  const rawTokens = line.split(' ').filter(Boolean)
  let bestIdx = -1
  let bestScore = 0
  let bestPrn = ''

  rawTokens.forEach((tok, idx) => {
    // Handle attached labels like "PRN:IT25OB1016"
    const normalized = tok
      .replace(/^(prn|id|reg|uid)[:#.-]*/i, '')
      .replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '')
      .toUpperCase()
    const score = scorePrnCandidate(tok)
    if (score > bestScore && score >= 40) {
      bestScore = score
      bestIdx = idx
      bestPrn = normalized
    }
  })

  if (bestIdx === -1 || !bestPrn) return null

  // Optional short roll code on the same line (different token from PRN)
  let detectedRoll = ''
  rawTokens.forEach((tok, idx) => {
    if (idx === bestIdx || detectedRoll) return
    const clean = tok.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
    if (/^[A-Z]{1,2}\d{1,3}$/.test(clean)) {
      detectedRoll = clean
    }
  })

  // Extract remaining tokens for name (strip leading/trailing " - ", ":", etc.)
  const remainingTokens = rawTokens
    .filter((_, idx) => idx !== bestIdx)
    .map((t) => t.replace(/^[:#-]+|[:#-]+$/g, ''))
    .filter(Boolean)

  const name = cleanNameFromTokens(remainingTokens)
  if (!name) return null

  return {
    name,
    prn: bestPrn,
    roll_no: detectedRoll || bestPrn,
  }
}

/**
 * Fallback parser for vertical/multi-line PDFs where PRN and Name appear on consecutive lines.
 */
function parseVerticalFallback(lines) {
  const results = []
  const seen = new Set()

  for (let i = 0; i < lines.length; i += 1) {
    const line = String(lines[i] || '').trim()
    const tokens = line.split(/\s+/).filter(Boolean)
    if (tokens.length === 1) {
      const candidate = tokens[0]
        .replace(/^(prn|id|reg|uid)[:#.-]*/i, '')
        .replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '')
        .toUpperCase()
      if (scorePrnCandidate(candidate) >= 40 && !seen.has(candidate)) {
        const nextLine = String(lines[i + 1] || '').trim()
        const prevLine = String(lines[i - 1] || '').trim()
        const nextName =
          nextLine && scorePrnCandidate(nextLine.split(/\s+/)[0]) < 40
            ? cleanNameFromTokens(nextLine.split(/\s+/))
            : ''
        const prevName =
          prevLine && scorePrnCandidate(prevLine.split(/\s+/)[0]) < 40
            ? cleanNameFromTokens(prevLine.split(/\s+/))
            : ''
        const chosenName = nextName || prevName
        if (chosenName) {
          seen.add(candidate)
          results.push({ name: chosenName, prn: candidate, roll_no: candidate })
          if (nextName) i += 1
        }
      }
    }
  }
  return results
}

/**
 * Extracts student rows ({ name, prn, roll_no }) from raw multi-line text / CSV / pasted rows.
 */
export function parseStudentText(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  const parsed = []
  const seen = new Set()

  for (const line of lines) {
    const row = parseStudentLine(line)
    if (!row) continue
    const key = row.prn.toUpperCase()
    if (seen.has(key)) continue
    seen.add(key)
    parsed.push(row)
  }

  if (parsed.length === 0) {
    return parseVerticalFallback(lines)
  }

  return parsed
}

/**
 * Groups pdf.js textContent items into visual lines by Y-coordinate, ordered top-to-bottom and left-to-right.
 */
function groupItemsIntoLines(items) {
  const rows = []
  const Y_TOLERANCE = 4

  for (const item of items) {
    const str = String(item?.str || '').trim()
    if (!str) continue
    const x = Number(item.transform?.[4] ?? 0)
    const y = Number(item.transform?.[5] ?? 0)

    let targetRow = rows.find((r) => Math.abs(r.y - y) <= Y_TOLERANCE)
    if (!targetRow) {
      targetRow = { y, cells: [] }
      rows.push(targetRow)
    }
    targetRow.cells.push({ x, str })
  }

  rows.sort((a, b) => b.y - a.y)
  return rows.map((row) =>
    row.cells
      .sort((a, b) => a.x - b.x)
      .map((cell) => cell.str)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
  )
}

/**
 * Reads a File (PDF) in the browser and extracts detected student accounts ({ name, prn, roll_no }).
 */
export async function parseStudentsFromPdf(file) {
  if (!file) throw new Error('Please choose a PDF file.')
  const arrayBuffer = await file.arrayBuffer()
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) })
  const pdf = await loadingTask.promise

  const allLines = []
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum)
    const content = await page.getTextContent()
    const lines = groupItemsIntoLines(content.items || [])
    allLines.push(...lines)
  }

  const rawText = allLines.join('\n')
  const students = parseStudentText(rawText)

  return {
    students,
    pageCount: pdf.numPages,
    lineCount: allLines.length,
    rawPreview: allLines.slice(0, 12).join('\n'),
  }
}
