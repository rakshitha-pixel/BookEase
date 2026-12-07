import { useState } from "react";
import Login from "./components/login";
import Signup from "./components/Signup";
import Dashboard from "./components/Dashboard";
import "./App.css";

export default function App() {
  const [loggedIn, setLoggedIn] = useState(() => Boolean(sessionStorage.getItem("token")));
  const [showSignup, setShowSignup] = useState(false);

  function handleLogout() {
    sessionStorage.removeItem("token");
    setLoggedIn(false);
    setShowSignup(false);
  }

  if (loggedIn) return <Dashboard onLogout={handleLogout} />;
  if (showSignup) return <Signup onSwitch={() => setShowSignup(false)} />;
  return <Login onLogin={() => setLoggedIn(true)} onSwitch={() => setShowSignup(true)} />;
}
