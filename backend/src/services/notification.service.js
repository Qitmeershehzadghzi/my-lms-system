const { sendEmail } = require("./email.service");

/**
 * NOTIFICATION SERVICE — sends real emails via nodemailer.
 *
 * Exports the same functions the controllers already call, so switching from
 * the old console-placeholder to real SMTP required no controller changes:
 *
 *   sendOTP(email, otp)              — admin registration / email verification
 *   sendPasswordReset(email, otp)    — forgot-password reset code
 *   sendWelcomeEmail(email, password)— account created / direct onboarding
 *   sendNotification(email, title, message) — generic account/GR notifications
 *
 * In local development (no SMTP_HOST) emails are logged to the console and
 * `devOtp` is returned in the API response — flows never crash.
 */

const sendOTP = async (email, otp) =>
  sendEmail({
    to: email,
    subject: "Your verification code",
    text: `Your verification code is ${otp}. It expires in 10 minutes. If you did not request this, please ignore this email.`,
  });

const sendPasswordReset = async (email, otp) =>
  sendEmail({
    to: email,
    subject: "Password reset code",
    text: `Your password reset code is ${otp}. It expires in 10 minutes. If you did not request this, please ignore this email.`,
  });

const sendWelcomeEmail = async (email, password) =>
  sendEmail({
    to: email,
    subject: "Welcome to the School Management Platform",
    text: `Your account has been created. Your temporary password is: ${password}\n\nPlease log in and change it as soon as possible.`,
  });

const sendNotification = async (email, title, message) =>
  sendEmail({
    to: email,
    subject: title,
    text: message,
  });

module.exports = { sendOTP, sendPasswordReset, sendWelcomeEmail, sendNotification };
