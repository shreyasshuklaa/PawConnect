import { useState } from "react";
import "./PasswordInput.css";

export default function PasswordInput(props) {
  const [visible, setVisible] = useState(false);
  const action = visible ? "Hide password" : "Show password";

  return (
    <div className="password-field">
      <input {...props} type={visible ? "text" : "password"} />
      <button type="button" aria-label={action} title={action}
        onClick={() => setVisible(current => !current)}>
        <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24"
          fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
          <circle cx="12" cy="12" r="3" />
          {visible && <path d="M3 3L21 21" />}
        </svg>
      </button>
    </div>
  );
}
