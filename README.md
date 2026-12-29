# The Language Lock

I built this for the Sarvam Year-End Hackathon under the Learn a New Skill track. The idea came from wanting to make spoken language practice feel more like a game than a lesson.

## What it does

The Language Lock is a voice-based game for learning Marathi and Kannada, with English help throughout. You start in a story, learn a few useful phrases, and then speak to a character to move forward.

In the library story, you need to ask the watchman for water, find a missing key by following his directions, and politely ask him to open the door. Kannada also has an auto-rickshaw story where you ask for a ride, listen to the fare, and request a stop at the metro station.

The game accepts understandable beginner speech even if the phrasing is imperfect. There are audio examples, English translations, hints, a timer, and a suspicion meter. At the end, you get a review of what you learned and can practise phrases again. The library has a 3D view with a 2D fallback, and you can type a reply if the microphone is unavailable.

## How to run it

You will need Node.js 22.18 or newer, npm, and a Sarvam API key.

1. Clone the repository and install the dependencies.

   ```bash
   git clone https://github.com/Suyog-A/the-language-lock.git
   cd the-language-lock
   npm install
   ```

2. Create a file named `.env.local` in the project folder using `.env.example` as a template. Get your API key from the [Sarvam dashboard](https://indus.sarvam.ai/) and fill in the value locally.

   ```dotenv
   SARVAM_API_KEY=
   ```

3. Start the development server.

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000), choose Marathi or Kannada, and allow microphone access when the game asks.

The app uses the API key only on the server. The example environment file is blank, and the real environment file is ignored by Git. Keep your key out of the source code and GitHub.

## Sarvam products used

| Product | What it does in the game |
| --- | --- |
| Saaras v4 | Converts the player's Marathi or Kannada speech into text. |
| Sarvam Prism | Scores how well the reply matches the task, whether it is in the target language and how polite it is. The game uses these scores to decide progress and suspicion. |
| Sarvam 105B | Handles unexpected replies and offers more natural ways to say a phrase. |
| Bulbul v3 | Voices the watchman and driver and reads out the practice phrases. |
| Sarvam Translate | Provides English translations for subtitles and hints. |

I used the [Sarvam API documentation](https://docs.sarvam.ai/) for the integrations. Frequently used audio and translations are cached to save API calls.

## Built with

Next.js, TypeScript, React Three Fiber and Three.js. The game rules are handled in TypeScript, while Sarvam helps the game understand speech and respond. Story dialogue for each language is stored separately from the game logic.

## Testing and deployment

Run `npm test` for the local tests and `npm run build` to check the production build. The optional `npm run smoke:sarvam` command checks the live Sarvam integrations and uses API credits. The fixed phrase media cache is included in the repository, so you can start the game without rebuilding it.

For Vercel, import this repository as a Next.js project and set `SARVAM_API_KEY` in the project's server-side environment variables before deploying.

## Demo

Start with Marathi, ask for water, follow the watchman's directions to the key, and politely ask him to open the door. The review screen shows the phrases you used. Then switch to Kannada and try Auto to the Metro to see how the same idea works in an everyday conversation.
