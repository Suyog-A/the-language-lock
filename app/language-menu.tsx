"use client";

import { useState } from "react";
import { helpLanguage, targetLanguages, type TargetCode } from "../data/settings.ts";
import type { StoryId } from "../data/story.ts";
import { EscapeRoom } from "./escape-room";

export function LanguageMenu() {
  const [language, setLanguage] = useState<TargetCode | null>(null);
  const [story, setStory] = useState<StoryId | null>(null);
  const choosingStory = language === "kn-IN";

  function chooseLanguage(target: TargetCode) {
    setLanguage(target);
    setStory(target === "mr-IN" ? "library" : null);
  }

  function leaveGame() {
    setStory(null);
    if (language === "mr-IN") setLanguage(null);
  }

  if (language && story) {
    return <EscapeRoom key={`${language}:${story}`} language={language} story={story} onLanguageMenu={leaveGame} />;
  }

  return <main className="shell menu-shell">
    <header className="topbar">
      <div className="brand"><span className="lock-mark" aria-hidden="true" /><div>The language Lock<small>Voice stories</small></div></div>
      <span className="languages">{helpLanguage.name} help</span>
    </header>
    <section className="language-menu" aria-labelledby="choose-language">
      <div className="language-intro">
        <h1 id="choose-language">{choosingStory ? "Choose a Kannada story" : "Which language will you learn?"}</h1>
        <p>{choosingStory
          ? "Choose an escape room or practise a real-life conversation. Both stories include English help."
          : "Speak Marathi or Kannada through short stories. Instructions, hints, and translations are in English."}</p>
      </div>
      {choosingStory
        ? <>
          <div className="language-choices story-choices">
            <button className="language-choice" onClick={() => setStory("library")}>
              <span className="choice-name">The Library</span>
              <span className="story-detail">Ask the watchman for water, find the key, and escape.</span>
              <span aria-hidden="true" className="choice-arrow">→</span>
            </button>
            <button className="language-choice" onClick={() => setStory("auto")}>
              <span className="choice-name">Auto to the Metro</span>
              <span className="story-detail">Ask for a ride, listen for the fare, and get off at the station.</span>
              <span aria-hidden="true" className="choice-arrow">→</span>
            </button>
          </div>
          <button type="button" className="text-button story-back" onClick={() => setLanguage(null)}>Choose another language</button>
        </>
        : <div className="language-choices">
          {Object.values(targetLanguages).map(target =>
            <button className="language-choice" key={target.code} onClick={() => chooseLanguage(target.code)}>
              <span className="native-language" lang={target.code} aria-hidden="true">{target.nativeName}</span>
              <span className="choice-name">{target.name}</span>
              <span aria-hidden="true" className="choice-arrow">→</span>
            </button>)}
        </div>}
    </section>
    <footer>Sarvam Year-End Hackathon · Learn a New Skill</footer>
  </main>;
}
