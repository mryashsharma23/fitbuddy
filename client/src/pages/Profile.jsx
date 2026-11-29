import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";

const EMPTY = {
    category: "college", age: "", gender: "male", heightCm: "", weightKg: "",
    goal: "stay_fit", activity: "light", diet: "veg", place: "home", level: "beginner",
    daysPerWeek: 4, minutesPerDay: 30,
    health: { heartCondition: false, chestPain: false, dizziness: false, jointProblem: false, surgeryOrPregnancy: false },
};

const HEALTH_QUESTIONS = [
    ["heartCondition", "Has a doctor ever told you that you have a heart condition?"],
    ["chestPain", "Do you feel chest pain when you exercise?"],
    ["dizziness", "Do you often feel dizzy or faint?"],
    ["jointProblem", "Do you have a bone or joint problem that exercise could make worse?"],
    ["surgeryOrPregnancy", "Are you pregnant, or had a surgery in the last 6 months?"],
];

export default function Profile() {
    const navigate = useNavigate();
    const [form, setForm] = useState(EMPTY);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        api.get("/profile").then((res) => {
            const p = res.data.profile;
            if (p?.completed) setForm({ ...EMPTY, ...p, category: res.data.category, health: { ...EMPTY.health, ...p.health } });
            else setForm((f) => ({ ...f, category: res.data.category || f.category }));
        }).catch(() => { });
    }, []);

    const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
    const toggleHealth = (key) =>
        setForm({ ...form, health: { ...form.health, [key]: !form.health[key] } });

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        setBusy(true);
        try {
            await api.put("/profile", form);
            navigate("/plans");
        } catch (err) {
            setError(err.response?.data?.message || "Could not save. The server may be waking up, try again in a minute.");
        } finally {
            setBusy(false);
        }
    };

    const select = (name, options) => (
        <select name={name} value={form[name]} onChange={change}>
            {options.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
        </select>
    );

    return (
        <div className="page">
            <header className="topbar">
                <Link to="/" className="back">← Back</Link>
                <strong>Fit profile</strong>
                <span style={{ width: 50 }} />
            </header>

            <form className="card" onSubmit={submit}>
                <p className="muted">Tell us about yourself once. We use it to build your diet and workout plans. Your health answers stay private.</p>

                <div className="form-grid">
                    <label>I am a
                        {select("category", [["school", "School student"], ["college", "College student"], ["office", "Office / corporate"], ["housewife", "Housewife"], ["other", "Other"]])}
                    </label>
                    <label>Age
                        <input name="age" type="number" min="10" max="90" value={form.age} onChange={change} required />
                    </label>
                    <label>Gender
                        {select("gender", [["male", "Male"], ["female", "Female"], ["other", "Other"]])}
                    </label>
                    <label>Height (cm)
                        <input name="heightCm" type="number" min="100" max="230" value={form.heightCm} onChange={change} required />
                    </label>
                    <label>Weight (kg)
                        <input name="weightKg" type="number" min="25" max="250" step="0.1" value={form.weightKg} onChange={change} required />
                    </label>
                    <label>Goal
                        {select("goal", [["fat_loss", "Lose fat"], ["muscle_gain", "Build muscle"], ["stay_fit", "Stay fit and healthy"]])}
                    </label>
                    <label>Daily activity (outside workouts)
                        {select("activity", [["sedentary", "Mostly sitting"], ["light", "Light (some walking)"], ["moderate", "Moderate (on my feet a lot)"], ["active", "Very active"]])}
                    </label>
                    <label>Food type
                        {select("diet", [["veg", "Vegetarian"], ["egg", "Vegetarian + eggs"], ["nonveg", "Non-vegetarian"]])}
                    </label>
                    <label>Where will you work out?
                        {select("place", [["home", "At home (no equipment)"], ["gym", "Gym"]])}
                    </label>
                    <label>Fitness level
                        {select("level", [["beginner", "Beginner"], ["intermediate", "Intermediate"], ["advanced", "Advanced"]])}
                    </label>
                    <label>Workout days per week
                        <input name="daysPerWeek" type="number" min="3" max="6" value={form.daysPerWeek} onChange={change} required />
                    </label>
                    <label>Minutes per workout
                        <input name="minutesPerDay" type="number" min="20" max="90" value={form.minutesPerDay} onChange={change} required />
                    </label>
                </div>

                <h3>Quick health check</h3>
                {HEALTH_QUESTIONS.map(([key, text]) => (
                    <label key={key} className="check">
                        <input type="checkbox" checked={form.health[key]} onChange={() => toggleHealth(key)} />
                        <span>{text} <b>(tick if YES)</b></span>
                    </label>
                ))}

                {error && <div className="error">{error}</div>}
                <button disabled={busy}>{busy ? "Saving..." : "Save and make my plans"}</button>
            </form>
        </div>
    );
}