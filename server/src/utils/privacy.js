// Step 6 will replace this with a real friends check
async function areFriends(viewerId, ownerId) {
  return false;
}

// setting = "public" | "friends" | "private"
async function canSee(setting, viewer, owner) {
  if (viewer._id.equals(owner._id)) return true; // owner always sees own data
  if (setting === "public") return true;
  if (setting === "friends") return areFriends(viewer._id, owner._id);
  return false;
}

module.exports = { canSee, areFriends };
