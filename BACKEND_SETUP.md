# Contact form setup

## 1. Email credentials
1. Sign up at resend.com **using gr4153632@gmail.com** (the test sender only delivers to the account owner's address).
2. Create an API key with "Sending access". No Gmail password is needed.
3. The key goes only in `backend/.env` (local) and Render's Environment tab. Never in frontend code or Git.

## 2. Run locally (Node 18+)
    cd backend
    npm install
    cp .env.example .env      # Windows: copy .env.example .env
    # edit .env and paste your key
    npm start
In a second terminal, from the project root: `python -m http.server 8000`, then open http://localhost:8000

## 3. Push to GitHub
Use `git add` / `git push`, not drag-and-drop upload (which ignores .gitignore). Check `git status` shows no `.env`.

## 4. Deploy on Render
New > Web Service > connect the repo, then:
- Root Directory: `backend`
- Build Command: `npm install`
- Start Command: `npm start`
- Instance type: Free
- Environment: `RESEND_API_KEY` = your key (others have defaults)

Open `https://<your-service>.onrender.com/api/health` and expect `{"ok":true}`.

## 5. Connect GitHub Pages
In `js/script.js`, replace `https://YOUR-SERVICE-NAME.onrender.com` with your Render URL (no trailing slash), commit and push.

## 6. Test delivery
1. Send a message from https://gobindraiportfolio.me
2. Check the Gmail inbox and Spam folder.
3. Press Reply: it should address the visitor's email.
4. In Resend > Emails, the message should show "Delivered".
5. Errors are logged in Render > Logs.

Notes: the free Render service sleeps when idle, so the first message can take about a minute. Limit: 5 requests per 15 minutes per IP.
