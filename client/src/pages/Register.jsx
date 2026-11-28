import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

export default function Register() {
    const { register } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ name: "", email: "", password: "", category: "college" });
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        setBusy(true);
        try {
            await register(form);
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
                <h1>Join FITBUDDY</h1>
                <input name="name" placeholder="Full name" value={form.name} onChange={change} required />
                <input name="email" type="email" placeholder="Email" value={form.email} onChange={change} required />
                <input name="password" type="password" placeholder="Password (min 6 characters)" value={form.password} onChange={change} required minLength={6} />
                <select name="category" value={form.category} onChange={change}>
                    <option value="school">School student</option>
                    <option value="college">College student</option>
                    <option value="office">Office / corporate</option>
                    <option value="housewife">Housewife</option>
                    <option value="other">Other</option>
                </select>
                {error && <div className="error">{error}</div>}
                <button disabled={busy}>{busy ? "Please wait..." : "Create account"}</button>
                <p className="muted">Already have an account? <Link to="/login">Login</Link></p>
            </form>
        </div>
    );
}