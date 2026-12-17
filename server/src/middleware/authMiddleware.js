const jwt = require("jsonwebtoken");

const User = require("../models/User");

const protect = async (req, res, next) => {
  let decoded;
  try {
    // 1. Get token from request header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Not authorized, token missing",
      });
    }

    // 2. Extract token
    const token = authHeader.split(" ")[1];

    // 3. Verify token
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({
      message: "Not authorized, invalid token",
    });
  }

  try {
    const user = await User.findById(decoded.userId).select("role sessionVersion").lean();
    // Accounts and tokens created before password changes used version zero.
    if (!user || (user.sessionVersion ?? 0) !== (decoded.sessionVersion ?? 0)) {
      return res.status(401).json({ message: "Session expired. Please sign in again." });
    }
    req.user = { ...decoded, role: user.role };
  } catch {
    return res.status(503).json({ message: "Unable to verify your account. Please retry." });
  }
  next();
};

module.exports = protect;
