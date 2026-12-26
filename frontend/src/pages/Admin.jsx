import { useEffect, useState } from "react";

import {
    NavLink,
    Link,
    Routes,
    Route,
    Navigate,
    useLocation,
    useSearchParams
} from "react-router-dom";

import {
    LayoutDashboard,
    Users,
    Store,
    UserCircle,
    LogOut,
    RefreshCw,
    UserCheck,
    UserMinus,
    Building2,
    Search,
    ArrowUpRight
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { loadDashboard } from "../services/authService";

import {
    updateEmployeeStatus
} from "../services/employeeService";

import EmployeeForm from "../components/EmployeeForm";
import Brand from "../components/Brand";

import "../styles/Admin.css";
import "../styles/EmployeeForm.css";


const menu = [
    ["Overview", "/admin", LayoutDashboard],
    ["Employees", "/admin/employees", Users],
    ["Stores", "/admin/stores", Store],
    ["Profile", "/admin/profile", UserCircle]
];

const activeCount = list =>
    list.filter(e => e.active).length;

const storeLink = id =>
    `/admin/employees?store=${encodeURIComponent(id)}`;

const initials = name =>
    (name || "?")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word[0])
        .join("")
        .toUpperCase();


// MAIN ADMIN COMPONENT

export default function Admin() {

    const { user, signOut } = useAuth();

    const location = useLocation();

    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [version, setVersion] = useState(0);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [logoutError, setLogoutError] = useState("");

    const title = menu.find(
        item => item[1] === location.pathname
    )?.[0] || "Overview";

    function reload() {
        setVersion(v => v + 1);
    }

    function refreshAfterSave(text) {
        setMessage(text);
        reload();
    }

    useEffect(() => {

        const controller = new AbortController();

        setLoading(true);
        setError("");

        loadDashboard(controller.signal)
            .then(result => {

                if (!controller.signal.aborted) {
                    setData({
                        ...result,
                        time: new Date()
                    });
                }

            })
            .catch(err => {

                if (controller.signal.aborted) return;

                const status = err.response?.status;

                setError(
                    status === 401
                        ? "Session expired. Login again."
                        : status === 403
                        ? "Owner access required."
                        : "Unable to load dashboard."
                );

            })
            .finally(() => {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }

            });

        return () => controller.abort();

    }, [version, user]);

    useEffect(() => {

        if (!message) return;

        const timer = setTimeout(
            () => setMessage(""),
            3500
        );

        return () => clearTimeout(timer);

    }, [message]);

    async function logout() {
        try {
            await signOut();
        } catch {
            setLogoutError("Unable to logout. Try again.");
        }
    }

    return (

        <div className="rb">

            {/* Sidebar */}

            <aside className="rail">

                <Brand />

                <div className="rail-label">
                    Workspace
                </div>

                <nav>

                    {menu.map(([label, path, Icon]) => (

                        <NavLink
                            key={path}
                            to={path}
                            end
                        >
                            <Icon />
                            {label}
                        </NavLink>

                    ))}

                </nav>

                <div className="org">

                    <Building2 />

                    <div>
                        {data?.organization || user.organizationId}

                        <small>
                            {user.organizationId}
                        </small>
                    </div>

                </div>

            </aside>


            {/* Main Area */}

            <div className="work">

                <div className="top">

                    <div>Admin / {title}</div>

                    <div className="emp-account">

                        <Link to="/admin/profile">

                            <b className="avatar">
                                {initials(user.fullName || user.email)}
                            </b>

                        </Link>

                        <button
                            className="emp-logout"
                            onClick={logout}
                        >
                            <LogOut />
                            Logout
                        </button>

                    </div>

                </div>

                <main>

                    <div className="heading">

                        <div>
                            <h1>{title}</h1>

                            <p>
                                {data?.organization}

                                {data && (
                                    " · Updated " +
                                    data.time.toLocaleTimeString("en-IN")
                                )}
                            </p>
                        </div>

                        <button
                            className="refresh"
                            onClick={reload}
                            disabled={loading}
                        >
                            <RefreshCw />
                            Refresh
                        </button>

                    </div>

                    {message && (
                        <div className="emp-success" role="status">
                            {message}
                        </div>
                    )}

                    {logoutError && (
                        <p className="emp-error">{logoutError}</p>
                    )}

                    {error ? (

                        <p className="emp-error" role="alert">
                            {error}
                        </p>

                    ) : !data ? (

                        <p>Loading dashboard...</p>

                    ) : (

                        <Routes>

                            <Route
                                index
                                element={<Overview {...data} />}
                            />

                            <Route
                                path="employees"
                                element={
                                    <Employees
                                        {...data}
                                        onRefresh={refreshAfterSave}
                                    />
                                }
                            />

                            <Route
                                path="stores"
                                element={<Stores {...data} />}
                            />

                            <Route
                                path="profile"
                                element={
                                    <Profile
                                        user={user}
                                        organization={data.organization}
                                        logout={logout}
                                    />
                                }
                            />

                            <Route
                                path="*"
                                element={<Navigate to="/admin" replace />}
                            />

                        </Routes>

                    )}

                </main>

            </div>

        </div>
    );
}


