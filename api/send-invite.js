// Vercel serverless function. Set RESEND_API_KEY (and optionally RESEND_FROM) in the Vercel project settings.
// Note: the default onboarding@resend.dev sender only delivers to your own Resend account email until a domain is verified.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.RESEND_API_KEY) return res.status(500).json({ error: 'RESEND_API_KEY is not set' });
  const { to, subject, text } = req.body || {};
  if (!to || !subject || !text) return res.status(400).json({ error: 'to, subject and text are required' });
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.RESEND_FROM || 'ExpiryGuard <onboarding@resend.dev>', to: [to], subject, text })
  });
  res.status(r.ok ? 200 : 502).json(await r.json());
}
