const router = require("express").Router();
const auth = require("../middleware/auth");
const { buildStats } = require("../utils/stats");

router.get("/me", auth, async (req, res) => {
  try {
    res.json(await buildStats(req.user));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;