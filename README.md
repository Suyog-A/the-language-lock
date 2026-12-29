# The Language Lock

A voice-based game for learning spoken Marathi and Kannada, built for the Sarvam Year-End Hackathon under the Learn a New Skill track.

**Play here: [the-language-lock.onrender.com](https://the-language-lock.onrender.com/)**

The app is hosted on Render's free plan, so the first load may take a minute if it has been inactive.

## What it does

I wanted to make language practice feel more like having a conversation than memorising vocabulary. In The Language Lock, you learn a few useful phrases, speak to a character and use their replies to move through a story. English help is available in both languages, so you can start even if you know neither Marathi nor Kannada.

There are two stories:

- **The Library (Marathi and Kannada):** Ask the watchman for water, follow his directions to find the key, and politely ask him to open the door.
- **Auto to the Metro (Kannada):** Ask an auto-rickshaw driver for a ride, understand the fare and finish the journey at the metro station.

The game accepts different ways of expressing the same meaning rather than expecting an exact sentence. It includes replayable phrase audio, English translations, step-by-step hints, a timer, and a suspicion meter. At the end, you can review what you learned and practise phrases again. The library has a 3D view with a 2D fallback, and typed replies are available if the microphone is unavailable.

## Screenshots

| Language selection | Marathi library | Kannada auto-rickshaw |
| --- | --- | --- |
| ![Language selection](docs/screenshots/language-selection.jpg) | ![Marathi library with phrase cards](docs/screenshots/marathi-library.jpg) | ![Kannada auto-rickshaw story](docs/screenshots/kannada-auto.jpg) |

## How to run locally

You will need Node.js 22.18 or newer, npm and a Sarvam API key.

1. Clone the repo and install dependencies:

   ```bash
   git clone https://github.com/Suyog-A/the-language-lock.git
   cd the-language-lock
   npm ci
   ```

2. Create a file called `.env.local` in the project folder, using `.env.example` as a template. Get a key from the [Sarvam dashboard](https://indus.sarvam.ai/) and enter it after the equals sign:

   ```dotenv
   SARVAM_API_KEY=
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000), choose a language and allow microphone access when prompted.

The API key stays on the server. The example environment file contains no credentials, and the real environment file is ignored by Git. Do not put API keys or passwords in the source code or commit them to GitHub.

## Sarvam products used

| Product | How I used it |
| --- | --- |
| Saaras v4 | Converts the player's Marathi or Kannada speech into text. |
| Sarvam Prism | Scores intent, target language and politeness. The game uses these scores to determine progress and suspicion. |
| Sarvam 105B | Handles unexpected replies and suggests more natural phrasing. |
| Bulbul v3 | Provides character voices and audio for practice phrases. |
| Sarvam Translate | Translates subtitles and hints into English. |

The integrations use the [Sarvam API documentation](https://docs.sarvam.ai/). Frequently used audio and translations are cached to reduce API calls.

## Tech stack

Next.js, TypeScript, React Three Fiber and Three.js. Game rules are written in TypeScript; the AI handles language understanding and conversation, not the game state. Story dialogue and language settings are separate from the game logic.

## Testing and hosting

- `npm test` runs the local tests.
- `npm run build` checks the production build.
- `npm run smoke:sarvam` optionally tests the live Sarvam APIs and uses API credits.

The hosted application runs on Render as a Node web service, with `npm ci && npm run build` as the build command and `npm run start` as the start command. Set `SARVAM_API_KEY` in Render's environment settings, not in the repository.

## Quick demo

Start with Marathi, ask for water, use the watchman's directions to find the key, and politely request that he open the door. Review your phrases on the learning summary, then try the Kannada auto-rickshaw story to practise an everyday conversation.
