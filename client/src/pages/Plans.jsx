import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";

const GOAL_LABEL = { fat_loss: "Fat loss", muscle_gain: "Muscle gain", stay_fit: "Stay fit" };
const SLOT_LABEL = { breakfast: "Breakfast", lunch: "Lunch", snack: "Snack", dinner: "Dinner" };

export default function Plans() {
    const navigate = useNavigate();
    const [plans, setPlans] = useState(null);
    const [error, setError] = useState("");
    const [tab, setTab] = useState("diet");
    const [dayIdx, setDayIdx] = useState(0);

    useEffect(() => {
        api
            .get("/plans/me")
            .then((res) => setPlans(res.data))
            .catch((err) => {
                if (err.response?.data?.code === "NO_PROFILE") navigate("/profile", { replace: true });
                else setError("Could not load your plans. The server may be waking up, refresh in a minute.");
            });
    }, [navigate]);

    const diet = plans?.diet;
    const day = diet?.meals[dayIdx];

    return (
        <div className="page">
            <header className="topbar">
                <Link to="/" className="back">← Back</Link>
                <strong>My plans</strong>
                <Link to="/profile" className="back">Edit profile</Link>
            </header>

            {error && <div className="error">{error}</div>}
            {!plans && !error && <p className="muted">Building your plans...</p>}

            {plans && (
                <>
                    {plans.safety.notes.map((n, i) => (
                        <div key={i} className={`banner ${plans.safety.needsDoctor && i === 0 ? "warn" : "info"}`}>{n}</div>
                    ))}

                    <div className="tabs">
                        {[["diet", "Diet"], ["workout", "Workout"], ["yoga", "Yoga"]].map(([id, label]) => (
                            <button key={id} className={tab === id ? "tab on" : "tab"} onClick={() => setTab(id)}>{label}</button>
                        ))}
                    </div>

                    {tab === "diet" && (
                        <>
                            <div className="grid">
                                <div className="card stat"><span>Daily calories</span><b>{diet.calories}</b></div>
                                <div className="card stat"><span>Protein</span><b>{diet.macros.protein} g</b></div>
                                <div className="card stat"><span>Carbs</span><b>{diet.macros.carbs} g</b></div>
                                <div className="card stat"><span>Fat</span><b>{diet.macros.fat} g</b></div>
                                <div className="card stat"><span>Water</span><b>{diet.waterLitres} L</b></div>
                                <div className="card stat"><span>Plan goal</span><b>{GOAL_LABEL[diet.goalUsed]}</b></div>
                            </div>
                            <p className="muted">BMI {diet.bmi} · maintenance about {diet.tdee} kcal</p>

                            <div className="day-btns">
                                {diet.meals.map((d, i) => (
                                    <button key={d.day} className={i === dayIdx ? "tab on" : "tab"} onClick={() => setDayIdx(i)}>
                                        {d.day.slice(0, 3)}
                                    </button>
                                ))}
                            </div>

                            <div className="card">
                                <h3>{day.day}</h3>
                                {day.items.map((m) => (
                                    <div key={m.slot} className="meal">
                                        <span className="muted">{SLOT_LABEL[m.slot]}</span>
                                        <b>{m.name}</b>
                                        <span className="muted">Portion {m.portion}x · {m.kcal} kcal · {m.protein} g protein</span>
                                    </div>
                                ))}
                                <p className="muted">Day total: {day.totalKcal} kcal · {day.totalProtein} g protein</p>
                            </div>

                            <div className="card">
                                <h3>Tips</h3>
                                {diet.tips.map((t, i) => <p key={i} className="muted">• {t}</p>)}
                            </div>
                        </>
                    )}

                    {tab === "workout" && (
                        <>
                            <p className="muted">
                                {plans.workout.daysPerWeek} workout days · {GOAL_LABEL[plans.workout.goal]} · {plans.workout.level} level
                            </p>
                            <div className="banner info">{plans.workout.tip}</div>
                            {plans.workout.week.map((d) => (
                                <div key={d.day} className="card">
                                    <h3>{d.day}: {d.title}</h3>
                                    {d.type === "workout" ? (
                                        <>
                                            <p className="muted">{d.minutes} min · Warm-up: {d.warmup}</p>
                                            {d.exercises.map((ex) => (
                                                <div key={ex.id} className="meal">
                                                    <b>{ex.name}</b>
                                                    <span className="muted">{ex.prescription}</span>
                                                    {ex.tracked && <Link className="btn" to="/workout">Start with camera trainer</Link>}
                                                </div>
                                            ))}
                                            <p className="muted">{d.cooldown}</p>
                                        </>
                                    ) : (
                                        <p className="muted">{d.note}</p>
                                    )}
                                </div>
                            ))}
                            <p className="muted">Camera posture checking is available for squats now. More exercises are coming.</p>
                        </>
                    )}

                    {tab === "yoga" &&
                        plans.workout.yoga.map((y) => (
                            <div key={y.id} className="card">
                                <h3>{y.title} · {y.minutes} min</h3>
                                {y.poses.map((p) => <p key={p} className="muted">• {p}</p>)}
                            </div>
                        ))}
                </>
            )}
        </div>
    );
}