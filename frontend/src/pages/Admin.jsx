import { useEffect, useState, useRef } from "react";
import {
  NavLink,
  Link,
  Routes,
  Route,
  Navigate,
  useSearchParams,
  useLocation,
} from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Store,
  UserCircle,
  LogOut,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  Search,
  ArrowUpRight,
  UserCheck,
  UserMinus,
  Building2,
} from "lucide-react";
import { loadDashboard } from "../services/authService";
import { useAuth } from "../context/AuthContext";
import Brand from "../components/Brand";
import "../styles/Admin.css";

const links = [
  ["", "Overview", LayoutDashboard],
  ["employees", "Employees", Users],
  ["stores", "Stores", Store],
  ["profile", "Profile", UserCircle],
];
const roleName = { MANAGER: "Manager", CASHIER: "Cashier", OWNER: "Owner" };
const initials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
const teamLink = (id) => "/admin/employees?store=" + encodeURIComponent(id);
const countActive = (list) => list.filter((e) => e.active).length;

export default function Admin() {
  const { user, signOut } = useAuth();
  const [data, setData] = useState(null),
    [version, reload] = useState(0),
    [failure, fail] = useState("");
  const [busy, setBusy] = useState(false),
    [logoutError, setLogoutError] = useState(false);
  const menu = useRef(null);
  const path = useLocation().pathname;
  const title =
    links.find(([url]) => path === "/admin/" + url)?.[1] || "Overview";
  const name = user.fullName || user.email;
  useEffect(() => {
    const controller = new AbortController();
    fail("");
    setData(null);
    loadDashboard(controller.signal)
      .then((d) => {
        if (!controller.signal.aborted) setData({ ...d, time: new Date() });
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          fail(
            {
              401: "Session expired. Sign in again.",
              403: "Your account does not have owner access.",
              404: "Dashboard API missing. Check the Spring Boot controller.",
            }[e.response?.status] ||
              "Unable to reach the dashboard. Check the backend and try again.",
          );
      });
    return () => controller.abort();
  }, [version, user]);
  useEffect(() => {
    const close = (e) => {
      if (
        menu.current &&
        (e.key === "Escape" || !menu.current.contains(e.target))
      )
        menu.current.open = false;
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  async function leave() {
    setBusy(true);
    try {
      await signOut();
    } catch {
      setLogoutError(true);
      setBusy(false);
    }
  }
  return (
    <div className="rb">
      <div className="rail">
        <Brand />
        <div className="rail-label">Workspace</div>
        <nav>
          {links.map(([url, text, Icon]) => (
            <NavLink end key={url} to={"/admin" + (url ? "/" + url : "")}>
              <Icon />
              {text}
            </NavLink>
          ))}
        </nav>
        <div className="org">
          <Building2 />
          <div>
            {data?.organization || user.organizationId}
            <small>{user.organizationId}</small>
          </div>
        </div>
      </div>
      <div className="work">
        <div className="top">
          <div>
            Admin <ChevronRight />
            {title}
          </div>
          <details ref={menu}>
            <summary>
              <b className="avatar">{initials(name)}</b>
              <span>{name}</span>
              <ChevronDown />
            </summary>
            <div className="popover">
              <Link
                to="/admin/profile"
                onClick={() => (menu.current.open = false)}
              >
                <UserCircle />
                My profile
              </Link>
              <button disabled={busy} onClick={leave}>
                <LogOut />
                Sign out
              </button>
            </div>
          </details>
        </div>
        <main>
          {logoutError && (
            <p role="alert">
              Sign out failed. Check your connection and retry.
            </p>
          )}
          <div className="heading">
            <div>
              <h1>{title === "Overview" ? "Admin overview" : title}</h1>
              <p>
                {data?.organization || user.organizationId}
                {data &&
                  " · Updated " +
                    data.time.toLocaleTimeString("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
              </p>
            </div>
            <button
              className="refresh"
              onClick={() => reload((v) => v + 1)}
              disabled={!failure && !data}
            >
              <RefreshCw />
              Refresh
            </button>
          </div>
          {failure ? (
            <div className="panel empty" role="alert">
              {failure}
            </div>
          ) : !data ? (
            <p role="status">Loading workspace…</p>
          ) : (
            <Routes>
              <Route index element={<Overview {...data} />} />
              <Route path="employees" element={<Employees {...data} />} />
              <Route path="stores" element={<Branches {...data} />} />
              <Route
                path="profile"
                element={
                  <div className="panel">
                    <h2>{name}</h2>
                    <dl>
                      {Object.entries({
                        Email: user.email,
                        Role: roleName[user.role],
                        Organization: data.organization,
                        "Organization ID": user.organizationId,
                        Store: user.storeId || "All stores",
                      }).map(([k, v]) => (
                        <div key={k} style={{ display: "contents" }}>
                          <dt>{k}</dt>
                          <dd>{v}</dd>
                        </div>
                      ))}
                    </dl>
                    <button className="refresh" onClick={leave} disabled={busy}>
                      Sign out
                    </button>
                  </div>
                }
              />
              <Route path="*" element={<Navigate replace to="/admin" />} />
            </Routes>
          )}
        </main>
      </div>
    </div>
  );
}

function Overview({ employees, stores }) {
  const total = employees.length,
    active = countActive(employees);
  const cards = [
    ["Stores", stores.length, Store, "stores"],
    ["Employees", total, Users, "employees"],
    ["Active", active, UserCheck, "employees?status=active"],
    ["Inactive", total - active, UserMinus, "employees?status=inactive"],
  ];
  const managers = employees.filter((e) => e.role === "MANAGER").length;
  const percent = total ? (managers / total) * 100 : 0;
  return (
    <>
      <div className="cards">
        {cards.map(([label, n, Icon, to]) => (
          <Link key={label} className="panel card" to={"/admin/" + to}>
            <i>
              <Icon />
            </i>
            <ArrowUpRight />
            <div>{label}</div>
            <strong>{n}</strong>
          </Link>
        ))}
      </div>
      <div className="split">
        <div className="panel">
          <div className="row">
            <h2>Staffing by store</h2>
            <Link to="/admin/stores">All stores →</Link>
          </div>
          <div className="legend">
            <span>Active</span>
            <span>Inactive</span>
          </div>
          <Staffing employees={employees} stores={stores} />
        </div>
        <div className="panel">
          <h2>Team by role</h2>
          <div
            className="ring"
            style={{
              background: total
                ? "conic-gradient(#224fc6 " + percent + "%,#39b6a1 0)"
                : "#e9edf5",
            }}
          >
            <div>
              <strong>{total}</strong>Employees
            </div>
          </div>
          <div className="legend roles">
            <span>
              Managers <b>{managers}</b>
            </span>
            <span>
              Cashiers <b>{total - managers}</b>
            </span>
          </div>
        </div>
      </div>
      <Employees employees={employees} stores={stores} compact />
    </>
  );
}

function Staffing({ employees, stores }) {
  const rows = stores.map((s) => ({
    ...s,
    staff: employees.filter((e) => e.storeId === s.id),
  }));
  const unassigned = employees.filter((e) => !e.storeId);
  if (unassigned.length)
    rows.push({ id: "", name: "Unassigned", staff: unassigned });
  const max = Math.max(1, ...rows.map((s) => s.staff.length));
  return (
    <div className="bars">
      {rows.length === 0 && <p>No stores registered.</p>}
      {rows.map(({ id, name, staff }) => {
        const n = countActive(staff);
        return (
          <Link
            key={id}
            to={id ? teamLink(id) : "/admin/employees?unassigned=1"}
          >
            <div className="row">
              {name}
              <b>{staff.length}</b>
            </div>
            <div
              className="track"
              aria-label={n + " active, " + (staff.length - n) + " inactive"}
            >
              <div style={{ width: (n / max) * 100 + "%" }} />
              <div style={{ width: ((staff.length - n) / max) * 100 + "%" }} />
            </div>
          </Link>
        );
      })}
    </div>
  );
}

function Branches({ stores, employees }) {
  const [q, setQ] = useState("");
  const rows = stores.filter((s) =>
    (s.name + " " + s.id).toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <div className="panel">
      <SearchField label="Search stores" q={q} change={setQ} />
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {["Store", "ID", "Employees", "Active", "Inactive", "Team"].map(
                (h) => (
                  <th key={h}>{h}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => {
              const team = employees.filter((e) => e.storeId === s.id),
                n = countActive(team);
              return (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td>{s.id}</td>
                  <td>{team.length}</td>
                  <td>{n}</td>
                  <td>{team.length - n}</td>
                  <td>
                    <Link to={teamLink(s.id)}>View employees →</Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!rows.length && <p className="empty">No stores found.</p>}
    </div>
  );
}
function SearchField({ q, change, label }) {
  return (
    <div className="search">
      <Search />
      <input
        aria-label={label}
        placeholder={label}
        type="search"
        value={q}
        onChange={(e) => change(e.target.value)}
      />
    </div>
  );
}
function Employees({ employees, stores, compact = false }) {
  const [params, update] = useSearchParams(),
    [q, setQ] = useState("");
  const status = params.get("status"),
    role = params.get("role"),
    store = params.get("store"),
    unassigned = params.has("unassigned");
  const names = new Map(stores.map((s) => [s.id, s.name]));
  function select(k, v) {
    const next = new URLSearchParams(params);
    if (k === "store") next.delete("unassigned");
    if (v) next.set(k, v);
    else next.delete(k);
    update(next, { replace: true });
  }
  const rows = compact
    ? employees.slice(0, 5)
    : employees.filter(
        (e) =>
          (!status || e.active === (status === "active")) &&
          (!role || role === e.role) &&
          (!store || e.storeId === store) &&
          (!unassigned || !e.storeId) &&
          [e.name, e.id, e.email]
            .join(" ")
            .toLowerCase()
            .includes(q.trim().toLowerCase()),
      );
  return (
    <div className="panel">
      {compact ? (
        <div className="row">
          <h2>Employees</h2>
          <Link to="/admin/employees">View all →</Link>
        </div>
      ) : (
        <div className="filters">
          <SearchField label="Search name, email or ID" q={q} change={setQ} />
          <select
            aria-label="Store"
            value={store || ""}
            onChange={(e) => select("store", e.target.value)}
          >
            <option value="">{unassigned ? "Unassigned" : "All stores"}</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Role"
            value={role || ""}
            onChange={(e) => select("role", e.target.value)}
          >
            <option value="">All roles</option>
            <option value="MANAGER">Manager</option>
            <option value="CASHIER">Cashier</option>
          </select>
          <select
            aria-label="Status"
            value={status || ""}
            onChange={(e) => select("status", e.target.value)}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <button
            onClick={() => {
              setQ("");
              update({});
            }}
          >
            Clear
          </button>
        </div>
      )}
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {["Employee", "Role", "Store", "Status"].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id}>
                <td>
                  <div className="person">
                    <b className="avatar">{initials(e.name || e.email)}</b>
                    <div>
                      {e.name || e.id}
                      <small>{e.email}</small>
                    </div>
                  </div>
                </td>
                <td>{roleName[e.role]}</td>
                <td>{names.get(e.storeId) || "Unassigned"}</td>
                <td>
                  <span className={e.active ? "on" : "off"}>
                    {e.active ? "Active" : "Inactive"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && (
        <p className="empty">
          {employees.length
            ? "No employees match your filters."
            : "No managers or cashiers yet. Owner accounts are excluded."}
        </p>
      )}
    </div>
  );
}
