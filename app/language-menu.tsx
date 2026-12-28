"use client";

import { useState } from "react";
import { helpLanguage, targetLanguages, type TargetCode } from "../data/settings.ts";
import { EscapeRoom } from "./escape-room";

export function LanguageMenu() {
  const [selection, setSelection] = useState<TargetCode | null>(null);

  if (selection) {
    return <EscapeRoom key={selection} language={selection} onLanguageMenu={() => setSelection(null)} />;
  }

  return <main className="shell menu-shell">
    <header className="topbar">
      <div className="brand"><span className="lock-mark" aria-hidden="true" /><div>The language Lock<small>A voice escape room</small></div></div>
      <span className="languages">{helpLanguage.name} help</span>
    </header>
    <section className="language-menu" aria-labelledby="choose-language">
      <div className="language-intro">
        <h1 id="choose-language">Which language will you learn?</h1>
        <p>Speak to the watchman, find the key, and escape the library. Instructions, hints, and translations are in English.</p>
      </div>
      <div className="language-choices">
        {Object.values(targetLanguages).map(target =>
          <button className="language-choice" key={target.code} onClick={() => setSelection(target.code)}>
            <span className="native-language" lang={target.code} aria-hidden="true">{target.nativeName}</span>
            <span className="choice-name">{target.name}</span>
            <span aria-hidden="true" className="choice-arrow">→</span>
          </button>)}
      </div>
    </section>
    <footer>Sarvam Year-End Hackathon · Learn a New Skill</footer>
  </main>;
}
