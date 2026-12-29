"use client";

import { useEffect, useReducer, useRef, useState, type FormEvent } from "react";
import { AutoScene } from "./auto-scene";
import { getLine, roomsFor, type ChoiceId, type LineId, type StoryId } from "../data/story.ts";
import { helpLanguage, recordingSeconds, targetLanguages, type TargetCode } from "../data/settings.ts";
import { gameReducer, hintCosts, newGame } from "../lib/game.ts";
import { record } from "../lib/record.ts";
import type { SpokenLine, Turn } from "../lib/turn.ts";
import type { Timing } from "../lib/sarvam.ts";
import { LibraryScene } from "./library-scene";

type LineMedia = { audio?: string; en: string; warnings: string[]; timings: Timing[] };
type Activity = "mic" | "recording" | "turn" | "audio" | null;
type PracticeAttempt = Pick<Turn, "transcript" | "passed" | "correction">;

function Phrase({ id, language, play, english }: { id: LineId; language: TargetCode; play?: (id: LineId) => void; english?: string }) {
  const line = getLine(language, id);
  return <div className="phrase">
    <div><strong lang={language}>{line.native}</strong><span>{line.roman}</span><small>{english || line.en}</small></div>
    {play && <button className="icon" aria-label={`Play “${line.en}”`} onClick={() => play(id)}>▶</button>}
  </div>;
}

function Subtitle({ spoken, english, replay, label, language }: {
  spoken: SpokenLine; english?: string; replay?: () => void; label: string; language: TargetCode;
}) {
  const line = "fixed" in spoken ? getLine(language, spoken.fixed) : spoken.line;
  return <div className="subtitle"><div className="speaker-name">{label}</div>
    <p lang={language}>{line.native}</p>
    <div className="subtitle-actions">
      {replay && <button type="button" onClick={replay}>▶ Replay</button>}
      <details key={line.native}><summary>Show translation</summary><span>{line.roman}</span><span>{english || line.en}</span></details>
    </div>
  </div>;
}

