import { getEmailConfig, getMailTransporter } from '../config/email.js';
import { renderEmailTemplate } from '../templates/emails/emailTemplates.js';

export async function sendTemplatedEmail({ to, templateType, data = {} }) {
  const cfg = getEmailConfig();
  const { subject, html } = renderEmailTemplate(templateType, data);

  if (!to || !String(to).trim()) {
    return {
      sent: false,
      status: 'FAILED',
      subject,
      message: html,
      error: 'Missing email recipient',
      providerMessageId: null,
    };
  }

  const transporter = getMailTransporter();
  if (!transporter) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(
        `[EmailService:unconfigured] Would send "${subject}" (${templateType}) to ${to}. Configure SMTP_HOST/SMTP_USER/SMTP_PASS for live email delivery.`
      );
    }
    return {
      sent: false,
      status: 'FAILED',
      mode: 'smtp_unconfigured',
      subject,
      message: `${templateType}: ${subject}`,
      error: 'SMTP credentials are not configured',
      providerMessageId: null,
    };
  }

  try {
    const info = await transporter.sendMail({
      from: cfg.from,
      to: String(to).trim().toLowerCase(),
      subject,
      html,
    });

    return {
      sent: true,
      status: 'SENT',
      mode: 'smtp',
      subject,
      message: `${templateType}: ${subject}`,
      providerMessageId: info.messageId || null,
      error: null,
    };
  } catch (error) {
    return {
      sent: false,
      status: 'FAILED',
      mode: 'smtp_error',
      subject,
      message: `${templateType}: ${subject}`,
      providerMessageId: null,
      error: error.message || 'SMTP delivery failed',
    };
  }
}
