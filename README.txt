JOBCONNECT — FULL-STACK ONLINE JOB PORTAL
===========================================

DEPLOYMENT OPTIONS
------------------

1. NETLIFY LIVE DEPLOYMENT (RECOMMENDED: NETLIFY CLI OR GITHUB)
   Deploying via GitHub (Connect Git repo to Netlify) or Netlify CLI enables
   `netlify.toml` + `netlify/functions/api.mjs` + Netlify Blobs so all visitors
   share a persistent cloud database across browsers:
     a) In `JobConnect_Project`, run:
        npx netlify-cli login
        npx netlify-cli deploy --prod
     b) Or push this folder to GitHub and connect the repo in Netlify
        (Build command: leave blank, Publish directory: `.`, Functions: `netlify/functions`).

   * Note on Netlify Drop (drag-and-drop static upload):
     Netlify Drop only hosts static files and ignores `netlify/functions/`.
     `js/static-fallback.js` automatically detects static hosting and activates
     a full browser-local database (`localStorage`) pre-loaded with all 9 companies,
     9 jobs, accounts, dashboards, and `admin.html` so nothing fails with
     "Unable to load companies". For shared multi-user data across visitors, deploy
     via Netlify CLI or GitHub!

2. ONE-CLICK LOCAL SERVER FOR UNIVERSITY PRESENTATION (WINDOWS)
   - Double-click `Start_JobConnect_Server.bat` to start Node.js + SQLite (`server.js`)
     at `http://127.0.0.1:8795/index.html`.
   - Double-click `Open_Database_Viewer.bat` or click "Database" in any footer
     to open `http://127.0.0.1:8795/admin.html`.
   - SQLite DB: `data\jobconnect.db`  |  Resumes: `uploads\resumes\`

3. XAMPP (APACHE + PHP + MYSQL)
   - Start Apache and MySQL in XAMPP.
   - Import `schema.sql` in phpMyAdmin (`online_job_portal`).
   - Copy `JobConnect_Project` to `C:\xampp\htdocs\JobConnect_Project\`.
   - Open `http://localhost/JobConnect_Project/index.html`.

Demo Accounts
-------------
- Demo Job Seeker:  seeker@jobconnect.local   / Demo@123
- Demo Employer:    employer@jobconnect.local / Demo@123
