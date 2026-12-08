# NEXUS PANEL

A Pterodactyl-style Minecraft server dashboard starter. The Node backend securely keeps the Pterodactyl **Client API key** on the server and proxies server-list, resource, and power requests.

## Important: what this does and does not do

- This is a dashboard for an **existing Pterodactyl installation**.
- It does not install Pterodactyl Panel, Wings, Docker, or create game servers.
- The actual Minecraft server process runs on a machine/node managed by Pterodactyl Wings.
- GitHub stores the source code. GitHub Pages cannot run this Node backend.
- Render's free web service may sleep when idle and has limited resources. It is suitable for testing, not guaranteed 24/7 hosting.
- Do not put your Pterodactyl API key in `public/`, HTML, browser JavaScript, or a public GitHub repository.

## 1. Requirements

1. An existing Pterodactyl Panel with a working Wings node and at least one server assigned to your account.
2. A Pterodactyl **Client API key** created in your account's API Credentials page.
3. A GitHub account.

## 2. Upload to GitHub

1. Create a new repository named `nexus-panel`.
2. Upload all files in this folder, including the `public` folder.
3. Do not upload your real `.env` file or API key.

## 3. Deploy on Render

1. Sign in at https://render.com and choose **New → Web Service**.
2. Connect your `nexus-panel` GitHub repository.
3. Render detects `render.yaml`; use the settings below if prompted:
   - Runtime: Node
   - Build command: `npm install`
   - Start command: `npm start`
   - Plan: Free
4. In Render's Environment settings, add:
   - `PTERO_URL` = your panel URL, e.g. `https://panel.yourdomain.com`
   - `PTERO_CLIENT_API_KEY` = your Client API key (starts with `ptlc_`)
   - `SESSION_SECRET` = a long random secret
5. Deploy. Open the Render URL after deployment.

## 4. Run locally on Windows 11

Install Node.js 20 or newer. Open PowerShell in this folder and run:

```powershell
Copy-Item .env.example .env
notepad .env
npm install
npm start
```

Edit `.env` and enter your actual Pterodactyl URL and Client API key. Then visit http://localhost:3000.

## 5. Test the backend

Open `https://YOUR-RENDER-URL/health`. You should see JSON with `"ok": true`.
Then open the panel homepage. If the API settings are valid, your accessible Pterodactyl servers appear.

## Troubleshooting

- **503 Pterodactyl is not configured**: set both environment variables in Render and redeploy.
- **401 / 403**: the key is wrong, revoked, or lacks the required client permissions. Create a fresh Client API key in your own Pterodactyl account.
- **404**: check that `PTERO_URL` is the panel base URL, not `/api/client`.
- **Connection / TLS errors**: your panel must be reachable over HTTPS from Render.
- **No servers**: make sure the Pterodactyl account owning the API key has servers assigned.
- **Power actions fail**: check the server is installed and its Wings node is online.

## Security

This starter uses a single server-side API key, so anyone who can access the deployed dashboard may be able to see and control servers available to that key. Keep the Render service private or add proper user authentication and authorization before sharing it. Rotate the API key immediately if it is exposed. Do not use an Application API key here.
