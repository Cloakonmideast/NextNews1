# NextNews

NextNews is a React and Vite app with a Flask backend. It finds news through SerpAPI, summarizes articles and answers questions with Gemini, and can turn a search summary into an audio broadcast with ElevenLabs.

## Run locally

Use Node.js 20 or later and Python 3.11 or later.

1. In `backend`, create a virtual environment and install `requirements.txt`.
2. Copy `backend/.env.example` to `backend/.env` and set `SERPAPI_API_KEY` and `GEMINI_API_KEY`. Set `ELEVEN_API_KEY` with text-to-speech permission for audio. Set `ELEVEN_VOICE_ID` if your account uses a different voice.
3. Start the backend.

   ```text
   cd backend
   python app.py
   ```

4. In another terminal, start the frontend.

   ```text
   cd NextNews
   npm ci
   npm run dev
   ```

The frontend uses the Vite proxy for `/api`. If Flask is listening at a different address, set `NEXTNEWS_PROXY_TARGET` before starting Vite.

## Build and serve

Run `npm run build` in `NextNews`. Flask serves the resulting `dist` directory and the `/api` endpoints. For a separate frontend host, set `VITE_API_BASE_URL` at build time to the API base, such as `https://api.example.com/api`, and set `NEXTNEWS_ALLOWED_ORIGINS` on the backend to the frontend origins. Configure the frontend host to serve `index.html` for client routes.

The backend saves search sessions, articles, summaries, audio and contact submissions in SQLite. Set `NEXTNEWS_DATABASE` to an absolute path on persistent storage to keep them across deployments. The default is `backend/instance/nextnews.sqlite3`. Contact submissions are recorded in the database’s `feedback` table. A contact submission uses no email service.

## Framing analysis

On the news home page, select **Prepare reviews for all stories** to send all displayed stories with readable text that still need a review in one Gemini request. Open any story and select **Review article** to see its result. You can also review up to five search results together.

NextNews checks for loaded language, headline–body mismatch and unclear attribution. It saves extracted article text and verified reviews in SQLite for 24 hours. It retrieves the saved article text before contacting the publisher again and reuses a matching review without calling Gemini. Each finding includes an excerpt verified against the retrieved text.

## Checks

- Run `python -m unittest discover -v` in `backend`.
- Run `npm run lint` and `npm run build` in `NextNews`.

Licensed under the Apache License 2.0.
