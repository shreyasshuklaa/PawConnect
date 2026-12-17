import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import PasswordInput from "../components/PasswordInput";
import BackButton from "../components/BackButton";
import { notify } from "../notify";
import "./Login.css";

export default function ChangePassword() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const token = localStorage.getItem("token");
  if (!token) return <Navigate to="/login" replace />;

  function signOut(message, failed) {
    if (localStorage.getItem("token") !== token) return navigate("/", { replace: true });
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    notify(message, failed);
    navigate("/login", { replace: true });
  }

  async function submit(event) {
    event.preventDefault();
    const { currentPassword, newPassword, confirm } = Object.fromEntries(new FormData(event.currentTarget));
    if (newPassword !== confirm) return setError("New passwords do not match.");
    if (newPassword === currentPassword) return setError("Choose a different new password.");
    setError("");
    setSaving(true);
    try {
      const response = await fetch("/api/auth/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const result = await response.json();
      if (response.status === 401) return signOut("Session expired. Sign in again.", true);
      if (!response.ok) return setError(result.message || "Could not change password.");
      signOut(result.message, false);
    } catch {
      setError("Could not confirm the change. Check your connection.");
    } finally {
      setSaving(false);
    }
  }

  return <>
    <Navbar />
    <main className="auth-page">
      <section className="auth-card">
        <BackButton />
        <h1>Change password</h1>
        <p>You’ll need to sign in again on all devices.</p>
        <form onSubmit={submit}>
          {Object.entries({ currentPassword: "Current password", newPassword: "New password", confirm: "Confirm new password" })
            .map(([name, label]) => (
              <div className="form-group" key={name}>
                <label htmlFor={name}>{label}</label>
                <PasswordInput id={name} name={name} required disabled={saving}
                  minLength={name === "currentPassword" ? undefined : 8}
                  autoComplete={name === "currentPassword" ? "current-password" : "new-password"}
                  aria-describedby={name === "newPassword" ? "password-help" : undefined} />
                {name === "newPassword" && <small id="password-help">
                  Use at least 8 characters with uppercase, lowercase and a symbol. Maximum 72 bytes.
                </small>}
              </div>
            ))}
          {error && <div role="alert" className="error-message">{error}</div>}
          <button className="auth-btn" disabled={saving}>{saving ? "Saving…" : "Update password"}</button>
        </form>
      </section>
    </main>
  </>;
}
