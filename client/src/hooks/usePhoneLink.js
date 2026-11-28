import { useCallback, useEffect, useRef, useState } from "react";
import { createSocket, ICE_SERVERS } from "../socket";

export function usePhoneLink() {
  const [code, setCode] = useState("");
  const [state, setState] = useState("idle"); // idle | waiting | connecting | connected | error
  const [stream, setStream] = useState(null);
  const [facing, setFacing] = useState("environment");
  const [error, setError] = useState("");

  const socketRef = useRef(null);
  const pcRef = useRef(null);
  const chainRef = useRef(Promise.resolve());

  const handleSignal = useCallback(async (socket, data) => {
    if (data.facing) setFacing(data.facing);

    if (data.sdp && data.sdp.type === "offer") {
      pcRef.current?.close();
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      pcRef.current = pc;

      pc.ontrack = (e) => setStream(e.streams[0]);
      pc.onicecandidate = (e) =>
        e.candidate && socket.emit("signal", { candidate: e.candidate });
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") {
          setState("connected");
          setError("");
        }
        if (pc.connectionState === "disconnected") setState("connecting");
        if (pc.connectionState === "failed") {
          setState("error");
          setError(
            "Could not connect the phone. Try the same Wi-Fi on both devices.",
          );
        }
      };

      await pc.setRemoteDescription(data.sdp);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("signal", { sdp: pc.localDescription });
    } else if (data.candidate && pcRef.current) {
      await pcRef.current.addIceCandidate(data.candidate);
    }
  }, []);

  const begin = useCallback(() => {
    pcRef.current?.close();
    pcRef.current = null;
    socketRef.current?.disconnect();
    setStream(null);
    setCode("");
    setError("");
    setState("waiting");

    const socket = createSocket();
    socketRef.current = socket;

    socket.on("connect", () => {
      setError("");
      setStream(null);
      setState("waiting");
      socket.emit(
        "room:create",
        { token: localStorage.getItem("fb_token") },
        (res) => {
          if (res?.error) {
            setError(res.error);
            setState("error");
            return;
          }
          setCode(res.code);
        },
      );
    });

    socket.on("connect_error", () => {
      setError("Cannot reach the server. It may be waking up, wait a minute.");
      setState("error");
    });

    socket.on("peer:joined", () => setState("connecting"));

    socket.on("peer:left", () => {
      pcRef.current?.close();
      pcRef.current = null;
      setStream(null);
      setState("waiting");
    });

    socket.on("signal", (data) => {
      // handle messages one by one so the order is always correct
      chainRef.current = chainRef.current
        .then(() => handleSignal(socket, data))
        .catch(console.error);
    });
  }, [handleSignal]);

  const end = useCallback(() => {
    pcRef.current?.close();
    pcRef.current = null;
    socketRef.current?.disconnect();
    socketRef.current = null;
    setStream(null);
    setCode("");
    setError("");
    setState("idle");
  }, []);

  useEffect(
    () => () => {
      pcRef.current?.close();
      socketRef.current?.disconnect();
    },
    [],
  );

  return { code, state, stream, facing, error, begin, end };
}