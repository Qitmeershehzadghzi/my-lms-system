const env = require("../config/env");
const logger = require("../utils/logger");
const { buildWhatsAppFeeReminder, buildWhatsAppAbsenceAlert } = require("./templates/communicationTemplates");

/**
 * WHATSAPP SERVICE — sends text messages via the Meta WhatsApp Cloud API.
 *
 * Used for:
 * 1. Weak-Topic Reports & AI Study Recommendations
 * 2. Automated Fee Reminders for Defaulters with Due Amounts & Arrears
 * 3. Instant Absence Alerts when a student is marked absent
 *
 * Configuration (in .env):
 *   WHATSAPP_PHONE_ID=1234567890            # Meta business phone-number ID
 *   WHATSAPP_TOKEN=EAAG...                  # Meta Graph API access token
 */

const isConfigured = () => Boolean(env.whatsappPhoneId && env.whatsappToken);

/**
 * Normalizes a local Pakistani number into E.164 (+92...) which the WhatsApp
 * API requires. Handles: 03001234567, 3001234567, 923001234567, +92 300 1234567.
 */
const normalizePhone = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("92") && digits.length === 12) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 11) return `+92${digits.slice(1)}`;
  if (digits.startsWith("3") && digits.length === 10) return `+92${digits}`;
  return String(phone || "").trim();
};

/**
 * Sends a plain-text WhatsApp message.
 * @returns {Promise<{sent: boolean, reason: "sent"|"not_configured"|"failed"}>}
 */
const sendText = async (to, message) => {
  const recipient = normalizePhone(to);
  if (!recipient) return { sent: false, reason: "not_configured" };

  if (!isConfigured()) {
    logger.warn(`[WhatsApp] not configured — message to ${recipient} skipped:\n${message}`);
    return { sent: false, reason: "not_configured" };
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/v20.0/${env.whatsappPhoneId}/messages`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.whatsappToken}`,
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: recipient,
          type: "text",
          text: { body: message },
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      logger.warn(`[WhatsApp] send failed ${res.status}: ${errText}`);
      return { sent: false, reason: "failed" };
    }
    return { sent: true, reason: "sent" };
  } catch (err) {
    logger.warn(`[WhatsApp] send error: ${err.message}`);
    return { sent: false, reason: "failed" };
  }
};

/**
 * Dispatches a formatted bilingual Fee Reminder via WhatsApp.
 */
const sendFeeReminder = async (phone, data) => {
  const message = buildWhatsAppFeeReminder(data);
  return sendText(phone, message);
};

/**
 * Dispatches a formatted bilingual Instant Absence Alert via WhatsApp.
 */
const sendAbsenceAlert = async (phone, data) => {
  const message = buildWhatsAppAbsenceAlert(data);
  return sendText(phone, message);
};

module.exports = {
  sendText,
  isConfigured,
  normalizePhone,
  sendFeeReminder,
  sendAbsenceAlert,
};
