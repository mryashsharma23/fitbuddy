import { useEffect, useState } from "react";
import {
    ResponsiveContainer, BarChart, Bar, LineChart, Line,
    XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine,
} from "recharts";
import api from "../api";

const label = (d) => `${d.slice(8)}/${d.slice(5, 7)}`; // 29/11
const axis = { stroke: "#64748b", fontSize: 12 };
const tooltipStyle = {
    backgroundColor: "#0f172a",
    border: "1px solid #334155",
    borderRadius: 8,
    color: "#e2e8f0",
};

export default function ProgressChart({ userId }) {
    const [days, setDays] = useState(30);
    const [data, setData] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        setData(null);
        setError("");
        api
            .get(`/users/${userId}/chart`, { params: { days } })
            .then((res) => setData(res.data))
            .catch((err) =>
                setError(
                    err.response?.data?.code === "PRIVATE"
                        ? "This user keeps their progress chart private."
                        : "Could not load the chart. Try again in a minute."
                )
            );
    }, [userId, days]);

    return (
        <div className="card">
            <h3>Progress</h3>

            <div className="tabs" style={{ marginTop: 0 }}>
                {[7, 30, 90].map((d) => (
                    <button key={d} className={days === d ? "tab on" : "tab"} onClick={() => setDays(d)}>
                        {d} days
                    </button>
                ))}
            </div>

            {error && <p className="muted">{error}</p>}
            {!data && !error && <p className="muted">Loading chart...</p>}

            {data && (
                <>
                    <div className="stats">
                        <div><b>{data.summary.activeDays}</b><span>Active days</span></div>
                        <div><b>{data.summary.totalMinutes}</b><span>Total minutes</span></div>
                        <div><b>{data.summary.avgAccuracy}%</b><span>Avg accuracy</span></div>
                    </div>

                    <p className="muted">Minutes per day (dashed line = daily goal)</p>
                    <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={data.series}>
                            <CartesianGrid stroke="#334155" strokeOpacity={0.4} vertical={false} />
                            <XAxis dataKey="date" tickFormatter={label} interval="preserveStartEnd" minTickGap={24} {...axis} />
                            <YAxis width={32} {...axis} />
                            <Tooltip contentStyle={tooltipStyle} labelFormatter={label} cursor={{ fill: "#0f172a" }} />
                            <ReferenceLine y={data.goalMinutes} stroke="#f59e0b" strokeDasharray="4 4" />
                            <Bar dataKey="minutes" name="Minutes" fill="#22c55e" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>

                    <p className="muted">Posture accuracy (%)</p>
                    <ResponsiveContainer width="100%" height={220}>
                        <LineChart data={data.series}>
                            <CartesianGrid stroke="#334155" strokeOpacity={0.4} vertical={false} />
                            <XAxis dataKey="date" tickFormatter={label} interval="preserveStartEnd" minTickGap={24} {...axis} />
                            <YAxis domain={[0, 100]} width={32} {...axis} />
                            <Tooltip contentStyle={tooltipStyle} labelFormatter={label} />
                            <Line type="monotone" dataKey="accuracy" name="Accuracy %" stroke="#38bdf8" strokeWidth={2} dot={{ r: 3 }} connectNulls={false} />
                        </LineChart>
                    </ResponsiveContainer>
                </>
            )}
        </div>
    );
}