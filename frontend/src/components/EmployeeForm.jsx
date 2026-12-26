import { useEffect, useRef, useState } from "react";

import {
    createEmployee,
    updateEmployee,
    getEmployeeById,
    resetEmployeePassword
} from "../services/employeeService";

import "../styles/EmployeeForm.css";

export default function EmployeeForm({
    employee,
    stores,
    mode,
    onClose,
    onSuccess
}) {

    const dialog = useRef(null);

    const edit = mode === "edit";
    const reset = mode === "reset";

    const id = employee?.id ?? employee?.userId;

    const [form, setForm] = useState({
        fullName: "",
        email: "",
        phone: "",
        password: "",
        role: "",
        storeId: ""
    });

    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [loading, setLoading] = useState(edit);
    const [failed, setFailed] = useState(false);
    const [show, setShow] = useState(false);

    useEffect(() => {

        const popup = dialog.current;

        popup.showModal();

        return () => popup.close();

    }, []);

    useEffect(() => {

        if (!edit) return;

        let cancelled = false;

        getEmployeeById(id)
            .then(data => {

                if (cancelled) return;

                setForm({
                    fullName: data.fullName ?? "",
                    email: data.email ?? "",
                    phone: data.phone ?? "",
                    role: data.role ?? "",
                    storeId: data.storeId ?? "",
                    password: ""
                });

            })
            .catch(() => {

                if (!cancelled) {
                    setFailed(true);
                    setError("Unable to load employee.");
                }

            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };

    }, [edit, id]);

    function change(e) {

        const { name, value } = e.target;

        setForm(previous => ({
            ...previous,
            [name]: value
        }));

        setError("");
    }

    async function save(e) {

        e.preventDefault();

        if (busy || loading || failed) return;

        if (!reset && form.fullName.trim().length < 2) {
            return setError("Enter a valid name.");
        }

        if (!reset && !/^[6-9][0-9]{9}$/.test(form.phone)) {
            return setError("Enter a valid mobile number.");
        }

        if (!edit && (
            !form.password.trim() ||
            form.password.length < 15 ||
            new TextEncoder().encode(form.password).length > 72
        )) {
            return setError(
                "Password requires at least 15 characters and at most 72 UTF-8 bytes."
            );
        }

        const data = {
            fullName: form.fullName.trim(),
            email: form.email.trim(),
            phone: form.phone,
            role: form.role,
            storeId: form.storeId
        };

        try {

            setBusy(true);
            setError("");

            if (reset) {
                await resetEmployeePassword(id, form.password);
            } else if (edit) {
                await updateEmployee(id, data);
            } else {
                await createEmployee({
                    ...data,
                    password: form.password
                });
            }

            onSuccess();

        } catch (err) {

            const messages = {
                400: "Check your entered details.",
                401: "Session expired. Login again.",
                403: "Permission denied.",
                404: "Employee or store not found.",
                409: "Employee details already exist."
            };

            setError(
                messages[err.response?.status] ||
                "Unable to save. Please try again."
            );

        } finally {
            setBusy(false);
        }
    }

    const title = reset
        ? "Reset Password"
        : edit
        ? "Edit Employee"
        : "Add Employee";

    return (

        <dialog
            ref={dialog}
            className="emp-dialog"
            aria-labelledby="emp-title"
            onCancel={e => {
                e.preventDefault();
                if (!busy) onClose();
            }}
        >

            <form onSubmit={save}>

                <div className="emp-header">

                    <h2 id="emp-title">{title}</h2>

                    <button
                        type="button"
                        className="emp-close"
                        disabled={busy}
                        onClick={onClose}
                        aria-label="Close"
                    >
                        ×
                    </button>

                </div>

                {error && (
                    <p className="emp-error" role="alert">
                        {error}
                    </p>
                )}

                {loading && <p>Loading employee...</p>}

                <fieldset
                    className="emp-grid"
                    disabled={busy || loading || failed}
                >

                    {!reset && (
                        <>
                            <label>
                                Full Name

                                <input
                                    name="fullName"
                                    value={form.fullName}
                                    onChange={change}
                                    minLength={2}
                                    maxLength={100}
                                    required
                                />
                            </label>

                            <label>
                                Phone Number

                                <input
                                    name="phone"
                                    type="tel"
                                    value={form.phone}
                                    onChange={change}
                                    maxLength={10}
                                    required
                                />
                            </label>

                            <label className="emp-full">
                                Email Address

                                <input
                                    name="email"
                                    type="email"
                                    value={form.email}
                                    onChange={change}
                                    maxLength={254}
                                    required
                                />
                            </label>

                            <label>
                                Role

                                <select
                                    name="role"
                                    value={form.role}
                                    onChange={change}
                                    required
                                >
                                    <option value="">Select Role</option>
                                    <option value="MANAGER">Manager</option>
                                    <option value="CASHIER">Cashier</option>
                                </select>
                            </label>

                            <label>
                                Store

                                <select
                                    name="storeId"
                                    value={form.storeId}
                                    onChange={change}
                                    required
                                >
                                    <option value="">Select Store</option>

                                    {stores.map(store => (
                                        <option
                                            key={store.id}
                                            value={store.id}
                                        >
                                            {store.name}
                                        </option>
                                    ))}

                                </select>
                            </label>
                        </>
                    )}

                    {reset && (
                        <p className="emp-full">
                            Set a new password for {employee.name}
                        </p>
                    )}

                    {!edit && (

                        <div className="emp-full">

                            <label>
                                {reset ? "New Password" : "Password"}

                                <input
                                    name="password"
                                    type={show ? "text" : "password"}
                                    value={form.password}
                                    onChange={change}
                                    minLength={15}
                                    maxLength={72}
                                    autoComplete="new-password"
                                    required
                                />
                            </label>

                            <button
                                type="button"
                                className="emp-show"
                                onClick={() => setShow(!show)}
                            >
                                {show ? "Hide Password" : "Show Password"}
                            </button>

                            <small>Minimum 15 characters</small>

                        </div>

                    )}

                </fieldset>

                {!reset && stores.length === 0 && (
                    <p className="emp-error">No stores available.</p>
                )}

                <div className="emp-footer">

                    <button
                        type="button"
                        className="emp-cancel"
                        onClick={onClose}
                        disabled={busy}
                    >
                        Cancel
                    </button>

                    <button
                        className="emp-primary"
                        disabled={
                            busy || loading || failed ||
                            (!reset && !stores.length)
                        }
                    >
                        {busy ? "Saving..." : title}
                    </button>

                </div>

            </form>

        </dialog>
    );
}