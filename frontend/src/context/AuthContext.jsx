import { createContext, useContext, useEffect, useState, useRef } from "react";
import * as auth from "../services/authService";

const AuthContext = createContext(null);
export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const generation = useRef(0);
  const channel = useRef(null);

  function reset(text = "") {
    generation.current++;
    auth.clearAccess();
    setSession(null);
    setLoading(false);
    setMessage(text);
  }

  async function restore(expectedId) {
    const current = generation.current;
    try {
      const next = await auth.refresh();
      if (current !== generation.current) return;
      if (expectedId && next.user.userId !== expectedId) {
        reset("Account changed. Sign in again.");
      } else setSession(next);
    } catch (error) {
      if (current !== generation.current) return;
      const expired = error.response?.status === 401;
      reset(
        expired
          ? expectedId
            ? "Session expired. Sign in again."
            : ""
          : "Could not restore your session. Check the backend connection.",
      );
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }

  useEffect(() => {
    const bus = new BroadcastChannel("retailbrain-session");
    channel.current = bus;
    bus.onmessage = () =>
      reset("Session changed in another tab. Sign in again.");
    restore();
    return () => {
      generation.current++;
      bus.close();
    };
  }, []);

  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(
      () => restore(session.user.userId),
      Math.max(0, session.renewAt - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [session]);

  async function signIn(credentials) {
    const current = ++generation.current;
    setMessage("");
    const next = await auth.login(credentials);
    if (current === generation.current) {
      channel.current.postMessage("changed");
      setSession(next);
    }
  }

  async function signOut() {
    generation.current++;
    await auth.logout();
    channel.current.postMessage("changed");
    reset("You have signed out.");
  }

  if (loading) return <main className="waiting">Checking your session…</main>;
  return (
    <AuthContext.Provider
      value={{ user: session?.user, signIn, signOut, message }}
    >
      {children}
    </AuthContext.Provider>
  );
}
