const nodemailer = require("nodemailer");
const env = require("../config/env");
const logger = require("../utils/logger");

/**
 * EMAIL SERVICE — real email sending via nodemailer (SMTP).
 *
 * - When SMTP_HOST is empty (local development) emails are NOT sent; they are
 *   logged to the console instead. The auth controllers also return `devOtp`
 *   in non-production, so the flow stays usable without mail config.
 * - When SMTP is configured, every OTP / welcome / notification email goes
 *   through the real transporter.
 * - A failed send NEVER crashes the request — it is logged and `sent:false`
 *   is returned so API flows continue (critical for OTP, where the dev OTP
 *   is still visible in non-production responses).
 */

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;
  if (!env.smtpHost) return null;

  transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: Number(env.smtpPort) || 587,
    secure: env.smtpSecure,
    auth: env.smtpUser && env.smtpPass ? { user: env.smtpUser, pass: env.smtpPass } : undefined,
  });
  return transporter;
};

/**
 * Sends an email.
 * @param {{ to: string, subject: string, text?: string, html?: string }} opts
 * @returns {Promise<{ sent: boolean, dev?: boolean, error?: string }>}
 */
const sendEmail = async ({ to, subject, text = "", html = "" }) => {
  const t = getTransporter();

  if (!t) {
    logger.info(`[EMAIL-DEV] To: ${to} | Subject: ${subject} | ${text || html}`);
    return { sent: true, dev: true };
  }

  try {
    await t.sendMail({ from: env.emailFrom, to, subject, text: text || undefined, html: html || undefined });
    return { sent: true };
  } catch (err) {
    logger.error(`[EMAIL] send failed to ${to}: ${err.message}`);
    return { sent: false, error: err.message };
  }
};

module.exports = { sendEmail };
