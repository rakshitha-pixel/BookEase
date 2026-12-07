import { useState } from "react";
import type { FormEvent } from "react";
import api, { getErrorMessage } from "../services/api";

interface Props { onLogin: () => void; onSwitch: () => void; }

export default function Login({ onLogin, onSwitch }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: FormEvent) {
    e.preventDefault(); setMessage(""); setLoading(true);
    try {
      const response = await api.post("/auth/login", { email: email.trim(), password });
      sessionStorage.setItem("token", response.data.token);
      onLogin();
    } catch (error) { setMessage(getErrorMessage(error)); }
    finally { setLoading(false); }
  }

  return (
    <main className="auth-page">
      <section className="auth-showcase">
        <div className="brand-lockup"><span className="brand-mark">B</span><span>BookEase</span></div>
        <div className="showcase-copy">
          <span className="eyebrow light">YOUR TIME, WELL SPENT</span>
          <h1>Make time for<br/><em>what matters.</em></h1>
          <p>A calmer way to plan your appointments. Book, manage, and keep your day moving.</p>
          <div className="showcase-note"><span>✦</span> Simple scheduling. A little more peace of mind.</div>
        </div>
        <div className="showcase-orbit orbit-one"></div><div className="showcase-orbit orbit-two"></div>
        <span className="showcase-sparkle sparkle-one">✳</span><span className="showcase-sparkle sparkle-two">✦</span>
      </section>
      <section className="auth-side">
        <div className="auth-card">
          <div className="mobile-brand"><span className="brand-mark">B</span> BookEase</div>
          <span className="eyebrow">WELCOME BACK</span>
          <h2>Good to see you.</h2>
          <p className="auth-intro">Sign in to pick up right where you left off.</p>
          <form onSubmit={handleLogin} className="auth-form">
            <label htmlFor="login-email">Email address</label>
            <input id="login-email" type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required />
            <label htmlFor="login-password">Password</label>
            <div className="password-wrap">
              <input id="login-password" type={showPassword ? "text" : "password"} placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required />
              <button type="button" className="text-button password-toggle" onClick={() => setShowPassword(v => !v)}>{showPassword ? "Hide" : "Show"}</button>
            </div>
            {message && <p className="feedback error" role="alert">{message}</p>}
            <button className="primary-button full-button" disabled={loading}>{loading ? "Signing you in…" : "Sign in"} <span>→</span></button>
          </form>
          <p className="auth-switch">New to BookEase? <button className="text-button" onClick={onSwitch}>Create an account</button></p>
          <p className="auth-footnote">A more thoughtful way to manage your time.</p>
        </div>
      </section>
    </main>
  );
}
