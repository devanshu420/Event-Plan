function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapLayout({ title, preheader, bodyHtml }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F7F3EC;color:#171717;font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader || title)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F7F3EC;padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #E9E2D8;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="padding:24px 28px;border-bottom:1px solid #E9E2D8;background-color:#171717;color:#FFFFFF;">
              <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#C4A477;">Utsava Celebrations</p>
              <h1 style="margin:8px 0 0;font-size:22px;font-weight:600;color:#FFFFFF;">${escapeHtml(title)}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;font-size:15px;line-height:1.65;color:#171717;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;border-top:1px solid #E9E2D8;background-color:#F7F3EC;font-size:12px;line-height:1.5;color:#77716A;">
              <p style="margin:0;">Utsava Event &amp; Wedding Planning Platform · Indore &amp; Expanding Cities</p>
              <p style="margin:4px 0 0;">This is an automated message from your Utsava account.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderEmailTemplate(type, data = {}) {
  const name = escapeHtml(data.name || 'Guest');

  switch (type) {
    case 'WELCOME':
      return {
        subject: 'Welcome to Utsava — Your Celebration Account Is Ready',
        html: wrapLayout({
          title: 'Welcome to Utsava',
          preheader: 'Your celebration planning account has been created.',
          bodyHtml: `
            <p>Namaste ${name},</p>
            <p>Welcome to <strong>Utsava</strong>. You can now explore curated venues, compare wedding packages, build custom event estimates, and track enquiries from one workspace.</p>
            ${data.extraNote ? `<p>${escapeHtml(data.extraNote)}</p>` : ''}
            <p style="margin-top:20px;">Warm regards,<br/>The Utsava Planning Desk</p>
          `,
        }),
      };

    case 'EMAIL_VERIFICATION':
      return {
        subject: 'Verify Your Email Address — Utsava',
        html: wrapLayout({
          title: 'Verify Your Email Address',
          preheader: 'Use this one-time verification code or link to verify your email.',
          bodyHtml: `
            <p>Namaste ${name},</p>
            <p>Please verify your email address to secure your Utsava account.</p>
            ${
              data.otp
                ? `<div style="margin:20px 0;padding:16px;background-color:#F7F3EC;border:1px solid #E9E2D8;border-radius:8px;text-align:center;">
                     <p style="margin:0;font-size:12px;color:#77716A;">One-Time Verification Code (valid 10 minutes)</p>
                     <p style="margin:8px 0 0;font-size:28px;font-weight:700;letter-spacing:6px;color:#171717;">${escapeHtml(data.otp)}</p>
                   </div>`
                : ''
            }
            ${
              data.verifyUrl
                ? `<p style="margin:20px 0;"><a href="${escapeHtml(data.verifyUrl)}" style="display:inline-block;padding:12px 22px;background-color:#171717;color:#FFFFFF;text-decoration:none;border-radius:6px;font-weight:600;">Verify Email Address</a></p>`
                : ''
            }
            <p style="font-size:13px;color:#77716A;">If you did not create this account, you can safely ignore this email.</p>
          `,
        }),
      };

    case 'EMAIL_VERIFIED_CONFIRMATION':
      return {
        subject: 'Email Verified Successfully — Utsava',
        html: wrapLayout({
          title: 'Email Address Verified',
          preheader: 'Your email verification is complete.',
          bodyHtml: `
            <p>Namaste ${name},</p>
            <p>Your email address has been verified. Your account now has full access to enquiries, quotations, and event tracking.</p>
          `,
        }),
      };

    case 'FORGOT_PASSWORD_EMAIL':
      return {
        subject: 'Reset Your Utsava Password',
        html: wrapLayout({
          title: 'Password Recovery Request',
          preheader: 'Use this time-limited code or link to reset your password.',
          bodyHtml: `
            <p>Namaste ${name},</p>
            <p>We received a request to reset the password for your Utsava account.</p>
            ${
              data.otp
                ? `<div style="margin:20px 0;padding:16px;background-color:#F7F3EC;border:1px solid #E9E2D8;border-radius:8px;text-align:center;">
                     <p style="margin:0;font-size:12px;color:#77716A;">Password Reset Code (valid 15 minutes)</p>
                     <p style="margin:8px 0 0;font-size:28px;font-weight:700;letter-spacing:6px;color:#171717;">${escapeHtml(data.otp)}</p>
                   </div>`
                : ''
            }
            ${
              data.resetUrl
                ? `<p style="margin:20px 0;"><a href="${escapeHtml(data.resetUrl)}" style="display:inline-block;padding:12px 22px;background-color:#171717;color:#FFFFFF;text-decoration:none;border-radius:6px;font-weight:600;">Reset Password</a></p>`
                : ''
            }
            <p style="font-size:13px;color:#77716A;">If you did not request a password reset, please secure your account or contact support immediately.</p>
          `,
        }),
      };

    case 'PASSWORD_CHANGED':
      return {
        subject: 'Security Alert: Your Utsava Password Was Changed',
        html: wrapLayout({
          title: 'Password Changed',
          preheader: 'Your Utsava account password was recently updated.',
          bodyHtml: `
            <p>Namaste ${name},</p>
            <p>Your Utsava account password was changed on <strong>${escapeHtml(data.changedAt || new Date().toUTCString())}</strong>.</p>
            <p>Previous sessions have been invalidated for your security.</p>
            <p style="font-size:13px;color:#77716A;">If you did not perform this change, please use Forgot Password immediately and contact our support desk.</p>
          `,
        }),
      };

    case 'SECURITY_OTP_NOTICE':
      return {
        subject: 'Security Notice: Login Verification Requested — Utsava',
        html: wrapLayout({
          title: 'Mobile Login Security Notice',
          preheader: 'A WhatsApp login OTP was requested for your account.',
          bodyHtml: `
            <p>Namaste ${name},</p>
            <p>A WhatsApp one-time login code was requested for your registered mobile number.</p>
            <p style="font-size:13px;color:#77716A;">If this was not you, no action is needed unless you suspect unauthorized access to your phone.</p>
          `,
        }),
      };

    case 'ENQUIRY_CONFIRMATION':
      return {
        subject: `Enquiry Received (${escapeHtml(data.referenceNumber || '')}) — Utsava`,
        html: wrapLayout({
          title: 'Enquiry Received',
          preheader: `Reference ${data.referenceNumber || ''} has been logged with our planning team.`,
          bodyHtml: `
            <p>Namaste ${name},</p>
            <p>Thank you for submitting your celebration enquiry with Utsava.</p>
            <div style="margin:18px 0;padding:16px;background-color:#F7F3EC;border:1px solid #E9E2D8;border-radius:8px;">
              <p style="margin:0 0 6px;"><strong>Reference:</strong> ${escapeHtml(data.referenceNumber)}</p>
              <p style="margin:0 0 6px;"><strong>Event:</strong> ${escapeHtml(data.eventTitle)} (${escapeHtml(data.eventType)})</p>
              <p style="margin:0 0 6px;"><strong>Location:</strong> ${escapeHtml(data.city)}</p>
              <p style="margin:0;"><strong>Preferred Date:</strong> ${escapeHtml(data.preferredDate)}</p>
            </div>
            <p style="font-size:13px;color:#77716A;"><strong>Important:</strong> Submitting an enquiry does not confirm a booking. Final confirmation depends on availability checks, quotation approval, agreed terms, and required milestone payments.</p>
          `,
        }),
      };

    case 'QUOTATION_UPDATE':
      return {
        subject: `Quotation Update (${escapeHtml(data.quotationNumber || '')}) — Utsava`,
        html: wrapLayout({
          title: data.title || 'Quotation Ready for Review',
          preheader: `Quotation ${data.quotationNumber || ''} updated.`,
          bodyHtml: `
            <p>Namaste ${name},</p>
            <p>${escapeHtml(data.summary || 'Your event quotation has been updated.')}</p>
            ${
              data.grandTotal !== undefined
                ? `<p><strong>Estimated Grand Total (Version ${escapeHtml(data.versionNumber || 1)}):</strong> INR ${Number(data.grandTotal).toLocaleString('en-IN')}</p>`
                : ''
            }
            <p>Sign in to your Utsava Customer Portal to review line items, exclusions, terms, and respond.</p>
          `,
        }),
      };

    case 'VENDOR_STATUS_UPDATE':
      return {
        subject: `Vendor Application Update: ${escapeHtml(data.status || '')} — Utsava`,
        html: wrapLayout({
          title: 'Vendor Account Status Update',
          preheader: `Your partner application status is now ${data.status || ''}.`,
          bodyHtml: `
            <p>Namaste ${name},</p>
            <p>Your vendor profile for <strong>${escapeHtml(data.businessName || '')}</strong> is now: <strong>${escapeHtml(data.status || '')}</strong>.</p>
            ${data.reason ? `<p><strong>Notes:</strong> ${escapeHtml(data.reason)}</p>` : ''}
            <p>Sign in to your Vendor Portal for next steps and assignments.</p>
          `,
        }),
      };

    default:
      return {
        subject: data.subject || 'Update from Utsava',
        html: wrapLayout({
          title: data.title || 'Utsava Notification',
          preheader: data.subject || 'Notification from Utsava',
          bodyHtml: `<p>Namaste ${name},</p><p>${escapeHtml(data.message || '')}</p>`,
        }),
      };
  }
}
