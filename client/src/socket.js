import { io } from "socket.io-client";

// VITE_API_URL looks like https://xxxx.onrender.com/api, the socket needs it without /api
export const SOCKET_URL = import.meta.env.VITE_API_URL.replace(/\/api\/?$/, "");

export const ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];

// optional TURN server (helps when phone and laptop are on different networks)
if (import.meta.env.VITE_TURN_URL) {
  ICE_SERVERS.push({
    urls: import.meta.env.VITE_TURN_URL,
    username: import.meta.env.VITE_TURN_USER,
    credential: import.meta.env.VITE_TURN_PASS,
  });
}

export const createSocket = () =>
  io(SOCKET_URL, { transports: ["websocket", "polling"] });