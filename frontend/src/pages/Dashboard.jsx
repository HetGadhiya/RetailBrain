import { useState } from "react";
import Brand from "../components/Brand";
import { useAuth } from "../context/AuthContext";

const titles = { OWNER: "Admin", MANAGER: "Manager", CASHIER: "Cashier" };
export default function Dashboard() {
  const { user, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function leave() {
    setBusy(true);
    try {
      await signOut();
    } catch {
      setError("Sign out failed. Check your connection and try again.");
      setBusy(false);
    }
  }
  return (
    <main className="dashboard">
      <header>
        <Brand />
        <button onClick={leave} disabled={busy}>
          {busy ? "Signing out…" : "Sign out"}
        </button>
      </header>
      <article>
        <div className="kicker">{titles[user.role]} dashboard</div>
        <h2>Welcome, {user.fullName || user.email}</h2>
        <p>Your account details</p>
        <dl>
          <dt>Organization</dt>
          <dd>{user.organizationId}</dd>
          <dt>Store</dt>
          <dd>
            {user.storeId ||
              (user.role === "OWNER" ? "All stores" : "Unassigned")}
          </dd>
          <dt>Role</dt>
          <dd>{user.role}</dd>
          <dt>Email</dt>
          <dd>{user.email}</dd>
        </dl>
        {error && (
          <div role="alert" className="error">
            {error}
          </div>
        )}
      </article>
    </main>
  );
}