// DASHBOARD OVERVIEW

function Overview({ employees, stores }) {

    const total = employees.length;
    const active = activeCount(employees);

    const managers = employees.filter(
        e => e.role === "MANAGER"
    ).length;

    const cards = [
        ["Stores", stores.length, Store, "stores"],
        ["Employees", total, Users, "employees"],
        ["Active", active, UserCheck, "employees?status=active"],
        ["Inactive", total - active, UserMinus, "employees?status=inactive"]
    ];

    return (

        <>

            <div className="cards">

                {cards.map(([label, value, Icon, path]) => (

                    <Link
                        key={label}
                        className="panel card"
                        to={`/admin/${path}`}
                    >

                        <i><Icon /></i>

                        <ArrowUpRight />

                        <div>{label}</div>

                        <strong>{value}</strong>

                    </Link>

                ))}

            </div>

            <div className="split">

                <div className="panel">

                    <div className="row">

                        <h2>Staffing by store</h2>

                        <Link to="/admin/stores">
                            All stores →
                        </Link>

                    </div>

                    <div className="legend">
                        <span>Active</span>
                        <span>Inactive</span>
                    </div>

                    <div className="bars">

                        {stores.map(store => {

                            const staff = employees.filter(
                                e => e.storeId === store.id
                            );

                            const count = activeCount(staff);

                            const size = Math.max(1, staff.length);

                            return (

                                <Link
                                    key={store.id}
                                    to={storeLink(store.id)}
                                >

                                    <div className="row">
                                        {store.name}
                                        <b>{staff.length}</b>
                                    </div>

                                    <div className="track">

                                        <div style={{
                                            width: `${count / size * 100}%`
                                        }} />

                                        <div style={{
                                            width: `${(staff.length - count) / size * 100}%`
                                        }} />

                                    </div>

                                </Link>

                            );
                        })}

                        {!stores.length && <p>No stores available.</p>}

                    </div>

                </div>

                <div className="panel">

                    <h2>Team by role</h2>

                    <div
                        className="ring"
                        style={{
                            background: total
                                ? `conic-gradient(
                                    #224fc6 ${managers / total * 100}%,
                                    #39b6a1 0
                                  )`
                                : "#e9edf5"
                        }}
                    >

                        <div>
                            <strong>{total}</strong>
                            Employees
                        </div>

                    </div>

                    <div className="legend roles">
                        <span>Managers {managers}</span>
                        <span>Cashiers {total - managers}</span>
                    </div>

                </div>

            </div>

            <Employees
                employees={employees}
                stores={stores}
                compact
            />

        </>
    );
}


// EMPLOYEE MANAGEMENT

