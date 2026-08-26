const { sendEmail } = require("./email.service");

/**
 * Generates a modern, responsive HTML email template.
 */
function createEmailTemplate({ title, badge, greeting, mainText, code, subText, note }) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #e2e8f0;
      -webkit-font-smoothing: antialiased;
    }
    .wrapper {
      width: 100%;
      table-layout: fixed;
      background-color: #0f172a;
      padding: 40px 16px;
    }
    .container {
      max-width: 540px;
      margin: 0 auto;
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 20px;
      overflow: hidden;
      box-shadow: 0 20px 40px -15px rgba(0, 0, 0, 0.5);
    }
    .header {
      background: linear-gradient(135deg, #3b82f6 0%, #6366f1 50%, #8b5cf6 100%);
      padding: 32px 24px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      color: #ffffff;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.5px;
    }
    .header p {
      margin: 6px 0 0;
      color: rgba(255, 255, 255, 0.85);
      font-size: 13px;
    }
    .content {
      padding: 32px 28px;
    }
    .badge {
      display: inline-block;
      padding: 4px 12px;
      background: rgba(59, 130, 246, 0.15);
      border: 1px solid rgba(59, 130, 246, 0.3);
      border-radius: 20px;
      color: #60a5fa;
      font-size: 12px;
      font-weight: 600;
      margin-bottom: 16px;
    }
    .greeting {
      font-size: 17px;
      font-weight: 600;
      color: #f8fafc;
      margin: 0 0 10px;
    }
    .main-text {
      font-size: 14px;
      line-height: 1.6;
      color: #94a3b8;
      margin: 0 0 24px;
    }
    .otp-box {
      background: #0f172a;
      border: 2px dashed #475569;
      border-radius: 14px;
      padding: 24px;
      text-align: center;
      margin: 24px 0;
    }
    .otp-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      color: #64748b;
      margin-bottom: 8px;
      font-weight: 600;
    }
    .otp-code {
      font-family: 'Courier New', Courier, monospace;
      font-size: 36px;
      font-weight: 800;
      letter-spacing: 8px;
      color: #38bdf8;
      margin: 0;
      text-shadow: 0 0 20px rgba(56, 189, 248, 0.3);
    }
    .otp-expiry {
      font-size: 12px;
      color: #f59e0b;
      margin-top: 10px;
      font-weight: 500;
    }
    .note {
      font-size: 12px;
      line-height: 1.5;
      color: #64748b;
      background: rgba(15, 23, 42, 0.5);
      border-radius: 10px;
      padding: 12px 16px;
      margin-top: 24px;
    }
    .footer {
      border-top: 1px solid #334155;
      padding: 20px 24px;
      text-align: center;
      background: #172033;
    }
    .footer p {
      margin: 0;
      font-size: 11px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <h1>Digitalize School ERP</h1>
        <p>Smart School &amp; Fee Management Platform</p>
      </div>
      <div class="content">
        ${badge ? `<div class="badge">${badge}</div>` : ""}
        ${greeting ? `<p class="greeting">${greeting}</p>` : ""}
        ${mainText ? `<p class="main-text">${mainText}</p>` : ""}
        ${
          code
            ? `
        <div class="otp-box">
          <div class="otp-label">Verification Code</div>
          <div class="otp-code">${code}</div>
          <div class="otp-expiry">⏱️ Valid for 10 minutes only</div>
        </div>`
            : ""
        }
        ${subText ? `<p class="main-text" style="margin-top: 16px;">${subText}</p>` : ""}
        <div class="note">
          🔒 <strong>Security Tip:</strong> Never share this verification code with anyone. If you did not initiate this request, you can safely ignore this email.
        </div>
      </div>
      <div class="footer">
        <p>&copy; ${new Date().getFullYear()} School Management System. All rights reserved.</p>
      </div>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * NOTIFICATION SERVICE — sends professionally formatted HTML emails via nodemailer.
 */

const sendOTP = async (email, otp) =>
  sendEmail({
    to: email,
    subject: `🔐 Your Verification Code: ${otp}`,
    text: `Your verification code is ${otp}. It expires in 10 minutes. If you did not request this, please ignore this email.`,
    html: createEmailTemplate({
      title: "Email Verification",
      badge: "Account Verification",
      greeting: "Hello,",
      mainText: "Thank you for registering. Please enter the 6-digit verification code below to verify your email address and continue with your school workspace setup:",
      code: otp,
      note: "This code will expire in 10 minutes.",
    }),
  });

const sendPasswordReset = async (email, otp) =>
  sendEmail({
    to: email,
    subject: `🔑 Password Reset Code: ${otp}`,
    text: `Your password reset code is ${otp}. It expires in 10 minutes. If you did not request this, please ignore this email.`,
    html: createEmailTemplate({
      title: "Password Reset",
      badge: "Security & Recovery",
      greeting: "Hello,",
      mainText: "We received a request to reset your password. Use the single-use OTP code below to choose a new password:",
      code: otp,
      subText: "If you did not request a password reset, please change your credentials immediately or contact your school administrator.",
    }),
  });

const sendWelcomeEmail = async (email, password) =>
  sendEmail({
    to: email,
    subject: "🎓 Welcome to School Management System",
    text: `Your account has been created. Your temporary password is: ${password}\n\nPlease log in and change it as soon as possible.`,
    html: createEmailTemplate({
      title: "Welcome to School ERP",
      badge: "Account Created",
      greeting: "Welcome to the Portal!",
      mainText: "Your account has been successfully created by the school administrator. You can now access your dashboard with the temporary password below:",
      code: password,
      subText: "For your security, please sign in and change your password immediately upon your first login.",
    }),
  });

const sendNotification = async (email, title, message) =>
  sendEmail({
    to: email,
    subject: title,
    text: message,
    html: createEmailTemplate({
      title: title,
      badge: "School Notification",
      greeting: "Notice",
      mainText: message,
    }),
  });

module.exports = { sendOTP, sendPasswordReset, sendWelcomeEmail, sendNotification };
