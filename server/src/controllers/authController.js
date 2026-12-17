const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { validPassword, passwordUpdate } = require("../utils/password");

const registerUser = async (req, res) => {
  try {
    const { name, email, password, phone, role, address } = req.body;

    // 1. Check required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required",
      });
    }

    if (role !== undefined && !["adopter", "shelter"].includes(role)) {
      return res.status(400).json({ message: "Choose adopter or shelter." });
    }

    // 2. Check if user already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        message: "User with this email already exists",
      });
    }

    // 3. Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. Create user
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role,
      address,
    });

    // 5. Send response
    res.status(201).json({
      message: "User registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Check required fields
    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    // 2. Find user
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // 3. Compare password
    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

   // Create JWT token
const token = jwt.sign(
  {
    userId: user._id,
    role: user.role,
    sessionVersion: user.sessionVersion ?? 0,
  },
  process.env.JWT_SECRET,
  {
    expiresIn: "1d",
  }
);



    // 4. Login successful
    res.status(200).json({
      message: "Login successful",
      token:token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== "string" || !currentPassword ||
      !validPassword(newPassword)) {
    return res.status(400).json({
      message: "Enter your current password and a new password with at least 8 characters, uppercase, lowercase and a symbol (maximum 72 bytes).",
    });
  }
  try {
    const user = await User.findById(req.user.userId);
    if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
      return res.status(400).json({ message: "Current password is incorrect." });
    }
    if (await bcrypt.compare(newPassword, user.password)) {
      return res.status(400).json({ message: "Choose a different new password." });
    }
    const result = await User.updateOne(
      { _id: user._id, password: user.password },
      await passwordUpdate(newPassword)
    );
    if (!result.modifiedCount) {
      return res.status(409).json({ message: "Your account changed. Sign in again." });
    }
    return res.json({ message: "Password changed. Sign in with your new password." });
  } catch {
    return res.status(500).json({ message: "Unable to change password. Try again." });
  }
}

module.exports = { registerUser, loginUser, changePassword };
