const TZ = process.env.APP_TIMEZONE || "Asia/Kolkata";

// "YYYY-MM-DD" in the app timezone
const todayStr = () => new Date().toLocaleDateString("en-CA", { timeZone: TZ });

const shiftDate = (dateStr, delta) => {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
};

module.exports = { todayStr, shiftDate };