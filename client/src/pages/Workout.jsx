import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PoseLandmarker, FilesetResolver, DrawingUtils } from "@mediapipe/tasks-vision";
import { QRCodeSVG } from "qrcode.react";
import api from "../api";
import { SquatAnalyzer } from "../pose/squat";
import { useVoice } from "../hooks/useVoice";
import { usePhoneLink } from "../hooks/usePhoneLink";

const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const MODEL =
    "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

async function createLandmarker() {
    const vision = await FilesetResolver.forVisionTasks(WASM);
    const make = (delegate) =>
        PoseLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: MODEL, delegate },
            runningMode: "VIDEO",
            numPoses: 1,
        });
    try {
        return await make("GPU");
    } catch {
        return await make("CPU"); // some phones do not support GPU
    }
}

function readableError(err) {
    if (err?.name === "NotAllowedError")
        return "Camera permission was denied. Allow camera access in your browser settings and try again.";
    if (err?.name === "NotFoundError") return "No camera found on this device.";
    if (err?.name === "NotReadableError")
        return "The camera is being used by another app. Close it and try again.";
    return err?.message || "Something went wrong. Please try again.";
}

function resultMessage(res) {
    const s = res.stats;
    const goalLeft = Math.max(0, Math.ceil(s.today.goalMinutes - s.today.minutes));
    const restoreLeft = Math.max(0, Math.ceil(s.today.restoreMinutes - s.today.minutes));
    switch (res.result) {
        case "level_up":
            return `🎉 Level up! You are now ${s.levelName}!`;
        case "restored":
            return `✅ Streak restored! Current streak: ${s.streak.current} days`;
        case "streak_reset":
            return `Your old streak ended, but a new one starts today. Streak: ${s.streak.current} day`;
        case "counted":
            return `✅ Today's goal complete! Streak: ${s.streak.current} days`;
        case "already_counted":
            return "Today's goal was already complete. Extra points added!";
        case "restore_needed":
            return `Your streak is frozen. Exercise ${s.today.restoreMinutes} minutes in total today to restore it (${restoreLeft} min to go).`;
        case "not_enough_minutes":
            return `${goalLeft} more minute(s) of exercise to complete today's ${s.today.goalMinutes}-minute goal.`;
        default:
            return "";
    }
}

