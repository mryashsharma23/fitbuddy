const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const ROOM_TTL = 30 * 60 * 1000; // pairing code valid for 30 minutes
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no confusing letters
const rooms = new Map(); // code -> { viewerId, cameraId, createdAt }

const makeCode = () =>
  Array.from(crypto.randomBytes(6), (b) => ALPHABET[b % ALPHABET.length]).join(
    "",
  );

module.exports = function setupSocket(httpServer, allowedOrigins) {
  const io = new Server(httpServer, { cors: { origin: allowedOrigins } });

  io.on("connection", (socket) => {
    // laptop (logged-in user) creates a pairing room
    socket.on("room:create", ({ token } = {}, ack) => {
      try {
        jwt.verify(token, process.env.JWT_SECRET);
      } catch {
        return ack?.({ error: "Not authorized" });
      }
      for (const [c, r] of rooms) if (r.viewerId === socket.id) rooms.delete(c);

      let code;
      do {
        code = makeCode();
      } while (rooms.has(code));

      rooms.set(code, {
        viewerId: socket.id,
        cameraId: null,
        createdAt: Date.now(),
      });
      socket.data.code = code;
      socket.data.role = "viewer";
      socket.join(code);
      ack?.({ code });
    });

    // phone joins using the code from the QR
    socket.on("room:join", ({ code } = {}, ack) => {
      code = String(code || "").toUpperCase();
      const room = rooms.get(code);
      if (!room || Date.now() - room.createdAt > ROOM_TTL) {
        return ack?.({ error: "This code is invalid or expired" });
      }
      room.cameraId = socket.id;
      socket.data.code = code;
      socket.data.role = "camera";
      socket.join(code);
      io.to(room.viewerId).emit("peer:joined");
      ack?.({ ok: true });
    });

    // relay WebRTC messages between the two devices
    socket.on("signal", (data) => {
      const code = socket.data.code;
      if (code) socket.to(code).emit("signal", data);
    });

    socket.on("disconnect", () => {
      const code = socket.data.code;
      const room = code && rooms.get(code);
      if (!room) return;
      if (socket.data.role === "viewer") {
        io.to(code).emit("peer:left");
        rooms.delete(code);
      } else {
        room.cameraId = null;
        io.to(room.viewerId).emit("peer:left");
      }
    });
  });

  return io;
};