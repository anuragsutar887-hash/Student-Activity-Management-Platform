import crypto from 'node:crypto'
import nodemailer from 'nodemailer'

const TOKEN_TTL_MS = 30 * 60 * 1000

function getSigningSecret() {
  return (
    process.env.RESET_TOKEN_SECRET?.trim() ||
    process.env.SMTP_PASS?.trim() ||
    process.env.RESEND_API_KEY?.trim() ||
    'itvertex-portal-reset-secret-2026'
  )
}

function signResetToken(payload) {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const signature = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url')
  return `${encoded}.${signature}`
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function buildEmailContent({
  type,
  userName,
  userEmail,
  actionUrl,
  expiryTime = '30 minutes',
  platformUrl = 'https://itvertex.vercel.app',
}) {
  const safeName = escapeHtml(userName)
  const safeEmail = escapeHtml(userEmail)
  const safeUrl = escapeHtml(actionUrl)
  const safeExpiry = escapeHtml(expiryTime)
  const safePlatform = escapeHtml(platformUrl)

  if (type === 'first_setup') {
    const subject = 'Welcome to ITVERTEX — Set Your Password'
    const text = [
      `Hello ${userName},`,
      '',
      'Welcome to ITVERTEX!',
      '',
      'Your account has been successfully created. To get started, please set your password using the secure link below.',
      '',
      'Account Details',
      `- Name: ${userName}`,
      `- Email: ${userEmail}`,
      '- Platform: ITVERTEX',
      '',
      'Set Your Password',
      actionUrl,
      '',
      'For security reasons:',
      `- This link is valid for ${expiryTime} only.`,
      '- You will be required to create a new password before accessing your account.',
      '- Do not share this link with anyone.',
      '',
      'If you did not expect this account creation email, please contact our support team.',
      '',
      "We're glad to have you on ITVERTEX!",
      '',
      'Regards,',
      'ITVERTEX Team',
      platformUrl,
      'Learn. Connect. Grow.',
    ].join('\n')

    const html = `
      <div style="font-family:Arial,Helvetica,sans-serif;background:#f8fafc;padding:24px;color:#0f172a;">
        <div style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;line-height:1.6;">
          <p style="margin:0 0 16px;">Hello ${safeName},</p>
          <p style="margin:0 0 16px;">Welcome to <strong>ITVERTEX!</strong></p>
          <p style="margin:0 0 20px;">Your account has been successfully created. To get started, please set your password using the secure link below.</p>
          <p style="margin:0 0 8px;"><strong>Account Details</strong></p>
          <ul style="margin:0 0 20px;padding-left:20px;">
            <li>Name: ${safeName}</li>
            <li>Email: ${safeEmail}</li>
            <li>Platform: ITVERTEX</li>
          </ul>
          <p style="margin:0 0 12px;"><strong>Set Your Password</strong></p>
          <p style="margin:0 0 14px;">
            <a href="${safeUrl}" style="display:inline-block;background:#f5b544;color:#090b10;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:10px;">Set Your Password</a>
          </p>
          <p style="margin:0 0 20px;word-break:break-all;font-size:12px;color:#475569;">
            <a href="${safeUrl}" style="color:#b45309;">${safeUrl}</a>
          </p>
          <p style="margin:0 0 8px;">For security reasons:</p>
          <ul style="margin:0 0 20px;padding-left:20px;">
            <li>This link is valid for ${safeExpiry} only.</li>
            <li>You will be required to create a new password before accessing your account.</li>
            <li>Do not share this link with anyone.</li>
          </ul>
          <p style="margin:0 0 16px;">If you did not expect this account creation email, please contact our support team.</p>
          <p style="margin:0 0 20px;">We're glad to have you on ITVERTEX!</p>
          <p style="margin:0;">
            Regards,<br/>
            <strong>ITVERTEX Team</strong><br/>
            <a href="${safePlatform}" style="color:#b45309;text-decoration:none;">${safePlatform}</a><br/>
            <em>Learn. Connect. Grow.</em>
          </p>
        </div>
      </div>
    `
    return { subject, text, html }
  }

  const subject = 'Reset Your ITVERTEX Password'
  const text = [
    `Hello ${userName},`,
    '',
    'We received a request to reset the password associated with your ITVERTEX account.',
    '',
    'You can create a new password by clicking the button below.',
    '',
    'Reset Your Password',
    actionUrl,
    '',
    'Important Security Information:',
    `- This link expires in ${expiryTime}.`,
    '- The link can only be used once.',
    '- If you did not request a password reset, you can safely ignore this email.',
    '- Your existing password will remain unchanged unless you complete the reset process.',
    '',
    'If you need assistance, please contact our support team.',
    '',
    'Regards,',
    'ITVERTEX Team',
    platformUrl,
    'Learn. Connect. Grow.',
  ].join('\n')

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;background:#f8fafc;padding:24px;color:#0f172a;">
      <div style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;line-height:1.6;">
        <p style="margin:0 0 16px;">Hello ${safeName},</p>
        <p style="margin:0 0 16px;">We received a request to reset the password associated with your ITVERTEX account.</p>
        <p style="margin:0 0 20px;">You can create a new password by clicking the button below.</p>
        <p style="margin:0 0 12px;"><strong>Reset Your Password</strong></p>
        <p style="margin:0 0 14px;">
          <a href="${safeUrl}" style="display:inline-block;background:#f5b544;color:#090b10;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:10px;">Reset Your Password</a>
        </p>
        <p style="margin:0 0 20px;word-break:break-all;font-size:12px;color:#475569;">
          <a href="${safeUrl}" style="color:#b45309;">${safeUrl}</a>
        </p>
        <p style="margin:0 0 8px;"><strong>Important Security Information:</strong></p>
        <ul style="margin:0 0 20px;padding-left:20px;">
          <li>This link expires in ${safeExpiry}.</li>
          <li>The link can only be used once.</li>
          <li>If you did not request a password reset, you can safely ignore this email.</li>
          <li>Your existing password will remain unchanged unless you complete the reset process.</li>
        </ul>
        <p style="margin:0 0 20px;">If you need assistance, please contact our support team.</p>
        <p style="margin:0;">
          Regards,<br/>
          <strong>ITVERTEX Team</strong><br/>
          <a href="${safePlatform}" style="color:#b45309;text-decoration:none;">${safePlatform}</a><br/>
          <em>Learn. Connect. Grow.</em>
        </p>
      </div>
    </div>
  `
  return { subject, text, html }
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

  const {
    type,
    to,
    user_name: userName,
    user_email: userEmail,
    action_url: actionUrl,
    expiry_time: expiryTime = '30 minutes',
    platform_url: platformUrl = 'https://itvertex.vercel.app',
    reset_payload: resetPayload,
  } = body || {}

  const cleanTo = String(to || userEmail || '').trim().toLowerCase()
  const cleanName = String(userName || '').trim() || 'User'
  const cleanPlatformUrl = /^https?:\/\/.+/.test(String(platformUrl || '').trim())
    ? String(platformUrl).trim().replace(/\/+$/, '')
    : 'https://itvertex.vercel.app'

  if (!['first_setup', 'forgot_password'].includes(type)) {
    return res.status(400).json({ error: 'Invalid email type.' })
  }
  if (!cleanTo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo)) {
    return res.status(400).json({ error: 'Valid recipient email is required.' })
  }

  let signedToken = null
  let cleanActionUrl = String(actionUrl || '').trim()
  if (resetPayload && typeof resetPayload === 'object' && resetPayload.identifier) {
    const now = Date.now()
    const tokenPayload = {
      v: 1,
      jti: crypto.randomUUID().replaceAll('-', ''),
      purpose: type,
      role: String(resetPayload.role || 'student').toLowerCase(),
      identifier: String(resetPayload.identifier || '').trim(),
      name: String(resetPayload.name || cleanName).trim(),
      rollNo: String(resetPayload.rollNo || '').trim().toUpperCase(),
      personalEmail: String(resetPayload.personalEmail || cleanTo).trim().toLowerCase(),
      department: String(resetPayload.department || 'Information Technology').trim(),
      year: String(resetPayload.year || '2nd Year').trim(),
      designation: String(resetPayload.designation || '').trim(),
      iat: now,
      exp: now + TOKEN_TTL_MS,
    }
    signedToken = signResetToken(tokenPayload)
    cleanActionUrl = `${cleanPlatformUrl}/reset-password?token=${encodeURIComponent(signedToken)}`
  }

  if (!/^https?:\/\/.+/.test(cleanActionUrl)) {
    return res.status(400).json({ error: 'Valid reset URL is required.' })
  }

  const { subject, text, html } = buildEmailContent({
    type,
    userName: cleanName,
    userEmail: String(userEmail || cleanTo).trim().toLowerCase(),
    actionUrl: cleanActionUrl,
    expiryTime,
    platformUrl: cleanPlatformUrl,
  })

  const smtpUser = process.env.SMTP_USER?.trim()
  const smtpPass = process.env.SMTP_PASS?.trim()
  const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com'
  const smtpPort = Number(process.env.SMTP_PORT || 465)
  const smtpFrom = process.env.SMTP_FROM?.trim() || (smtpUser ? `"ITVERTEX Team" <${smtpUser}>` : '')

  if (smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      })
      const info = await transporter.sendMail({
        from: smtpFrom,
        to: cleanTo,
        subject,
        text,
        html,
      })
      return res.status(200).json({
        sent: true,
        provider: 'smtp',
        to: cleanTo,
        messageId: info.messageId,
        token: signedToken,
      })
    } catch (err) {
      return res.status(502).json({
        error: `Email delivery failed: ${err?.message || 'SMTP error'}`,
      })
    }
  }

  const resendKey = process.env.RESEND_API_KEY?.trim()
  if (resendKey) {
    try {
      const resendFrom = process.env.RESEND_FROM?.trim() || 'ITVERTEX Team <onboarding@resend.dev>'
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [cleanTo],
          subject,
          text,
          html,
        }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        return res.status(502).json({
          error: result?.message || result?.error || 'Resend email delivery failed.',
        })
      }
      return res.status(200).json({
        sent: true,
        provider: 'resend',
        to: cleanTo,
        messageId: result?.id || null,
        token: signedToken,
      })
    } catch (err) {
      return res.status(502).json({
        error: `Email delivery failed: ${err?.message || 'Resend error'}`,
      })
    }
  }

  return res.status(503).json({
    error: 'Email service is not configured on the server. Set SMTP_USER and SMTP_PASS in Vercel Environment Variables.',
  })
}
