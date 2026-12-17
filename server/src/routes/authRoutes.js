const express = require("express");

const {
  registerUser,
  loginUser,
  changePassword,
} = require("../controllers/authController");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();
const recovery = require("../controllers/passwordRecovery");

router.post("/forgot-password", recovery.forgot);
router.post("/reset-password", recovery.reset);

router.post("/register", registerUser);

router.post("/login", loginUser);
router.patch("/password", protect, changePassword);

router.get("/profile", protect, (req, res) => {
  res.status(200).json({
    message: "You are authorized",
    user: req.user,
  });
});

router.get(
  "/admin-test",
  protect,
  authorizeRoles("admin"),
  (req, res) => {
    res.status(200).json({
      message: "Welcome Admin. You have access.",
      user: req.user,
    });
  }
);

module.exports = router;