export function EscapeRoom({ language, story, onLanguageMenu }: { language: TargetCode; story: StoryId; onLanguageMenu: () => void }) {
  const targetLanguage = targetLanguages[language];
  const autoRide = story === "auto";
  const rooms = roomsFor(story);
  const speaker = autoRide ? "The driver" : "The watchman";
  const stepLabel = autoRide ? "Step" : "Room";
  const [game, dispatch] = useReducer(gameReducer, story, newGame);
  const [activity, setActivity] = useState<Activity>(null);
  const [typed, setTyped] = useState("");
  const [typing, setTyping] = useState(false);
  const [message, setMessage] = useState("");
  const [transcript, setTranscript] = useState("");
  const [timings, setTimings] = useState<Timing[]>([]);
  const [heard, setHeard] = useState<SpokenLine | null>(null);
  const [watchmanSpeaking, setWatchmanSpeaking] = useState(false);
  const [correction, setCorrection] = useState<SpokenLine | null>(null);
  const [reviewCorrections, setReviewCorrections] = useState<Partial<Record<number, SpokenLine>>>({});
  const [practiceRoom, setPracticeRoom] = useState<number | null>(null);
  const [practiceAttempt, setPracticeAttempt] = useState<PracticeAttempt | null>(null);
  const [subtitles, setSubtitles] = useState<Partial<Record<LineId, string>>>({});
  const audio = useRef<HTMLAudioElement | null>(null);
  const media = useRef(new Map<LineId, LineMedia>());
  const recorder = useRef<Awaited<ReturnType<typeof record>> | null>(null);
  const lock = useRef<Activity>(null);
  const pendingMic = useRef<AbortController | null>(null);
  const stage = rooms[game.room];
  const activeRoom = game.phase === "speak" ? game.room : game.phase === "escaped" ? practiceRoom : null;
  const counting = game.phase === "speak" || game.phase === "find";
  const seconds = Math.ceil(game.remaining / 1000);

  useEffect(() => {
    if (!counting || (activity && activity !== "recording")) return;
    let previous = performance.now();
    const interval = window.setInterval(() => {
      const now = performance.now();
      const ms = now - previous;
      previous = now;
      dispatch({ type: "tick", ms });
    }, 100);
    return () => window.clearInterval(interval);
  }, [counting, activity]);

  useEffect(() => {
    if (game.phase === "failed" && recorder.current) {
      recorder.current.finish(false);
      recorder.current = null;
      lock.current = null;
      setActivity(null);
    }
  }, [game.phase]);

  useEffect(() => () => {
    pendingMic.current?.abort();
    recorder.current?.finish(false);
    audio.current?.pause();
  }, []);

  function busy(next: Activity) {
    lock.current = next;
    setActivity(next);
  }

  function stopAudio() {
    audio.current?.pause();
    audio.current = null;
    setWatchmanSpeaking(false);
  }

  function startAudio(base64: string, watchmanVoice = false) {
    stopAudio();
    const player = new Audio("data:audio/mpeg;base64," + base64);
    audio.current = player;
    if (watchmanVoice) {
      const setSpeaking = (speaking: boolean) => {
        if (audio.current === player) setWatchmanSpeaking(speaking);
      };
      player.onplaying = () => setSpeaking(true);
      player.onpause = player.onended = player.onerror = player.onwaiting = () => setSpeaking(false);
    }
    void player.play().catch(() => {
      if (audio.current !== player) return;
      setWatchmanSpeaking(false);
      setMessage(previous => previous || "Tap Replay to hear the line.");
    });
  }

  async function loadLine(id: LineId): Promise<LineMedia> {
    const cached = media.current.get(id);
    if (cached) return { ...cached, timings: [] };
    const response = await fetch("/api/line?" + new URLSearchParams({ id, language }), { signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error("Could not load the phrase audio. Please retry.");
    const result = await response.json() as LineMedia;
    if (!result.warnings.length) media.current.set(id, result);
    setSubtitles(previous => ({ ...previous, [id]: result.en }));
    return result;
  }

  async function playLine(id: LineId, watchmanVoice = false) {
    if (lock.current) return;
    busy("audio");
    setMessage("");
    try {
      const result = await loadLine(id);
      if (result.timings.length) setTimings(result.timings);
      if (result.audio) startAudio(result.audio, watchmanVoice);
      if (result.warnings.length) setMessage(result.warnings.join(" "));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Audio is unavailable.");
    } finally {
      busy(null);
    }
  }

  async function submit(input: string | Blob) {
    if ((lock.current && lock.current !== "recording") || activeRoom === null) return;
    const practising = game.phase === "escaped";
    if (practising) setPracticeAttempt(null);
    busy("turn");
    stopAudio();
    setMessage("");
    setTimings([]);
    const form = new FormData();
    form.set("room", String(activeRoom));
    form.set("language", language);
    form.set("story", story);
    if (typeof input === "string") form.set("text", input);
    else form.set("audio", input, "learner.wav");
    try {
      const response = await fetch("/api/turn", { method: "POST", body: form, signal: AbortSignal.timeout(45_000) });
      const result = await response.json() as Turn | { error: string; timings: Timing[] };
      setTimings(result.timings || []);
      if ("error" in result) {
        if (response.status === 422 && typeof input !== "string") setTyping(true);
        setMessage(result.error);
        return;
      }
      setTyped("");
      if (practising) {
        setPracticeAttempt({ transcript: result.transcript, passed: result.passed, correction: result.correction });
        setMessage(result.warnings.join(" "));
        return;
      }
      setTranscript(result.transcript);
      if (result.passed) setReviewCorrections(previous => ({ ...previous, [activeRoom]: result.correction }));
      setHeard(result.reply);
      setCorrection(result.correction || null);
      dispatch({ type: "turn", passed: result.passed, suspicion: result.suspicion, transcript: result.transcript });
      let warnings = [...result.warnings];
      if ("fixed" in result.reply) {
        try {
          const fixed = await loadLine(result.reply.fixed);
          setTimings([...result.timings, ...fixed.timings]);
          if (fixed.audio) startAudio(fixed.audio, true);
          warnings = [...warnings, ...fixed.warnings];
        } catch {
          warnings.push("The reply audio could not load. Tap Replay to try again.");
        }
      } else if (result.reply.audio) startAudio(result.reply.audio, true);
      setMessage([...new Set(warnings)].join(" "));
    } catch (error) {
      const timedOut = error instanceof DOMException && error.name === "TimeoutError";
      setMessage(timedOut ? `${speaker} took too long to reply. Try again.` : "The request could not finish. Check your connection and try again.");
    } finally {
      busy(null);
    }
  }

  function cancelMic() {
    pendingMic.current?.abort();
    pendingMic.current = null;
    busy(null);
    setTyping(true);
    setMessage(`Microphone setup cancelled. You can type your ${targetLanguage.name} reply below.`);
  }

  async function toggleMic() {
    if (recorder.current) {
      recorder.current.finish(true);
      recorder.current = null;
      return;
    }
    if (lock.current || activeRoom === null) return;
    busy("mic");
    const permission = new AbortController();
    pendingMic.current = permission;
    stopAudio();
    setMessage("");
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) throw new Error("Microphone unavailable");
      const capture = await record(clip => {
        recorder.current = null;
        void submit(clip);
      }, permission.signal);
      if (permission.signal.aborted) {
        capture.finish(false);
        return;
      }
      recorder.current = capture;
      busy("recording");
    } catch (error) {
      if (permission.signal.aborted) return;
      busy(null);
      setTyping(true);
      const denied = error instanceof DOMException && error.name === "NotAllowedError";
      setMessage(denied
        ? `Microphone permission was denied. Allow access in your browser or type your ${targetLanguage.name} reply.`
        : `Could not start the microphone. Check your audio device or type your ${targetLanguage.name} reply.`);
    } finally {
      if (pendingMic.current === permission) pendingMic.current = null;
    }
  }

  function startRoom() {
    if (lock.current) return;
    dispatch({ type: "start" });
    setHeard({ fixed: stage.intro });
    void playLine(stage.intro, true);
  }

  function changeRoom(action: "next" | "retry") {
    if (lock.current) return;
    stopAudio();
    dispatch({ type: action });
    setHeard(null);
    setCorrection(null);
    setTranscript("");
    setMessage("");
    setTyped("");
    setTimings([]);
  }

  function pickChoice(choice: ChoiceId) {
    if (lock.current || game.phase !== "find" || !stage.choice) return;
    dispatch({ type: "choice", choice });
    if (choice === stage.choice.correct) {
      setHeard({ fixed: stage.choice.success });
      void playLine(stage.choice.success, true);
    } else setMessage(stage.choice.retry);
  }

  function sendTyped(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (typed.trim()) void submit(typed.trim());
  }

  function changePractice(room: number | null) {
    if (lock.current) return;
    stopAudio();
    setPracticeRoom(room);
    setPracticeAttempt(null);
    setTyping(false);
    setTyped("");
    setMessage("");
    setTimings([]);
  }

  function renderSpoken(spoken: SpokenLine, label: string, watchmanVoice = false) {
    if ("fixed" in spoken) {
      const id = spoken.fixed;
      return <Subtitle language={language} spoken={spoken} english={subtitles[id]} replay={() => void playLine(id, watchmanVoice)} label={label} />;
    }
    const recording = spoken.audio;
    return <Subtitle language={language} spoken={spoken} replay={recording ? () => { if (!lock.current) startAudio(recording, watchmanVoice); } : undefined} label={label} />;
  }

  function replyControls(practise = false) {
    return <>
      <button className={`primary mic ${activity === "recording" ? "recording" : ""}`}
        disabled={Boolean(activity && activity !== "recording")} onClick={() => void toggleMic()}>
        {activity === "recording" ? "■  Stop recording" : activity === "turn" ? "Listening to your reply…" : activity === "mic" ? "Opening microphone…" : practise ? "Speak your practice reply" : `Speak ${targetLanguage.name}`}
      </button>
      <p className="fine">{activity === "recording" ? "Say your phrase now." : `Record up to ${recordingSeconds} seconds.`}</p>
      <button className="text-button" onClick={activity === "mic" ? cancelMic : () => setTyping(!typing)}>
        {activity === "mic" ? "Cancel microphone and type instead" : typing ? "Hide typed reply" : "Type a reply instead"}
      </button>
      {typing && <form onSubmit={sendTyped}>
        <label htmlFor="typed">{targetLanguage.name} in {targetLanguage.script} or Latin letters</label>
        <div className="type-row"><input id="typed" value={typed} onChange={event => setTyped(event.target.value)} maxLength={240} autoComplete="off" required />
          <button disabled={Boolean(activity) || !typed.trim()} type="submit">Send</button></div>
      </form>}
    </>;
  }

  return <main className="shell">
    <header className="topbar">
      <div className="brand"><span className="lock-mark" aria-hidden="true" /><div>The language Lock<small>{autoRide ? "Auto to the Metro" : `A ${targetLanguage.name} voice escape room`}</small></div></div>
      <div className="language-tools"><span className="languages">{targetLanguage.name} practice · {helpLanguage.name} help</span>
        <button type="button" disabled={Boolean(activity)} onClick={onLanguageMenu}>{language === "kn-IN" ? "Change story" : "Change language"}</button></div>
    </header>

    <nav className="stages" aria-label={autoRide ? "Ride progress" : "Room progress"}>{rooms.map((room, index) => <span key={room.title}
      aria-current={index === game.room ? "step" : undefined} className={index === game.room ? "current" : index < game.room ? "done" : ""}>
      <b>{index < game.room ? "✓" : String(index + 1).padStart(2, "0")}</b>{room.location}
    </span>)}</nav>

    <div className="board">
      <div className="left-pane">
        {autoRide
          ? <AutoScene stage={game.room} phase={game.phase} onChoice={pickChoice} busy={Boolean(activity)} speaking={watchmanSpeaking} />
          : <LibraryScene room={game.room} phase={game.phase} suspicion={game.suspicion} onSpot={pickChoice} busy={Boolean(activity)} speaking={watchmanSpeaking} />}
        <div className="meters">
          <div><span>Time left</span><strong className={seconds <= 15 ? "low" : ""}>
            {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
          </strong>{counting && activity && activity !== "recording" && <small>Paused</small>}</div>
          <div><span>Suspicion</span><progress max={100} value={game.suspicion} aria-label="Suspicion" /><small>{game.suspicion}%</small></div>
        </div>
        {heard && renderSpoken(heard, speaker, true)}
        {transcript && <p className="transcript">Your reply <span lang={language}>{transcript}</span></p>}
        {correction && renderSpoken(correction, game.phase === "speak" ? "Try saying" : "A more natural way to say it")}
      </div>

      <section className="panel" aria-labelledby="goal">
        <span className="eyebrow">{game.phase === "escaped" ? (autoRide ? "Ride complete" : "Library escaped") : `${stepLabel} ${game.room + 1} of ${rooms.length}`}</span>
        <h1 id="goal">{game.phase === "escaped" ? (autoRide ? "You made it to the metro." : "You found your way out.") : stage.title}</h1>
        {game.phase !== "escaped" && <p className="objective">{stage.task}</p>}
        {game.phase === "lesson" && <>
          <h2>Three useful phrases</h2>
          <div className="phrases">{stage.phrases.map(id => <Phrase language={language} key={id} id={id} play={id => void playLine(id)} />)}</div>
          <button className="primary" disabled={Boolean(activity)} onClick={startRoom}>Start {stepLabel.toLowerCase()} <span aria-hidden="true">→</span></button>
          <p className="fine">The timer starts when you begin.</p>
        </>}
        {game.phase === "speak" && <>
          {replyControls()}
          <div className="hints">
            <button disabled={game.hints >= 3 || Boolean(activity)} onClick={() => {
              dispatch({ type: "hint" });
              const id = stage.hints[game.hints];
              if (game.hints === 2 && game.remaining > hintCosts[2] * 1000) void playLine(id);
              else if (id && game.remaining > hintCosts[game.hints] * 1000) {
                busy("audio");
                void loadLine(id).then(result => {
                  setTimings(result.timings);
                  if (result.warnings.length) setMessage(result.warnings.join(" "));
                }).catch(() => setMessage("Hint translation could not load. The phrase below is available."))
                  .finally(() => busy(null));
              }
            }}>{game.hints >= 3 ? "All hints revealed" : `Reveal hint · −${hintCosts[game.hints]}s`}</button>
            {game.hints > 0 && <>
              <Phrase language={language} id={stage.hints[game.hints - 1]} english={subtitles[stage.hints[game.hints - 1]]}
                play={game.hints === 3 ? id => void playLine(id) : undefined} />
            </>}
          </div>
        </>}
        {game.phase === "find" && <p className="feedback">{stage.choice?.prompt}</p>}
        {game.phase === "cleared" && <>
          {!autoRide && game.room === 0 && <div className="feedback"><strong>Note on the bottle</strong><Phrase language={language} id="note" /></div>}
          {!autoRide && game.room === 1 && <p className="feedback">You have the key. The library exit is ahead.</p>}
          {autoRide && <p className="feedback">{game.room === 0 ? "The driver agrees to take you. Ask the fare before you get in." : "You heard the fare correctly. Your next stop is the metro entrance."}</p>}
          <button className="primary" disabled={Boolean(activity)} onClick={() => changeRoom("next")}>Next {stepLabel.toLowerCase()} <span aria-hidden="true">→</span></button>
        </>}
        {game.phase === "failed" && <>
          <p className="feedback">{game.remaining <= 0 ? "Time ran out." : `${speaker} is too suspicious.`} You can try again.</p>
          <button className="primary" disabled={Boolean(activity)} onClick={() => changeRoom("retry")}>Retry {stepLabel.toLowerCase()}</button>
        </>}
        {game.phase === "escaped" && <div className="end-card">
          <h2>Review and practise</h2>
          <p className="fine">Try any phrase again without the timer or suspicion meter affecting your run.</p>
          {game.results.map(result => {
            const reviewRoom = rooms[result.room];
            const suggestion = reviewCorrections[result.room];
            const natural: SpokenLine = suggestion && ("fixed" in suggestion || suggestion.audio)
              ? suggestion
              : { fixed: reviewRoom.hints[2] };
            const line = "fixed" in natural ? getLine(language, natural.fixed) : natural.line;
            const clip = "fixed" in natural ? undefined : natural.audio;
            const open = practiceRoom === result.room;
            return <article className="review-phrase" key={result.room} aria-labelledby={`review-${result.room}`}>
              <header className="review-title">
                <h3 id={`review-${result.room}`}>{reviewRoom.title}</h3>
                <span>{result.helped ? "Used hints" : "No hints"}</span>
              </header>
              <dl className="review-comparison">
                <div><dt>You said</dt><dd lang={language}>{result.transcript}</dd></div>
                <div><dt>A natural version</dt><dd lang={language}>{line.native}</dd>
                  <dd className="review-roman">{line.roman}</dd></div>
                <div><dt>English meaning</dt><dd>{line.en}</dd></div>
              </dl>
              <div className="review-actions">
                <button type="button" disabled={Boolean(activity)} onClick={() => {
                  if ("fixed" in natural) void playLine(natural.fixed);
                  else if (clip && !lock.current) startAudio(clip);
                }}>Hear it</button>
                <button type="button" disabled={Boolean(activity)} aria-expanded={open}
                  onClick={() => changePractice(open ? null : result.room)}>
                  {open ? "Close practice" : "Try saying it again"}
                </button>
              </div>
              {open && <div className="practice-reply">
                {replyControls(true)}
                {practiceAttempt && <div className="practice-result" role="status">
                  <strong>{practiceAttempt.passed ? "That gets the meaning across." : "Try the example above once more."}</strong>
                  <p>Your practice reply <span lang={language}>{practiceAttempt.transcript}</span></p>
                </div>}
                {practiceAttempt?.correction && renderSpoken(practiceAttempt.correction, "Try this version")}
                {message && <p className="status" role="status">{message}</p>}
              </div>}
            </article>;
          })}
          <button className="primary" disabled={Boolean(activity)} onClick={() => window.location.reload()}>Play again</button>
        </div>}
        {practiceRoom === null && <p className="status" role="status">{message}</p>}
      </section>
    </div>
    {timings.length > 0 && <details className="timings" open>
      <summary>API timings</summary>
      <ul>{timings.map((entry, index) => <li key={index}>{entry.product} <strong>{entry.ms} ms</strong>{!entry.ok && " · failed"}</li>)}</ul>
    </details>}
    <footer>Sarvam Year-End Hackathon · Learn a New Skill</footer>
  </main>;
}
