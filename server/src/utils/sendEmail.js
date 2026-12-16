const nodemailer = require("nodemailer");

// Create SMTP transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,

  port: Number(process.env.EMAIL_PORT || 587),

  secure: process.env.EMAIL_SECURE === "true",

  requireTLS: true,

  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },

  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 20000,
});

// Send email
const sendEmail = async ({ to, subject, html, text }) => {

  if (!to || !subject || (!html && !text)) {
    throw new Error("Required email details are missing");
  }

  const info = await transporter.sendMail({
    from: {
      name: process.env.EMAIL_FROM_NAME || "PawConnect",
      address: process.env.EMAIL_USER,
    },

    to,
    subject,
    html,
    text,
  });

  if (!info.accepted || info.accepted.length === 0) {
    throw new Error("Email was not accepted by the SMTP server");
  }

  return info;
};

// Verify SMTP connection
const verifyEmailConnection = async () => {
  await transporter.verify();
  console.log("PawConnect Email Service Connected Successfully");
};

module.exports = {
  sendEmail,
  verifyEmailConnection,
};