function Employees({
    employees,
    stores,
    compact = false,
    onRefresh
}) {

    const [params, setParams] = useSearchParams();

    const [search, setSearch] = useState("");
    const [selected, setSelected] = useState(null);
    const [mode, setMode] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const role = params.get("role") || "";
    const status = params.get("status") || "";
    const store = params.get("store") || "";

    function filter(key, value) {

        const next = new URLSearchParams(params);

        if (value) {
            next.set(key, value);
        } else {
            next.delete(key);
        }

        setParams(next, { replace: true });
    }

    function openForm(type, employee = null) {
        setSelected(employee);
        setMode(type);
        setError("");
    }

    function closeForm() {
        setSelected(null);
        setMode("");
    }

    function success() {

        const messages = {
            add: "Employee created successfully.",
            edit: "Employee updated successfully.",
            reset: "Password reset successfully."
        };

        closeForm();

        onRefresh(messages[mode]);
    }

    async function changeStatus(employee) {

        const action = employee.active
            ? "Deactivate"
            : "Activate";

        const confirmed = window.confirm(
            `${action} ${employee.name || employee.email}?`
        );

        if (!confirmed || busy) return;

        try {

            setBusy(true);
            setError("");

            await updateEmployeeStatus(
                employee.id,
                !employee.active
            );

            onRefresh(
                employee.active
                    ? "Employee deactivated successfully."
                    : "Employee activated successfully."
            );

        } catch (err) {

            setError(
                err.response?.status === 403
                    ? "Permission denied."
                    : "Unable to change employee status."
            );

        } finally {
            setBusy(false);
        }
    }

    const rows = compact
        ? employees.slice(0, 5)
        : employees.filter(e =>

            (!role || e.role === role) &&

            (!store || e.storeId === store) &&

            (!status || e.active === (status === "active")) &&

            [e.name, e.email, e.id]
                .join(" ")
                .toLowerCase()
                .includes(search.trim().toLowerCase())

        );

    return (

        <div className="panel">

            <div className="emp-header">

                <h2>
                    {compact ? "Employees" : "Employee Management"}
                </h2>

                {compact ? (

                    <Link to="/admin/employees">
                        View all →
                    </Link>

                ) : (

                    <button
                        className="emp-primary"
                        disabled={busy}
                        onClick={() => openForm("add")}
                    >
                        + Add Employee
                    </button>

                )}

            </div>

            {error && (
                <p className="emp-error" role="alert">
                    {error}
                </p>
            )}

            {!compact && (

                <div className="filters">

                    <div className="search">

                        <Search />

                        <input
                            placeholder="Search employee"
                            aria-label="Search employee"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />

                    </div>

                    <select
                        aria-label="Store"
                        value={store}
                        onChange={e => filter("store", e.target.value)}
                    >

                        <option value="">All Stores</option>

                        {stores.map(s => (
                            <option key={s.id} value={s.id}>
                                {s.name}
                            </option>
                        ))}

                    </select>

                    <select
                        aria-label="Role"
                        value={role}
                        onChange={e => filter("role", e.target.value)}
                    >
                        <option value="">All Roles</option>
                        <option value="MANAGER">Manager</option>
                        <option value="CASHIER">Cashier</option>
                    </select>

                    <select
                        aria-label="Status"
                        value={status}
                        onChange={e => filter("status", e.target.value)}
                    >
                        <option value="">All Status</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                    </select>

                    <button
                        onClick={() => {
                            setSearch("");
                            setParams({});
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
                            <th>Employee</th>
                            <th>Role</th>
                            <th>Store</th>
                            <th>Status</th>
                            {!compact && <th>Actions</th>}
                        </tr>
                    </thead>

                    <tbody>

                        {rows.map(e => (

                            <tr key={e.id}>

                                <td>

                                    <div className="person">

                                        <b className="avatar">
                                            {initials(e.name || e.email)}
                                        </b>

                                        <div>
                                            {e.name || e.id}
                                            <small>{e.email}</small>
                                        </div>

                                    </div>

                                </td>

                                <td>{e.role}</td>

                                <td>
                                    {stores.find(
                                        s => s.id === e.storeId
                                    )?.name || "Unassigned"}
                                </td>

                                <td>
                                    <span className={e.active ? "on" : "off"}>
                                        {e.active ? "Active" : "Inactive"}
                                    </span>
                                </td>

                                {!compact && (

                                    <td>

                                        <div className="emp-actions">

                                            <button
                                                className="emp-edit"
                                                disabled={busy}
                                                onClick={() => openForm("edit", e)}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                className={
                                                    e.active
                                                        ? "emp-disable"
                                                        : "emp-enable"
                                                }
                                                disabled={busy}
                                                onClick={() => changeStatus(e)}
                                            >
                                                {e.active
                                                    ? "Deactivate"
                                                    : "Activate"}
                                            </button>

                                            <button
                                                className="emp-reset"
                                                disabled={busy}
                                                onClick={() => openForm("reset", e)}
                                            >
                                                Reset Password
                                            </button>

                                        </div>

                                    </td>

                                )}

                            </tr>

                        ))}

                    </tbody>

                </table>

            </div>

            {!rows.length && (
                <p className="empty">No employees found.</p>
            )}

            {mode && (

                <EmployeeForm
                    key={`${mode}-${selected?.id || "new"}`}
                    employee={selected}
                    stores={stores}
                    mode={mode}
                    onClose={closeForm}
                    onSuccess={success}
                />

            )}

        </div>
    );
}


// STORE LIST

function Stores({ stores, employees }) {

    const [search, setSearch] = useState("");

    const rows = stores.filter(s =>
        `${s.name} ${s.id}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    return (

        <div className="panel">

            <h2>Store Management</h2>

            <div className="filters">

                <div className="search">

                    <Search />

                    <input
                        placeholder="Search store"
                        aria-label="Search store"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />

                </div>

            </div>

            <div className="scroll">

                <table>

                    <thead>
                        <tr>
                            <th>Store ID</th>
                            <th>Store Name</th>
                            <th>Employees</th>
                            <th>Active</th>
                            <th>Inactive</th>
                            <th>Action</th>
                        </tr>
                    </thead>

                    <tbody>

                        {rows.map(store => {

                            const team = employees.filter(
                                e => e.storeId === store.id
                            );

                            const active = activeCount(team);

                            return (

                                <tr key={store.id}>

                                    <td>{store.id}</td>
                                    <td>{store.name}</td>
                                    <td>{team.length}</td>
                                    <td>{active}</td>
                                    <td>{team.length - active}</td>

                                    <td>
                                        <Link to={storeLink(store.id)}>
                                            View Employees →
                                        </Link>
                                    </td>

                                </tr>

                            );
                        })}

                    </tbody>

                </table>

            </div>

            {!rows.length && (
                <p className="empty">No stores found.</p>
            )}

        </div>
    );
}


// ADMIN PROFILE

function Profile({ user, organization, logout }) {

    const details = {
        Name: user.fullName,
        Email: user.email,
        Role: user.role,
        Organization: organization,
        "Organization ID": user.organizationId,
        Store: user.storeId || "All Stores"
    };

    return (

        <div className="panel">

            <h2>Admin Profile</h2>

            <dl>

                {Object.entries(details).map(([key, value]) => (

                    <div key={key} style={{ display: "contents" }}>

                        <dt>{key}</dt>
                        <dd>{value}</dd>

                    </div>

                ))}

            </dl>

            <button className="refresh" onClick={logout}>
                <LogOut />
                Logout
            </button>

        </div>
    );
}