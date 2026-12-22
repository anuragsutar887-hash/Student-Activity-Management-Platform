import crypto from 'node:crypto'

function getSigningSecret() {
  return (
    process.env.RESET_TOKEN_SECRET?.trim() ||
    process.env.SMTP_PASS?.trim() ||
    process.env.RESEND_API_KEY?.trim() ||
    'itvertex-portal-reset-secret-2026'
  )
}

function getResetStore() {
  if (!globalThis.__itvertexResetStore) {
    globalThis.__itvertexResetStore = {
      usedJtis: new Set(),
      completedCredentials: new Map(),
    }
  }
  return globalThis.__itvertexResetStore
}

function sha256(value) {
  return crypto.createHash('sha256').update(String(value || '')).digest('hex')
}

function verifySignedToken(token) {
  const cleanToken = String(token || '').trim()
  if (!cleanToken) {
    throw new Error('Invalid or missing reset token.')
  }

  const parts = cleanToken.split('.')
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new Error('Invalid password reset link.')
  }

  const [encoded, signature] = parts
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url')

  const sigBuf = Buffer.from(signature, 'utf8')
  const expectedBuf = Buffer.from(expectedSig, 'utf8')
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    throw new Error('Invalid password reset link.')
  }

  let payload
  try {
    payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'))
  } catch {
    throw new Error('Invalid password reset link.')
  }

  if (!payload || !payload.identifier || !payload.exp) {
    throw new Error('Invalid password reset link.')
  }
  if (Date.now() > Number(payload.exp)) {
    throw new Error('This password reset link has expired.')
  }

  const store = getResetStore()
  if (payload.jti && store.usedJtis.has(payload.jti)) {
    throw new Error('This password reset link has already been used.')
  }

  return {
    token: cleanToken,
    jti: payload.jti || '',
    purpose: payload.purpose || 'first_setup',
    role: String(payload.role || 'student').toLowerCase(),
    identifier: String(payload.identifier),
    name: String(payload.name || ''),
    rollNo: String(payload.rollNo || ''),
    personalEmail: String(payload.personalEmail || ''),
    department: String(payload.department || 'Information Technology'),
    year: String(payload.year || '2nd Year'),
    designation: String(payload.designation || ''),
    createdAt: Number(payload.iat || 0),
    expiresAt: Number(payload.exp),
    used: false,
  }
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed.' })
  }

  let body = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' })
    }
  }

  const { action, token, newPassword, role, identifier, password } = body || {}
  const store = getResetStore()

  if (action === 'verify') {
    try {
      const record = verifySignedToken(token)
      return res.status(200).json({ valid: true, record })
    } catch (err) {
      return res.status(400).json({ valid: false, error: err?.message || 'Invalid password reset link.' })
    }
  }

  if (action === 'complete') {
    try {
      const record = verifySignedToken(token)
      const cleanPass = String(newPassword || '')
      if (cleanPass.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters.' })
      }

      if (record.jti) {
        if (store.usedJtis.size > 5000) {
          store.usedJtis.clear()
        }
        store.usedJtis.add(record.jti)
      }

      const credKey = `${record.role}:${record.identifier.toLowerCase()}`
      store.completedCredentials.set(credKey, {
        record,
        passwordHash: sha256(cleanPass),
        updatedAt: Date.now(),
      })

      return res.status(200).json({
        completed: true,
        record: { ...record, used: true },
      })
    } catch (err) {
      return res.status(400).json({ error: err?.message || 'Could not complete password reset.' })
    }
  }

  if (action === 'verify-credential') {
    const cleanRole = String(role || 'student').toLowerCase()
    const cleanId = String(identifier || '').trim().toLowerCase()
    const cleanPass = String(password || '')
    if (!cleanId || !cleanPass) {
      return res.status(200).json({ matched: false })
    }
    const entry = store.completedCredentials.get(`${cleanRole}:${cleanId}`)
    if (entry && entry.passwordHash === sha256(cleanPass)) {
      return res.status(200).json({ matched: true, record: entry.record })
    }
    return res.status(200).json({ matched: false })
  }

  return res.status(400).json({ error: 'Invalid action.' })
}
