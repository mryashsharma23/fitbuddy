import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../AuthContext";
import api from "../api";

function badgeLabel(id) {
    if (id.startsWith("streak-")) return `🔥 ${id.split("-")[1]}-day streak`;
    if (id.startsWith("level-")) {
        const name = id.split("-")[1];
        return `🏅 ${name.charAt(0).toUpperCase() + name.slice(1)}`;
    }
    if (id === "restored-streak") return "♻️ Restored streak";
    return id;
}

function Bar({ value, max }) {
    const pct = Math.min(100, max ? (value / max) * 100 : 0);
    return (
        <div className="bar">
            <div style={{ width: `${pct}%` }} />
        </div>
    );
}

export default function Dashboard() {
    const { user, logout } = useAuth();
    const [stats, setStats] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        api
            .get("/stats/me")
            .then((res) => setStats(res.data))
            .catch(() =>
                setError("Could not load your stats. The server may be waking up, refresh in a minute.")
            );
    }, []);

    const weekMax = stats ? Math.max(20, ...stats.week.map((d) => d.minutes)) : 20;
    const dayName = (date) =>
        new Date(date + "T00:00:00Z").toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });

    return (
        <div className="page">
            <header className="topbar">
                <strong>FITBUDDY</strong>
                <button className="ghost" onClick={logout}>Logout</button>
            </header>

            <h2>Hi, {user.name} 👋</h2>
            {error && <div className="error">{error}</div>}

            {!stats && !error && <p className="muted">Loading your stats...</p>}

            {stats && (
                <>
                    {stats.streak.status === "frozen" && (
                        <div className="banner warn">
                            ❄️ Your streak is frozen. Exercise {stats.today.restoreMinutes} minutes in total today to
                            restore it. You have {stats.streak.daysLeftToRestore} day(s) left.
                        </div>
                    )}
                    {stats.streak.status === "broken" && (
                        <div className="banner warn">
                            Your streak ended. Start a new one today. Your level ({stats.levelName}) is safe.
                        </div>
                    )}

                    <div className="grid">
                        <div className="card stat"><span>Level</span><b>{stats.levelName}</b></div>
                        <div className="card stat"><span>Current streak</span><b>{stats.streak.current} days</b></div>
                        <div className="card stat"><span>Best streak</span><b>{stats.streak.best} days</b></div>
                        <div className="card stat"><span>Fit score</span><b>{stats.fitScore}</b></div>
                    </div>

                    <div className="card">
                        <h3>Today</h3>
                        <Bar value={stats.today.minutes} max={stats.today.goalMinutes} />
                        <p className="muted">
                            {stats.today.minutes} / {stats.today.goalMinutes} min
                            {stats.streak.todayDone ? " · Goal complete ✅" : ""}
                            {stats.today.minutes > 0 ? ` · Accuracy ${stats.today.accuracy}%` : ""}
                        </p>
                        <Link className="btn" to="/workout">Start squat workout</Link>
                    </div>

                    {stats.levelProgress ? (
                        <>
                            <div className="card">
                                <h3>Road to {stats.nextLevelName}</h3>
                                <Bar value={stats.levelProgress.streakDays} max={stats.levelProgress.requiredDays} />
                                <p className="muted">
                                    Streak {stats.levelProgress.streakDays} / {stats.levelProgress.requiredDays} days · Average
                                    accuracy {stats.levelProgress.avgAccuracy}% (need {stats.levelProgress.requiredAccuracy}%)
                                </p>
                            </div>

                            <div className="card">
                                <h3>Community</h3>
                                <p className="muted">See your public fit profile, set your privacy, and find friends.</p>
                                <div className="row">
                                    <Link className="btn" to={`/u/${user.id}`} style={{ flex: 1 }}>My profile</Link>
                                    <Link className="btn ghost-btn" to="/people" style={{ flex: 1 }}>Find people</Link>
                                </div>
                            </div>

                            <div className="card">
                                <h3>Your plans</h3>
                                <p className="muted">A diet plan and workout plan made for your body and goal.</p>
                                <div className="row">
                                    <Link className="btn" to="/plans" style={{ flex: 1 }}>My plans</Link>
                                    <Link className="btn ghost-btn" to="/profile" style={{ flex: 1 }}>Fit profile</Link>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="card"><h3>Legendary reached 🏆</h3></div>
                    )}

                    <div className="card">
                        <h3>Last 7 days</h3>
                        <div className="week">
                            {stats.week.map((d) => (
                                <div key={d.date} className="week-col">
                                    <div className="week-bar">
                                        <div style={{ height: `${Math.min(100, (d.minutes / weekMax) * 100)}%` }} />
                                    </div>
                                    <span>{dayName(d.date)}</span>
                                    <small>{d.minutes}m</small>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="card">
                        <h3>Badges</h3>
                        {stats.badges.length === 0 ? (
                            <p className="muted">No badges yet. Complete a 7-day streak to earn your first one.</p>
                        ) : (
                            <div className="badges">
                                {stats.badges.map((b) => (
                                    <span key={b.id} className="chip">{badgeLabel(b.id)}</span>
                                ))}
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}