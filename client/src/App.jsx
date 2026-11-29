import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Workout from "./pages/Workout";
import PhoneCamera from "./pages/PhoneCamera";
import Profile from "./pages/Profile";
import Plans from "./pages/Plans";
import PublicProfile from "./pages/PublicProfile";
import People from "./pages/People";

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="center">Loading...</div>;
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<Protected><Dashboard /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
      <Route path="/workout" element={<Protected><Workout /></Protected>} />
      <Route path="/camera/:code" element={<PhoneCamera />} />
      <Route path="/profile" element={<Protected><Profile /></Protected>} />
      <Route path="/plans" element={<Protected><Plans /></Protected>} />
      <Route path="/u/:id" element={<Protected><PublicProfile /></Protected>} />
      <Route path="/people" element={<Protected><People /></Protected>} />
    </Routes>
  );
}