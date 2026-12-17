const bcrypt = require("bcryptjs");

function validPassword(value) {
  return typeof value === "string" && value.length >= 8 &&
    /[a-z]/.test(value) && /[A-Z]/.test(value) &&
    /[^A-Za-z0-9\s]/.test(value) && !bcrypt.truncates(value);
}

async function passwordUpdate(value) {
  return {
    $set: { password: await bcrypt.hash(value, 10) },
    $inc: { sessionVersion: 1 },
    $unset: { resetDigest: 1, resetExpires: 1 },
  };
}

module.exports = { validPassword, passwordUpdate };
