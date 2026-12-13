# Routersdor Royal Guards (with backend)

Node.js + Express server that serves the website and stores join / contact form submissions.

## Run locally
1. Install Node.js 18 or newer.
2. `npm install`
3. `ADMIN_PASSWORD=choose-a-password npm start`   (Windows PowerShell: `$env:ADMIN_PASSWORD="choose-a-password"; npm start`)
4. Open http://localhost:3000 and the admin area at http://localhost:3000/admin (any username, your password).

## Deploy (Render)
1. Push this folder to a GitHub repository.
2. On render.com choose New > Web Service and connect the repo.
3. Build command: `npm install`  Start command: `npm start`
4. Add environment variable `ADMIN_PASSWORD`.

Note: submissions are saved in `data/submissions.json`. Free hosts reset files on redeploy, so use a persistent disk or a database for real use.
