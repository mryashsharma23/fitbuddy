import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

export default function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        setBusy(true);
        try {
            await login(email, password);
            navigate("/");
        } catch (err) {
            setError(err.response?.data?.message || "Could not reach the server. Try again in a minute.");
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="auth-wrap">
            <form className="card" onSubmit={submit}>
                <h1>FITBUDDY</h1>
                <p className="muted">Your AI yoga and home gym trainer</p>
                <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                {error && <div className="error">{error}</div>}
                <button disabled={busy}>{busy ? "Please wait..." : "Login"}</button>
                <p className="muted">New here? <Link to="/register">Create account</Link></p>
            </form>
        </div>
    );
}