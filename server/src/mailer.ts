import nodemailer from 'nodemailer';

let cachedTransporter: nodemailer.Transporter | null = null;
let checkedConfig = false;

export function isEmailConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
}

function getTransporter(): nodemailer.Transporter | null {
  if (!isEmailConfigured()) return null;
  if (!cachedTransporter && !checkedConfig) {
    checkedConfig = true;
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return cachedTransporter;
}

/**
 * Sends a notification email when SMTP credentials are configured.
 * Fails gracefully without blocking application workflows.
 */
export async function sendNotificationEmail(params: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<boolean> {
  const transporter = getTransporter();
  if (!transporter) return false;

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'CampusCare <noreply@campuscare.edu>',
      to: params.to,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
    return true;
  } catch (err) {
    console.warn('[CampusCare Mailer] Failed to send email:', err);
    return false;
  }
}
