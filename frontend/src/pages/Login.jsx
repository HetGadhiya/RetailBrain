import { useState } from "react";
import Brand from "../components/Brand";
import { useAuth } from "../context/AuthContext";
import shop from "../styles/shop.svg";

export default function Login() {
  const { signIn, message } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [visible, setVisible] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await signIn({
        organizationId: form.get("organizationId").trim(),
        email: form.get("email").trim(),
        password: form.get("password"),
      });
    } catch (err) {
      setError(
        {
          400: "Check the format of your organization ID and email.",
          401: "Check your organization ID, email and password.",
          403: "Access denied. Check the allowed frontend origin.",
          429: "Too many attempts. Try again later.",
        }[err.response?.status] ||
          "Could not sign in. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <aside>
        <Brand />
        <div className="intro">
          <h1>
            Your store,
            <br />
            at a glance.
          </h1>
          <p>Manage stock, sales and your team in one place.</p>
        </div>
        <img src={shop} alt="" />
      </aside>
      <section>
        <form onSubmit={submit}>
          <div className="kicker">STAFF PORTAL</div>
          <h2>Welcome back</h2>
          <p>Sign in to your RetailBrain account.</p>
          <label htmlFor="org">Organization ID</label>
          <input
            id="org"
            name="organizationId"
            defaultValue="ORG001"
            required
            autoComplete="organization"
          />
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            name="email"
            placeholder="name@yourstore.com"
            autoComplete="username"
            required
          />
          <label htmlFor="password">Password</label>
          <div className="password">
            <input
              id="password"
              name="password"
              type={visible ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              required
            />
            <button
              type="button"
              aria-label={visible ? "Hide password" : "Show password"}
              onClick={() => setVisible(!visible)}
            >
              {visible ? "Hide" : "Show"}
            </button>
          </div>
          {(error || message) && (
            <div className={error ? "error" : "notice"} role="status">
              {error || message}
            </div>
          )}
          <button className="primary" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
            <span aria-hidden="true">→</span>
          </button>
          <small>Need access? Contact your store administrator.</small>
        </form>
      </section>
    </main>
  );
}
