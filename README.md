# Mikey's AI

Accessible, voice-first assistant interface for Mikey's Place.

## Included
- Responsive HTML/CSS/JavaScript frontend
- Light blue/white and dark red/black themes
- Browser speech recognition and speech synthesis
- Voice commands: "Mikey listen", "Mikey stop listening"
- AI backend endpoint (`/api/chat`)
- Live web search endpoint (`/api/search`)
- Status endpoint (`/api/status`)

## Run locally
1. Install Node.js.
2. Open this folder in VS Code.
3. Open the terminal and run `npm install`.
4. Install the Vercel CLI if needed: `npm install -g vercel`.
5. Run `vercel dev`.
6. Add environment variables in a local `.env` file or through Vercel's environment tools.

## Required API keys
- `OPENAI_API_KEY`: required for live AI replies.
- `TAVILY_API_KEY`: required for live web search.
- `OPENAI_MODEL`: optional; defaults to `gpt-4.1-mini`.

For deployment, import this project into Vercel and add the environment variables in Project Settings > Environment Variables, then redeploy.

## Voice notes
Voice recognition support varies by browser and operating system. Use a supported browser (desktop Chrome or Edge), allow microphone permission, keep the page open, and enable the microphone using the on-screen control once. The browser then waits for the wake phrase. “Mikey stop listening” pauses assistant responses; the microphone remains in wake-word standby until you disable the site microphone permission or close the page. This standby behavior is necessary for hands-free wake-word reactivation.

## Security
API keys are read only by server-side functions. Do not put secret keys in HTML, CSS, or frontend JavaScript. This is a starter project; add authentication, rate limiting, abuse protection, and privacy controls before making it a public production service.
