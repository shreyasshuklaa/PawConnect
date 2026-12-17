const { randomBytes, createHash } = require("node:crypto");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { sendEmail } = require("../utils/sendEmail");
const { validPassword, passwordUpdate } = require("../utils/password");

const ttl = 15 * 60 * 1000;
const digest = value => createHash("sha256").update(value).digest("hex");
const attempts = new Map();
setInterval(() => attempts.clear(), ttl).unref();

function limited(key, max) {
  const count = (attempts.get(key) || 0) + 1;
  attempts.set(key, count);
  return count > max;
}

async function deliver(email, origin) {
  const token = randomBytes(32).toString("hex");
  const resetDigest = digest(token);
  const now = Date.now();
  // Leave an existing link intact during the one-minute resend cooldown.
  const user = await User.findOneAndUpdate({
    email,
    $or: [{ resetExpires: null }, { resetExpires: { $lte: new Date(now + ttl - 60000) } }],
  }, { $set: { resetDigest, resetExpires: new Date(now + ttl) } }).select("email");
  if (!user) return;

  const link = origin + "/reset-password#" + token;
  try {
    await sendEmail({
      to: user.email,
      subject: "Reset your PawConnect password",
      text: [
        "Open this link to choose a new PawConnect password:",
        link,
        "It expires in 15 minutes and can only be used once.",
        "If you did not request a reset, ignore this email. Your password has not changed.",
      ].join("\n\n"),
    });
  } catch (error) {
    await User.updateOne({ _id: user._id, resetDigest }, { $unset: { resetDigest: 1, resetExpires: 1 } });
    throw error;
  }
}

function forgot(req, res) {
  const email = req.body?.email;
  if (typeof email !== "string" || email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email.trim())) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }
  const address = email.trim().toLowerCase();
  const origins = (process.env.CLIENT_ORIGINS || "http://localhost:5173").split(",").map(s => s.trim());
  const origin = origins.includes(req.headers.origin) ? req.headers.origin : origins[0];
  if (!limited("send:" + req.ip, 15) && !limited(digest(address), 4)) {
    // SMTP timing must not disclose whether the address is registered.
    deliver(address, origin).catch(() => console.error("PawConnect reset delivery failed"));
  }
  res.status(202).json({ message: "If this email is registered, a reset link will arrive shortly." });
}

async function reset(req, res) {
  const { token, newPassword } = req.body || {};
  const invalid = () => res.status(400).json({ message: "This link is invalid or expired. Request a new link." });
  if (limited("reset:" + req.ip, 30)) {
    return res.status(429).json({ message: "Too many attempts. Please try later." });
  }
  if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token)) return invalid();
  if (!validPassword(newPassword)) {
    return res.status(400).json({ message: "Use at least 8 characters including uppercase, lowercase and a symbol (maximum 72 bytes)." });
  }
  try {
    const resetDigest = digest(token);
    const user = await User.findOne({ resetDigest, resetExpires: { $gt: new Date() } }).select("password");
    if (!user) return invalid();
    if (await bcrypt.compare(newPassword, user.password)) {
      return res.status(400).json({ message: "Choose a password different from your current password." });
    }
    const update = await passwordUpdate(newPassword);
    const result = await User.updateOne(
      { _id: user._id, resetDigest, resetExpires: { $gt: new Date() } }, update
    );
    if (!result.modifiedCount) return invalid();
    res.json({ message: "Password reset. Sign in with your new password." });
  } catch {
    res.status(500).json({ message: "Could not reset password. Please try again." });
  }
}

module.exports = { forgot, reset };
