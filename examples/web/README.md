# Google and GitHub login in one backend mount

Requires Node.js 22+. No framework or session-store dependencies are needed for this example.

1. Create an AnyOAuth project, enable Google/GitHub, and register exactly `http://localhost:3000/auth/callback`.
2. From the updated Node SDK checkout, run:

```sh
export ANYOAUTH_CLIENT_ID='YOUR_PROJECT_ID'
export ANYOAUTH_CLIENT_SECRET='YOUR_BACKEND_CLIENT_SECRET'
node examples/web/server.mjs
```

3. Open http://localhost:3000 and sign in. You return to the app, see your profile, and can sign out.

The backend mounts `auth.router()`. The frontend calls `startLogin('google')`, `getProfile()`, and `logout()`. Login cookies, callback validation and the authenticated session are handled by the SDK. The bundled browser files are generated from the actual browser SDK.

In an Express application the mount is `app.use('/auth', auth.router())`. In Hono/Workers, use `createAuth` from `@anyoauth/node/auth` and mount `auth.handle(c.req.raw)`.

For production, register the HTTPS callback and set `APP_ORIGIN=https://your-app.example`. The SDK uses encrypted, expiring HttpOnly cookies, Secure on HTTPS and SameSite=Lax. It does not use an in-memory session map. Default cookie sessions survive process restarts; logout clears this browser's cookie. Use a custom session adapter if you need immediate server-side revocation or your own database-backed sessions.

Backend-managed authentication is supported now. Browser-only OAuth is deferred. Manual `startLogin` / `completeLogin` methods remain available for custom integrations.