export default function Workout() {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const landmarkerRef = useRef(null);
    const drawRef = useRef(null);
    const streamRef = useRef(null);
    const rafRef = useRef(0);
    const analyzerRef = useRef(new SquatAnalyzer());
    const runningRef = useRef(false);
    const lastTimeRef = useRef(0);
    const lastVideoTimeRef = useRef(-1);
    const visibleMsRef = useRef(0);
    const statsAtRef = useRef(0);
    const holdUntilRef = useRef(0);
    const metricsRef = useRef({ angle: 0, lean: 0 });
    const savingRef = useRef(false);

    const [status, setStatus] = useState("idle"); // idle | loading | running
    const [error, setError] = useState("");
    const [facing, setFacing] = useState("user"); // user = front camera
    const [feedback, setFeedback] = useState("");
    const [stats, setStats] = useState({ reps: 0, accuracy: 0, seconds: 0, angle: 0, lean: 0 });
    const [summary, setSummary] = useState(null);
    const [save, setSave] = useState({ state: "idle", data: null, message: "" }); // idle | saving | saved | error | short

    const { speak, enabled, setEnabled, stop: stopVoice } = useVoice();
    const speakRef = useRef(speak);
    speakRef.current = speak;

    // phone camera
    const [source, setSource] = useState("device"); // "device" | "phone"
    const phone = usePhoneLink();
    const phoneLink = phone.code ? `${window.location.origin}/camera/${phone.code}` : "";

    const chooseSource = (s) => {
        if (status !== "idle") return;
        setError("");
        setSource(s);
        if (s === "phone") phone.begin();
        else phone.end();
    };

    // if the phone reconnects while exercising, use the new video stream
    useEffect(() => {
        if (source === "phone" && status === "running" && phone.stream && videoRef.current) {
            videoRef.current.srcObject = phone.stream;
            videoRef.current.play().catch(() => { });
            lastVideoTimeRef.current = -1;
        }
    }, [phone.stream]); // eslint-disable-line

    const stopCamera = () => {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        if (videoRef.current) videoRef.current.srcObject = null;
    };

    const openCamera = async (mode) => {
        stopCamera();
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: mode }, width: { ideal: 640 }, height: { ideal: 480 } },
            audio: false,
        });
        streamRef.current = stream;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
    };

    const handleAnalysis = (r, now) => {
        const dt = lastTimeRef.current ? Math.min(now - lastTimeRef.current, 200) : 0;
        lastTimeRef.current = now;
        const say = speakRef.current;
        const a = analyzerRef.current;

        if (r.visible) {
            visibleMsRef.current += dt; // only time when the person is in the camera
            metricsRef.current = { angle: Math.round(r.angle), lean: Math.round(r.lean) };
        }

        const hold = (ms) => {
            holdUntilRef.current = now + ms;
        };

        switch (r.event) {
            case "not_visible":
                setFeedback("Step back and stand sideways so your full body is visible");
                say("Please step back so I can see your full body", { key: "vis", gap: 7000 });
                break;
            case "back_warning":
                setFeedback("Keep your chest up and back straight");
                say("Keep your back straight", { key: "back", gap: 4000 });
                break;
            case "rep_perfect": {
                const praise = a.goodReps === 1 || a.goodReps % 3 === 0 ? ". Great form!" : "";
                setFeedback(`Rep ${a.reps}: perfect form! 🔥`);
                say(`${a.reps}${praise}`, { key: "rep", gap: 0, interrupt: true });
                hold(1500);
                break;
            }
            case "rep_ok":
                setFeedback(`Rep ${a.reps} counted. Keep your back straighter`);
                say(`${a.reps}. Keep your chest up`, { key: "rep", gap: 0, interrupt: true });
                hold(1500);
                break;
            case "rep_shallow":
                setFeedback("Go a little lower next time");
                say("Go lower", { key: "low", gap: 3000, interrupt: true });
                hold(1500);
                break;
            default:
                if (r.visible && now > holdUntilRef.current) {
                    setFeedback(r.phase === "down" ? "Good! Now push up" : "Squat down slowly");
                }
        }

        // update numbers on screen 3 times a second (not every frame)
        if (now - statsAtRef.current > 300) {
            statsAtRef.current = now;
            setStats({
                reps: a.reps,
                accuracy: a.accuracy,
                seconds: Math.floor(visibleMsRef.current / 1000),
                ...metricsRef.current,
            });
        }
    };

    const loop = () => {
        if (!runningRef.current) return;
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const landmarker = landmarkerRef.current;

        if (video && canvas && landmarker && video.readyState >= 2 && video.currentTime !== lastVideoTimeRef.current) {
            lastVideoTimeRef.current = video.currentTime;
            const w = video.videoWidth;
            const h = video.videoHeight;
            if (canvas.width !== w) canvas.width = w;
            if (canvas.height !== h) canvas.height = h;

            const ctx = canvas.getContext("2d");
            ctx.clearRect(0, 0, w, h);

            const now = performance.now();
            const result = landmarker.detectForVideo(video, now);
            const landmarks = result.landmarks?.[0];

            if (landmarks) {
                drawRef.current.drawConnectors(landmarks, PoseLandmarker.POSE_CONNECTIONS, {
                    color: "#22c55e",
                    lineWidth: 3,
                });
                drawRef.current.drawLandmarks(landmarks, { color: "#ffffff", radius: 3 });
                handleAnalysis(analyzerRef.current.update(landmarks, w, h), now);
            } else {
                handleAnalysis({ visible: false, event: "not_visible" }, now);
            }
        }
        rafRef.current = requestAnimationFrame(loop);
    };

    const saveSession = async (s) => {
        if (savingRef.current) return;
        if (s.seconds < 20) {
            setSave({ state: "short", data: null, message: "" });
            return;
        }
        savingRef.current = true;
        setSave({ state: "saving", data: null, message: "" });
        try {
            const res = await api.post("/workouts", {
                exercise: "squat",
                seconds: s.seconds,
                reps: s.reps,
                accuracy: s.accuracy,
            });
            setSave({ state: "saved", data: res.data, message: "" });
        } catch (err) {
            setSave({
                state: "error",
                data: null,
                message:
                    err.response?.data?.message ||
                    "Could not save. The server may be waking up, wait a few seconds and tap Retry.",
            });
        } finally {
            savingRef.current = false;
        }
    };

    const start = async () => {
        setError("");
        setSummary(null);
        setSave({ state: "idle", data: null, message: "" });
        setStatus("loading");
        try {
            if (source === "device" && !navigator.mediaDevices?.getUserMedia) {
                throw new Error("Camera is not supported here. Use Chrome or Safari on an HTTPS link.");
            }
            if (!landmarkerRef.current) landmarkerRef.current = await createLandmarker();

            if (source === "phone") {
                if (!phone.stream) {
                    throw new Error("Connect your phone first: scan the QR code and tap Start camera on your phone.");
                }
                videoRef.current.srcObject = phone.stream;
                await videoRef.current.play();
            } else {
                await openCamera(facing);
            }

            drawRef.current = new DrawingUtils(canvasRef.current.getContext("2d"));
            analyzerRef.current.reset();
            visibleMsRef.current = 0;
            lastTimeRef.current = 0;
            lastVideoTimeRef.current = -1;
            holdUntilRef.current = 0;
            setStats({ reps: 0, accuracy: 0, seconds: 0, angle: 0, lean: 0 });
            setFeedback("Stand sideways so your full body is visible");

            runningRef.current = true;
            setStatus("running");
            speakRef.current("Get ready. Stand sideways, full body in view.", { key: "start", gap: 0 });
            loop();
        } catch (err) {
            console.error(err);
            setError(readableError(err));
            runningRef.current = false;
            stopCamera();
            setStatus("idle");
        }
    };

    const stop = () => {
        runningRef.current = false;
        cancelAnimationFrame(rafRef.current);
        stopCamera(); // phone stream is not touched here, it stays connected
        stopVoice();
        const a = analyzerRef.current;
        const s = {
            reps: a.reps,
            goodReps: a.goodReps,
            accuracy: a.accuracy,
            seconds: Math.floor(visibleMsRef.current / 1000),
        };
        setSummary(s);
        setStatus("idle");
        saveSession(s);
    };

    const flip = async () => {
        const next = facing === "user" ? "environment" : "user";
        setFacing(next);
        if (runningRef.current) {
            try {
                await openCamera(next);
                lastVideoTimeRef.current = -1;
            } catch (err) {
                setError(readableError(err));
            }
        }
    };

    useEffect(() => {
        return () => {
            runningRef.current = false;
            cancelAnimationFrame(rafRef.current);
            stopCamera();
            if ("speechSynthesis" in window) window.speechSynthesis.cancel();
            landmarkerRef.current?.close();
        };
    }, []);

    const mirror = (source === "phone" ? phone.facing : facing) === "user" ? "mirror" : "";

    return (
        <div className="page">
            <header className="topbar">
                <Link to="/" className="back">← Back</Link>
                <strong>Squat Trainer</strong>
                <span style={{ width: 50 }} />
            </header>

            {/* Camera source */}
            <div className="card">
                <h3>Camera source</h3>
                <div className="row">
                    <button
                        className={source === "device" ? "" : "ghost"}
                        onClick={() => chooseSource("device")}
                        disabled={status !== "idle"}
                    >
                        This device
                    </button>
                    <button
                        className={source === "phone" ? "" : "ghost"}
                        onClick={() => chooseSource("phone")}
                        disabled={status !== "idle"}
                    >
                        Use my phone as camera
                    </button>
                </div>

                {source === "phone" && (
                    <div className="pair">
                        {phone.state === "connected" ? (
                            <div className="feedback" style={{ width: "100%" }}>Phone camera connected ✅</div>
                        ) : phone.code ? (
                            <>
                                <QRCodeSVG value={phoneLink} size={160} bgColor="#ffffff" fgColor="#000000" includeMargin />
                                <div>
                                    <p className="muted">
                                        On your phone, scan this QR code (or open the link), then tap <b>Start camera</b>.
                                    </p>
                                    <p className="code">{phone.code}</p>
                                    <p className="muted" style={{ wordBreak: "break-all" }}>{phoneLink}</p>
                                    <p className="muted">
                                        {phone.state === "connecting" ? "Phone found, connecting..." : "Waiting for phone..."}
                                    </p>
                                </div>
                            </>
                        ) : (
                            phone.state !== "error" && <p className="muted">Getting a pairing code...</p>
                        )}
                        {phone.state === "error" && (
                            <div className="error" style={{ width: "100%" }}>{phone.error}</div>
                        )}
                    </div>
                )}
            </div>

            {/* Camera + workout */}
            <div className="card">
                <div className="cam">
                    <video ref={videoRef} playsInline muted className={mirror} />
                    <canvas ref={canvasRef} className={mirror} />
                    {status !== "running" && (
                        <div className="cam-overlay">
                            {status === "loading" ? "Loading AI model and camera..." : "Camera is off"}
                        </div>
                    )}
                </div>

                {error && <div className="error">{error}</div>}
                {source === "phone" && status === "running" && phone.state !== "connected" && (
                    <div className="error">Phone camera disconnected. Reconnect it to continue.</div>
                )}
                {status === "running" && <div className="feedback">{feedback}</div>}

                <div className="stats">
                    <div><b>{stats.reps}</b><span>Reps</span></div>
                    <div><b>{stats.accuracy}%</b><span>Accuracy</span></div>
                    <div><b>{stats.seconds}s</b><span>Active time</span></div>
                </div>

                {status === "running" && (
                    <p className="muted center-text">
                        Knee angle {stats.angle}° · Back lean {stats.lean}°
                    </p>
                )}

                <div className="row">
                    {status === "running" ? (
                        <button className="danger" onClick={stop}>Stop and save</button>
                    ) : (
                        <button
                            onClick={start}
                            disabled={status === "loading" || (source === "phone" && phone.state !== "connected")}
                        >
                            {status === "loading" ? "Loading..." : "Start squats"}
                        </button>
                    )}
                    {source === "device" && (
                        <button className="ghost" onClick={flip}>Flip camera</button>
                    )}
                    <button className="ghost" onClick={() => setEnabled(!enabled)}>
                        {enabled ? "Voice: On" : "Voice: Off"}
                    </button>
                </div>
            </div>

            {summary && status === "idle" && (
                <div className="card">
                    <h3>Session summary</h3>
                    <p className="muted">
                        {summary.reps} reps ({summary.goodReps} with perfect form) · {summary.accuracy}% accuracy ·{" "}
                        {summary.seconds}s active
                    </p>

                    {save.state === "saving" && <p className="muted">Saving your workout...</p>}

                    {save.state === "short" && (
                        <p className="muted">
                            Workouts shorter than 20 seconds of exercise are not saved. Keep going next time!
                        </p>
                    )}

                    {save.state === "error" && (
                        <>
                            <div className="error">{save.message}</div>
                            <button onClick={() => saveSession(summary)}>Retry save</button>
                        </>
                    )}

                    {save.state === "saved" && save.data && (
                        <>
                            <div className="feedback">{resultMessage(save.data) || "Workout saved ✅"}</div>
                            <p className="muted">
                                +{save.data.points} fit score · Total {save.data.stats.fitScore} · Today{" "}
                                {save.data.stats.today.minutes} / {save.data.stats.today.goalMinutes} min
                            </p>
                            <Link className="btn" to="/">Go to dashboard</Link>
                        </>
                    )}
                </div>
            )}

            <div className="card">
                <h3>Setup tips</h3>
                <p className="muted">
                    1. Stand <b>sideways</b> to the camera, 2 to 3 metres away.<br />
                    2. Keep your whole body in view, from head to ankles.<br />
                    3. Use good light, and keep the camera at hip height.<br />
                    4. Laptop camera not working? Choose <b>Use my phone as camera</b> and scan the QR code.<br />
                    5. Using FITBUDDY directly on your phone? Just tap Start, and use "Flip camera" for the back camera.<br />
                    6. Press <b>Stop and save</b> when you finish, or your workout will not be saved.
                </p>
            </div>
        </div>
    );
}