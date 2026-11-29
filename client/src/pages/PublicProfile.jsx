import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api";
import ProgressChart from "../components/ProgressChart";

const CATEGORY_LABEL = {
    school: "School student",
    college: "College student",
    office: "Office / corporate",
    housewife: "Housewife",
    other: "Member",
};

const PRIVACY_OPTIONS = [
    ["public", "Everyone"],
    ["friends", "Friends only"],
    ["private", "Only me"],
];

function badgeLabel(id) {
    if (id.startsWith("streak-")) return `🔥 ${id.split("-")[1]}-day streak`;
    if (id.startsWith("level-")) {
        const name = id.split("-")[1];
        return `🏅 ${name.charAt(0).toUpperCase() + name.slice(1)}`;
    }
    if (id === "restored-streak") return "♻️ Restored streak";
    return id;
}

export default function PublicProfile() {
    const { id } = useParams();
    const [profile, setProfile] = useState(null);
    const [error, setError] = useState("");
    const [privacy, setPrivacy] = useState(null);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [saveError, setSaveError] = useState("");

    const load = () =>
        api
            .get(`/users/${id}`)
            .then((res) => {
                setProfile(res.data);
                if (res.data.privacy) setPrivacy(res.data.privacy);
            })
            .catch((err) =>
                setError(
                    err.response?.status === 404
                        ? "This user was not found."
                        : "Could not load the profile. The server may be waking up, refresh in a minute."
                )
            );

    useEffect(() => {
        setProfile(null);
        setError("");
        load();
    }, [id]); // eslint-disable-line

    const savePrivacy = async () => {
        setSaving(true);
        setSaved(false);
        setSaveError("");
        try {
            await api.put("/users/me/privacy", privacy);
            setSaved(true);
            await load();
        } catch {
            setSaveError("Could not save. Try again in a minute.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="page">
            <header className="topbar">
                <Link to="/" className="back">← Back</Link>
                <strong>{profile?.isMe ? "My profile" : "Fit profile"}</strong>
                <Link to="/people" className="back">Find people</Link>
            </header>

            {error && <div className="error">{error}</div>}
            {!profile && !error && <p className="muted">Loading profile...</p>}

            {profile && (
                <>
                    <div className="card">
                        <div className="profile-head">
                            <div className="avatar">{profile.name.charAt(0).toUpperCase()}</div>
                            <div>
                                <h2>{profile.name}</h2>
                                <p className="muted">{CATEGORY_LABEL[profile.category]}</p>
                            </div>
                        </div>

                        <div className="stats">
                            <div><b>{profile.levelName}</b><span>Level</span></div>
                            <div><b>{profile.streak.current}</b><span>Streak (best {profile.streak.best})</span></div>
                            <div>
                                <b>{profile.canSeeScore ? profile.fitScore : "🔒"}</b>
                                <span>Fit score</span>
                            </div>
                        </div>
                    </div>

                    <div className="card">
                        <h3>Badges</h3>
                        {profile.badges.length === 0 ? (
                            <p className="muted">No badges yet.</p>
                        ) : (
                            <div className="badges">
                                {profile.badges.map((b) => (
                                    <span key={b.id} className="chip">{badgeLabel(b.id)}</span>
                                ))}
                            </div>
                        )}
                    </div>

                    {profile.canSeeChart ? (
                        <ProgressChart userId={profile.id} />
                    ) : (
                        <div className="card">
                            <h3>Progress</h3>
                            <p className="muted">🔒 {profile.name} keeps their progress chart private.</p>
                        </div>
                    )}

                    {profile.isMe && privacy && (
                        <div className="card">
                            <h3>Privacy settings</h3>
                            <p className="muted">
                                Choose who can see each part of your profile. "Friends only" starts working when the
                                friends feature arrives. Until then it works like "Only me".
                            </p>
                            {[
                                ["score", "Fit score"],
                                ["chart", "Progress chart"],
                                ["posts", "Posts (coming soon)"],
                            ].map(([key, text]) => (
                                <label key={key} className="priv-row">
                                    <span>{text}</span>
                                    <select value={privacy[key]} onChange={(e) => setPrivacy({ ...privacy, [key]: e.target.value })}>
                                        {PRIVACY_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                                    </select>
                                </label>
                            ))}
                            {saveError && <div className="error">{saveError}</div>}
                            {saved && <div className="feedback">Privacy settings saved ✅</div>}
                            <button onClick={savePrivacy} disabled={saving}>{saving ? "Saving..." : "Save privacy settings"}</button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}