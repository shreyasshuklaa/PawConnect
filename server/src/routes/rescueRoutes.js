const express = require("express");
const protect = require("../middleware/authMiddleware");
const roles = require("../middleware/roleMiddleware");
const rescue = require("../controllers/rescueController");

const router = express.Router();
router.post("/nearby", express.json({ limit: "2kb" }), rescue.lookup);
router.post("/", rescue.limitReports, express.json({ limit: "900kb" }), rescue.submit);
router.use(protect, roles("admin", "shelter"), rescue.checkAccess);
router.get("/notifications", rescue.notifications);
router.get("/shelters/:shelterId", roles("admin"), rescue.list);
router.get("/:id/photo", rescue.photo);
router.get("/:id/confirmation", rescue.photo);
router.use(roles("shelter"));
router.put("/location", express.json({ limit: "2kb" }), rescue.saveLocation);
router.get("/", rescue.list);
router.patch("/:id/:action", express.json({ limit: "900kb" }), rescue.update);

router.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === "entity.too.large") return res.status(413).json({ message: "Photo too large." });
  if (error.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid report." });
  res.status(500).json({ message: "Could not process the request. Please try again." });
});

module.exports = router;
