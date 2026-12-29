"use client";

import { useEffect, useRef, useState } from "react";
import { helpLanguage, targetLanguages, type TargetCode } from "../data/settings.ts";
import type { StoryId } from "../data/story.ts";
import { EscapeRoom } from "./escape-room";

const splashDuration = 3500;
type WelcomeStep = "loading" | "intro" | "languages";

export function LanguageMenu() {
  const [welcome, setWelcome] = useState<WelcomeStep>("loading");
  const [language, setLanguage] = useState<TargetCode | null>(null);
  const [story, setStory] = useState<StoryId | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const choosingStory = language === "kn-IN";

  useEffect(() => {
    const timer = window.setTimeout(() => setWelcome("intro"), splashDuration);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!story && welcome !== "loading") heading.current?.focus();
  }, [language, story, welcome]);

  function chooseLanguage(target: TargetCode) {
    setLanguage(target);
    setStory(target === "mr-IN" ? "library" : null);
  }

  function leaveGame() {
    setStory(null);
    if (language === "mr-IN") setLanguage(null);
  }

  if (welcome === "loading") {
    return <main className="startup" aria-label="Language Lock">
      <div className="startup-lock" aria-hidden="true"><span className="lock-mark" /></div>
      <h1>Language Lock</h1>
      <p role="status">Getting your stories ready…</p>
      <div className="startup-progress" aria-hidden="true">
        <span style={{ animationDuration: splashDuration + "ms" }} />
      </div>
    </main>;
  }

  if (language && story) {
    return <EscapeRoom key={`${language}:${story}`} language={language} story={story} onLanguageMenu={leaveGame} />;
  }

  return <main className="shell menu-shell">
    <header className="topbar">
      <div className="brand"><span className="lock-mark" aria-hidden="true" /><div>The language Lock<small>Voice stories</small></div></div>
      <span className="languages">{helpLanguage.name} help</span>
    </header>
    {welcome === "intro"
      ? <section className="language-menu welcome-panel" aria-labelledby="welcome-heading">
        <div className="language-intro">
          <h1 id="welcome-heading" ref={heading} tabIndex={-1}>Speak your way through a story.</h1>
          <p>Practise Marathi or Kannada in short adventures. Ask for what you need, listen for clues, and use what you hear to make your next move.</p>
        </div>
        <ul className="welcome-steps">
          <li><strong>Listen</strong><span>Hear useful phrases with English meanings before each step.</span></li>
          <li><strong>Reply</strong><span>Speak or type. Use a hint when you need one.</span></li>
          <li><strong>Practise</strong><span>Review what you said and try a natural version at your own pace.</span></li>
        </ul>
        <button type="button" className="primary welcome-action" onClick={() => setWelcome("languages")}>
          Choose a language <span aria-hidden="true">→</span>
        </button>
      </section>
      : <section className="language-menu" aria-labelledby="choose-language">
        <div className="language-intro">
          <h1 id="choose-language" ref={heading} tabIndex={-1}>{choosingStory ? "Choose a Kannada story" : "Which language will you learn?"}</h1>
          <p>{choosingStory
            ? "Choose a story to practise Kannada. Both include English help."
            : "Pick Marathi or Kannada to begin. Hints and translations are in English."}</p>
        </div>
        {choosingStory
          ? <>
            <div className="language-choices story-choices">
              <button type="button" className="language-choice" onClick={() => setStory("library")}>
                <span className="choice-name">The Library</span>
                <span className="story-detail">Ask the watchman for water, find the key, and escape.</span>
                <span aria-hidden="true" className="choice-arrow">→</span>
              </button>
              <button type="button" className="language-choice" onClick={() => setStory("auto")}>
                <span className="choice-name">Auto to the Metro</span>
                <span className="story-detail">Ask for a ride, listen for the fare, and get off at the station.</span>
                <span aria-hidden="true" className="choice-arrow">→</span>
              </button>
            </div>
            <button type="button" className="text-button story-back" onClick={() => setLanguage(null)}>Choose another language</button>
          </>
          : <div className="language-choices">
            {Object.values(targetLanguages).map(target =>
              <button type="button" className="language-choice" key={target.code} onClick={() => chooseLanguage(target.code)}>
                <span className="native-language" lang={target.code} aria-hidden="true">{target.nativeName}</span>
                <span className="choice-name">{target.name}</span>
                <span aria-hidden="true" className="choice-arrow">→</span>
              </button>)}
          </div>}
      </section>}
    <footer>Sarvam Year-End Hackathon · Learn a New Skill</footer>
  </main>;
}
