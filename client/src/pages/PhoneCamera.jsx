import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { createSocket, ICE_SERVERS } from "../socket";

function readableError(err) {
    if (err?.name === "NotAllowedError")
        return "Camera permission was denied. Allow camera access in your browser settings.";
    if (err?.name === "NotFoundError") return "No camera found on this device.";
    if (err?.name === "NotReadableError") return "Camera is being used by another app.";
    return err?.message || "Something went wrong. Please try again.";
}

export default function PhoneCamera() {
    const { code } = useParams();
    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const socketRef = useRef(null);
    const pcRef = useRef(null);
    const wakeRef = useRef(null);
    const chainRef = useRef(Promise.resolve());
    const facingRef = useRef("environment");

    const [status, setStatus] = useState("idle"); // idle | connecting | live | error
    const [message, setMessage] = useState("");
    const [facing, setFacing] = useState("environment");

    const getStream = (mode) =>
        navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: { ideal: mode },
                width: { ideal: 640 },
                height: { ideal: 480 },
                frameRate: { ideal: 24, max: 30 },
            },
            audio: false,
        });

    const connectPeer = async (socket) => {
        pcRef.current?.close();
        const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
        pcRef.current = pc;
        streamRef.current.getTracks().forEach((t) => pc.addTrack(t, streamRef.current));

        pc.onicecandidate = (e) => e.candidate && socket.emit("signal", { candidate: e.candidate });
        pc.onconnectionstatechange = () => {
            if (pc.connectionState === "connected") {
                setStatus("live");
                setMessage("");
            }
            if (pc.connectionState === "disconnected") setMessage("Connection lost. Trying to reconnect...");
            if (pc.connectionState === "failed") {
                setStatus("error");
                setMessage("Could not connect to the laptop. Try the same Wi-Fi on both devices.");
            }
        };

        socket.emit("signal", { facing: facingRef.current });
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit("signal", { sdp: pc.localDescription });
    };

    const stopAll = () => {
        pcRef.current?.close();
        pcRef.current = null;
        socketRef.current?.disconnect();
        socketRef.current = null;
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        wakeRef.current?.release?.().catch(() => { });
        wakeRef.current = null;
        if (videoRef.current) videoRef.current.srcObject = null;
        setStatus("idle");
    };

    const start = async () => {
        setMessage("");
        setStatus("connecting");
        try {
            if (!navigator.mediaDevices?.getUserMedia) {
                throw new Error("Camera is not supported here. Open this link in Chrome or Safari.");
            }
            const stream = await getStream(facingRef.current);
            streamRef.current = stream;
            videoRef.current.srcObject = stream;
            await videoRef.current.play();

            // keep the phone screen on while streaming
            try {
                wakeRef.current = await navigator.wakeLock?.request("screen");
            } catch { }

            const socket = createSocket();
            socketRef.current = socket;

            socket.on("connect", () => {
                socket.emit("room:join", { code }, (res) => {
                    if (res?.error) {
                        setStatus("error");
                        setMessage(`${res.error}. Create a new code on your laptop and scan again.`);
                        return;
                    }
                    connectPeer(socket).catch((e) => {
                        console.error(e);
                        setStatus("error");
                        setMessage("Could not start the connection.");
                    });
                });
            });

            socket.on("connect_error", () => setMessage("Cannot reach the server. Wait a minute and try again."));
            socket.on("peer:left", () => {
                setStatus("connecting");
                setMessage("Laptop disconnected. Waiting...");
            });

            socket.on("signal", (data) => {
                chainRef.current = chainRef.current
                    .then(async () => {
                        const pc = pcRef.current;
                        if (!pc) return;
                        if (data.sdp) await pc.setRemoteDescription(data.sdp);
                        if (data.candidate) await pc.addIceCandidate(data.candidate);
                    })
                    .catch(console.error);
            });
        } catch (err) {
            console.error(err);
            stopAll();
            setStatus("error");
            setMessage(readableError(err));
        }
    };

    const flip = async () => {
        const next = facingRef.current === "user" ? "environment" : "user";
        try {
            const newStream = await getStream(next);
            const newTrack = newStream.getVideoTracks()[0];
            const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === "video");
            if (sender) await sender.replaceTrack(newTrack);
            streamRef.current?.getTracks().forEach((t) => t.stop());
            streamRef.current = newStream;
            videoRef.current.srcObject = newStream;
            facingRef.current = next;
            setFacing(next);
            socketRef.current?.emit("signal", { facing: next });
        } catch (err) {
            setMessage(readableError(err));
        }
    };

    useEffect(() => stopAll, []); // eslint-disable-line

    return (
        <div className="auth-wrap">
            <div className="card">
                <h1>FITBUDDY Camera</h1>
                <p className="muted">
                    Pairing code: <b>{code}</b>
                </p>

                <div className="cam">
                    <video ref={videoRef} playsInline muted className={facing === "user" ? "mirror" : ""} />
                    {status === "idle" && <div className="cam-overlay">Camera is off</div>}
                </div>

                {status === "live" && (
                    <div className="feedback">Connected to your laptop ✅ Keep this screen open</div>
                )}
                {status === "connecting" && <p className="muted">Connecting...</p>}
                {message && <div className="error">{message}</div>}

                {status === "idle" || status === "error" ? (
                    <button onClick={start}>Start camera</button>
                ) : (
                    <div className="row">
                        <button className="ghost" onClick={flip}>Flip camera</button>
                        <button className="danger" onClick={stopAll}>Stop</button>
                    </div>
                )}

                <p className="muted">
                    Place the phone so your whole body is visible, with you standing sideways to it. Landscape
                    (phone turned sideways) works best. Keep this screen on while you exercise.
                </p>
            </div>
        </div>
    );
}