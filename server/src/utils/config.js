// Daily goal and restore workout length (in minutes).
// Defaults are the real values. Override with env variables only for testing.
const GOAL_MINUTES = Number(process.env.GOAL_MINUTES) || 2;
const RESTORE_MINUTES = Number(process.env.RESTORE_MINUTES) || 3;

module.exports = { GOAL_MINUTES, RESTORE_MINUTES };