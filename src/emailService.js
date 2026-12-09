// Sends the invite through the serverless function in /api/send-invite.js (Resend).
// Without a server (npm run dev) it returns a preview so the admin can still see the message.
export async function sendInviteEmail({ name, email, password, role }) {
  const subject = 'Your ExpiryGuard account';
  const body = `Hi ${name},\n\nAn administrator created an ExpiryGuard account for you (role: ${role}).\n\nSign in at ${location.origin}\nEmail: ${email}\nTemporary password: ${password}\n\nPlease keep this password private.`;
  try {
    const r = await fetch('/api/send-invite', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: email, subject, text: body }) });
    if (r.ok && r.headers.get('content-type')?.includes('json')) return { sent: true };
  } catch { /* no server available */ }
  return { sent: false, preview: { to: email, subject, body } };
}
