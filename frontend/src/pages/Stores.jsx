import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import api from "../api/axiosInstance";

import {
    getAuthHeaders,
    loadDashboard
} from "../services/authService";

import "../styles/Stores.css";

export default function Stores() {

    const [data, setData] = useState(null);
    const [version, reload] = useState(0);

    const [id, setId] = useState("");
    const [name, setName] = useState("");
    const [query, search] = useState("");

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [message, notify] = useState("");


    // Load stores and employees

    useEffect(() => {

        const controller = new AbortController();

        setData(null);
        setError("");

        loadDashboard(controller.signal)

            .then(result => {

                if (!controller.signal.aborted) {
                    setData(result);
                }

            })

            .catch(() => {

                if (!controller.signal.aborted) {
                    setError(
                        "Cannot load stores. Check your login and backend."
                    );
                }

            });

        return () => controller.abort();

    }, [version]);


    // Open edit form

    function edit(store) {

        setId(store?.id || "");
        setName(store?.name || "");

        setError("");
        notify("");
    }


    // Common API function

    async function save(method, path, body, text) {

        if (busy) return;

        setBusy(true);
        setError("");
        notify("");

        try {

            await api.request({
                method,
                url: "/admin/stores" + path,
                data: body,
                headers: getAuthHeaders()
            });

            edit(null);
            search("");

            notify(text);

            setData(null);
            reload(v => v + 1);

        } catch (err) {

            const errors = {
                400: "Enter a valid store name.",
                401: "Please sign in again.",
                403: "Owner access required.",
                404: "Store or employee unavailable.",
                409: "This store name already exists."
            };

            setError(
                errors[err.response?.status] ||
                "Could not confirm the change. Refresh to check."
            );

        } finally {
            setBusy(false);
        }
    }


    // Create or update store

    function submit(e) {

        e.preventDefault();

        if (name.trim().length < 2) {
            return setError(
                "Enter at least two characters."
            );
        }

        save(
            id ? "put" : "post",
            id ? "/" + encodeURIComponent(id) : "",
            { name: name.trim() },
            id ? "Store updated." : "Store created."
        );
    }


    // Assign employee

    function assign(e, store) {

        e.preventDefault();

        const userId = e.currentTarget.elements.staff.value;

        const person = data.employees.find(
            employee => employee.id === userId
        );

        if (!person) return;

        const confirmed = window.confirm(
            `Assign ${person.email} to ${store.name}?`
        );

        if (!confirmed) return;

        save(
            "patch",
            `/${encodeURIComponent(store.id)}/employees/${encodeURIComponent(userId)}`,
            undefined,
            "Employee assigned successfully."
        );
    }


    // Search stores

    const rows = data?.stores.filter(store =>

        `${store.name} ${store.id}`
            .toLowerCase()
            .includes(query.trim().toLowerCase())

    ) || [];


    return (

        <main className="branches">

            <Link to="/admin">
                ← Admin overview
            </Link>

            <h1>Store Management</h1>

            {message && (
                <p role="status">{message}</p>
            )}

            {error && (
                <p role="alert">{error}</p>
            )}

            {!data && !error && (
                <p>Loading stores...</p>
            )}

            <button
                disabled={busy}
                onClick={() => {
                    edit(null);
                    reload(v => v + 1);
                }}
            >
                Refresh
            </button>


            {data && (

                <>

                    {/* Add and Edit Store */}

                    <form onSubmit={submit}>

                        <input
                            aria-label="Store name"
                            placeholder="Enter store name"
                            value={name}
                            maxLength={100}
                            onChange={e => setName(e.target.value)}
                            required
                        />

                        <button disabled={busy}>
                            {id ? "Save Name" : "+ Add Store"}
                        </button>

                        {id && (

                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => edit(null)}
                            >
                                Cancel
                            </button>

                        )}

                    </form>


                    {/* Search */}

                    <input
                        type="search"
                        aria-label="Search stores"
                        placeholder="Search store name or ID"
                        value={query}
                        onChange={e => search(e.target.value)}
                    />


                    {!rows.length && (
                        <p>No stores found.</p>
                    )}


                    {/* Store Cards */}

                    {rows.map(store => {

                        const team = data.employees.filter(
                            employee => employee.storeId === store.id
                        );

                        const active = team.filter(
                            employee => employee.active
                        ).length;

                        const others = data.employees.filter(
                            employee => employee.storeId !== store.id
                        );

                        return (

                            <article key={store.id}>

                                <h2>{store.name}</h2>

                                <small>{store.id}</small>

                                <p>
                                    {team.length} Employees
                                    {" · "}
                                    {active} Active
                                    {" · "}
                                    {team.length - active} Inactive
                                </p>

                                <button
                                    disabled={busy}
                                    onClick={() => {
                                        edit(store);
                                        window.scrollTo(0, 0);
                                    }}
                                >
                                    Edit
                                </button>

                                {" "}

                                <Link
                                    to={
                                        "/admin/employees?store=" +
                                        encodeURIComponent(store.id)
                                    }
                                >
                                    View Employees →
                                </Link>


                                {/* Employee Assignment */}

                                {others.length > 0 && (

                                    <form
                                        onSubmit={e => assign(e, store)}
                                    >

                                        <select
                                            name="staff"
                                            aria-label={
                                                "Assign to " + store.name
                                            }
                                            defaultValue=""
                                            required
                                        >

                                            <option value="">
                                                Select Employee
                                            </option>

                                            {others.map(employee => (

                                                <option
                                                    key={employee.id}
                                                    value={employee.id}
                                                >
                                                    {employee.name}
                                                    {" · "}
                                                    {employee.email}
                                                    {" · "}
                                                    {employee.role}
                                                </option>

                                            ))}

                                        </select>

                                        <button disabled={busy || !!id}>
                                            Assign
                                        </button>

                                    </form>

                                )}

                            </article>

                        );
                    })}


                    {!data.employees.length && (

                        <Link to="/admin/employees">
                            Add your first employee →
                        </Link>

                    )}

                </>

            )}

        </main>
    );
}