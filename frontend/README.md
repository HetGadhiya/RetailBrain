# RetailBrain frontend

Open this folder in VS Code. It should contain package.json and src at the same level. Use Node 22.12+ or Node 24 and npm. In this folder run:

    npm ci
    npm run dev

Stop the previous Vite server first with Control+C. Visit http://localhost:5173/login. This package is the entire frontend. Do not nest it in your previous frontend/src. Keep the old folder as a backup.

Run the session-enabled RetailBrain Spring Boot backend on localhost:8080. Keep app.frontend-origin=http://localhost:5173 and all JWT keys and passwords on the backend. The username fields use the organization ID and email. Use the RetailBrain account password, separate from the database password.

- An initial POST /api/auth/refresh can return 401 when signed out.
- A successful POST /api/auth/login is followed by GET /api/auth/me.
- An OWNER goes to /admin and loads GET /api/admin/dashboard. A 404 there means the backend needs AdminDashboardController. The directory and profile are read-only.
- MANAGER and CASHIER accounts go to their own profile screens.
- POST /api/auth/logout signs out the current session. For cookie issues check the browser Network and Application panels.
- A Vite starter page means you started another project. Verify your terminal folder using pwd and confirm src/App.jsx contains AuthProvider.
