import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import PasswordInput from "../components/PasswordInput";
import { notify } from "../notify";
import "./Login.css";

export default function PasswordRecovery({ reset = false }) {
  const navigate = useNavigate();
  const token = useLocation().hash.slice(1);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState("");
  const [error, setError] = useState("");
  const validLink = /^[a-f0-9]{64}$/.test(token);

  async function submit(event) {
    event.preventDefault();
    const { email, newPassword, confirm } = Object.fromEntries(new FormData(event.currentTarget));
    if (reset && newPassword !== confirm) return setError("New passwords do not match.");
    setBusy(true);
    setError("");
    try {
      const path = reset ? "reset-password" : "forgot-password";
      const response = await fetch("/api/auth/" + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reset ? { token, newPassword } : { email }),
      });
      const data = await response.json();
      if (!response.ok) return setError(data.message || "Please try again.");
      if (!reset) return setSent(data.message);
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      notify(data.message);
      navigate("/login", { replace: true });
    } catch {
      setError("Unable to reach PawConnect. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <Navbar />
    <main className="auth-page">
      <section className="auth-card">
        <span className="auth-label">ACCOUNT RECOVERY</span>
        <h1>{reset ? "Reset password" : sent ? "Check your email" : "Forgot password?"}</h1>
        {sent ? <>
          <p role="status">{sent} Check your spam folder too. The link expires in 15 minutes.</p>
          <button className="recovery-link" onClick={() => setSent("")}>Try another email or resend after 1 minute</button>
        </> : reset && !validLink ? <p role="alert">This reset link is incomplete or invalid.</p> :
          <form onSubmit={submit}>
            {reset ? <>
              <div className="form-group">
                <label htmlFor="newPassword">New password</label>
                <PasswordInput name="newPassword" id="newPassword" required minLength={8}
                  autoComplete="new-password" aria-describedby="reset-help" />
                <small id="reset-help">At least 8 characters including uppercase, lowercase and a symbol. Maximum 72 bytes.</small>
              </div>
              <div className="form-group">
                <label htmlFor="confirm">Confirm new password</label>
                <PasswordInput name="confirm" id="confirm" required minLength={8} autoComplete="new-password" />
              </div>
            </> : <div className="form-group">
              <label htmlFor="email">Account email</label>
              <input type="email" name="email" id="email" autoComplete="email" placeholder="Enter your login email" required />
              <small>Use the email you sign in with, including for shelter and admin accounts.</small>
            </div>}
            {error && <div className="error-message" role="alert">{error}</div>}
            <button className="auth-btn" disabled={busy}>
              {busy ? "Please wait…" : reset ? "Reset password" : "Send reset link"}
            </button>
          </form>}
        {reset && <p className="auth-footer"><Link to="/forgot-password">Request a new link</Link></p>}
        <p className="auth-footer"><Link to="/login">Back to login</Link></p>
      </section>
    </main>
  </>;
}
