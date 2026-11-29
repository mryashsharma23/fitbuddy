import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

export default function People() {
    const [q, setQ] = useState("");
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (q.trim().length < 2) {
            setUsers([]);
            setError("");
            return;
        }
        setLoading(true);
        const timer = setTimeout(() => {
            api
                .get("/users/search", { params: { q: q.trim() } })
                .then((res) => {
                    setUsers(res.data.users);
                    setError("");
                })
                .catch(() => setError("Search failed. The server may be waking up, try again."))
                .finally(() => setLoading(false));
        }, 400); // wait until the user stops typing
        return () => clearTimeout(timer);
    }, [q]);

    return (
        <div className="page">
            <header className="topbar">
                <Link to="/" className="back">← Back</Link>
                <strong>Find people</strong>
                <span style={{ width: 50 }} />
            </header>

            <div className="card">
                <input placeholder="Search by name (at least 2 letters)" value={q} onChange={(e) => setQ(e.target.value)} />
                {error && <div className="error">{error}</div>}
                {loading && <p className="muted">Searching...</p>}
                {!loading && q.trim().length >= 2 && users.length === 0 && !error && (
                    <p className="muted">No users found.</p>
                )}
                {users.map((u) => (
                    <Link key={u.id} to={`/u/${u.id}`} className="person">
                        <div className="avatar small">{u.name.charAt(0).toUpperCase()}</div>
                        <div>
                            <b>{u.name}</b>
                            <div className="muted">{u.levelName}</div>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
}