export function getWhatsAppConfig() {
  const apiVersion = (process.env.WHATSAPP_API_VERSION || '').trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const businessAccountId = (process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || '').trim();
  const accessToken = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const otpTemplateName = (process.env.WHATSAPP_OTP_TEMPLATE_NAME || '').trim();
  const passwordChangeTemplateName = (
    process.env.WHATSAPP_PASSWORD_CHANGE_TEMPLATE_NAME || ''
  ).trim();
  const appSecret = (process.env.WHATSAPP_APP_SECRET || '').trim();
  const webhookVerifyToken = (process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '').trim();

  const isConfigured = Boolean(apiVersion && phoneNumberId && accessToken);

  return {
    isConfigured,
    apiVersion,
    phoneNumberId,
    businessAccountId,
    accessToken,
    otpTemplateName,
    passwordChangeTemplateName,
    appSecret,
    webhookVerifyToken,
    graphBaseUrl: apiVersion ? `https://graph.facebook.com/${apiVersion}` : '',
  };
}
