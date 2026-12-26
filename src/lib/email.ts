// Outbound email is opt-in. Never use the application log as a delivery channel.
export const emailConfigured = () => !!process.env.EMAIL_API_KEY && !!process.env.EMAIL_FROM

export async function sendEmail({ to, subject, content }: { to: string; subject: string; content: string }) {
  if (!emailConfigured()) return { success: false }
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.EMAIL_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, html: content }),
      signal: AbortSignal.timeout(10000),
      redirect: 'error',
    })
    return { success: response.ok }
  } catch {
    return { success: false }
  }
}
