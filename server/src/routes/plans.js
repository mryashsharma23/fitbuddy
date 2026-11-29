const router = require("express").Router();
const auth = require("../middleware/auth");
const { buildPlans } = require("../utils/planner");

router.get("/me", auth, (req, res) => {
  const u = req.user.toObject();
  const p = u.profile;
  if (!p || !p.completed) {
    return res
      .status(400)
      .json({ message: "Complete your fit profile first", code: "NO_PROFILE" });
  }
  res.json(buildPlans({ ...p, category: u.category }));
});

module.exports = router;