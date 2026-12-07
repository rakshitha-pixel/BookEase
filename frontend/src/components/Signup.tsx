import { useState } from "react";
import type { FormEvent } from "react";
import api, { getErrorMessage } from "../services/api";

interface Props { onSwitch: () => void; }

export default function Signup({ onSwitch }: Props) {
  const [name, setName] = useState(""); const [email, setEmail] = useState("");
  const [password, setPassword] = useState(""); const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState(""); const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSignup(e: FormEvent) {
    e.preventDefault(); setMessage(""); setLoading(true);
    try {
      await api.post("/auth/signup", { name: name.trim(), email: email.trim(), password });
      setSuccess(true); setMessage("Your account is ready. Please sign in.");
    } catch (error) { setMessage(getErrorMessage(error)); }
    finally { setLoading(false); }
  }

  return (
    <main className="auth-page">
      <section className="auth-showcase">
        <div className="brand-lockup"><span className="brand-mark">B</span><span>BookEase</span></div>
        <div className="showcase-copy">
          <span className="eyebrow light">A BETTER WAY TO PLAN</span>
          <h1>Your schedule,<br/><em>in good hands.</em></h1>
          <p>Bring your appointments together in one simple, welcoming space.</p>
          <div className="showcase-note"><span>✦</span> Start with a few details. We’ll take it from there.</div>
        </div>
        <div className="showcase-orbit orbit-one"></div><div className="showcase-orbit orbit-two"></div>
        <span className="showcase-sparkle sparkle-one">✳</span><span className="showcase-sparkle sparkle-two">✦</span>
      </section>
      <section className="auth-side">
        <div className="auth-card">
          <div className="mobile-brand"><span className="brand-mark">B</span> BookEase</div>
          <span className="eyebrow">GET STARTED</span>
          <h2>Create your account.</h2>
          <p className="auth-intro">A few details and you’re on your way.</p>
          <form onSubmit={handleSignup} className="auth-form">
            <label htmlFor="signup-name">Full name</label>
            <input id="signup-name" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" autoComplete="name" required />
            <label htmlFor="signup-email">Email address</label>
            <input id="signup-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required />
            <label htmlFor="signup-password">Password</label>
            <div className="password-wrap">
              <input id="signup-password" type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="Create a password" autoComplete="new-password" minLength={6} required />
              <button type="button" className="text-button password-toggle" onClick={() => setShowPassword(v => !v)}>{showPassword ? "Hide" : "Show"}</button>
            </div>
            {message && <p className={`feedback ${success ? "success" : "error"}`} role="status">{message}</p>}
            {success ? <button type="button" className="primary-button full-button" onClick={onSwitch}>Continue to sign in <span>→</span></button> :
              <button className="primary-button full-button" disabled={loading}>{loading ? "Creating account…" : "Create account"} <span>→</span></button>}
          </form>
          <p className="auth-switch">Already have an account? <button className="text-button" onClick={onSwitch}>Sign in</button></p>
          <p className="auth-footnote">Your appointments, thoughtfully organized.</p>
        </div>
      </section>
    </main>
  );
}
