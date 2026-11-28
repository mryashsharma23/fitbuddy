import { useAuth } from "../AuthContext";
import { Link } from "react-router-dom";

const LEVELS = ["Newcomer", "Beginner", "Intermediate", "Advance", "Pro", "Legendary"];

export default function Dashboard() {
    const { user, logout } = useAuth();

    return (
        <div className="page">
            <header className="topbar">
                <strong>FITBUDDY</strong>
                <button className="ghost" onClick={logout}>Logout</button>
            </header>

            <h2>Hi, {user.name} 👋</h2>

            <div className="grid">
                <div className="card stat"><span>Level</span><b>{LEVELS[user.currentLevel]}</b></div>
                <div className="card stat"><span>Current streak</span><b>{user.currentStreak} days</b></div>
                <div className="card stat"><span>Fit score</span><b>{user.fitScore}</b></div>
            </div>

            <div className="card">
                <h3>Start your workout</h3>
                <p className="muted">The camera checks your posture and guides you by voice.</p>
                <Link className="btn" to="/workout">Start squat workout</Link>
            </div>
        </div>
    );
}