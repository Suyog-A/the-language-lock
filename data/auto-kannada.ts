import type { LanguageLine, Room } from "./story.ts";

// Kannada phrases for a fictional ride. The quoted fare is part of the listening puzzle.
export const autoLines = {
  rideAsk: { native: "ಮೆಟ್ರೋ ನಿಲ್ದಾಣಕ್ಕೆ ಹೋಗುತ್ತೀರಾ?", roman: "Metro nildaanakke hogutteera?", en: "Will you go to the metro station?" },
  stationWord: { native: "ಮೆಟ್ರೋ ನಿಲ್ದಾಣ", roman: "Metro nildaana", en: "Metro station" },
  rideBlank: { native: "___ ಹೋಗುತ್ತೀರಾ?", roman: "___ hogutteera?", en: "Will you go to ___?" },
  driverHello: { native: "ನಮಸ್ಕಾರ. ಎಲ್ಲಿಗೆ ಹೋಗಬೇಕು?", roman: "Namaskaara. Ellige hogabeku?", en: "Hello. Where do you need to go?" },
  rideYes: { native: "ಹೌದು, ಮೆಟ್ರೋ ನಿಲ್ದಾಣಕ್ಕೆ ಹೋಗುತ್ತೇನೆ.", roman: "Haudu, metro nildaanakke hoguttene.", en: "Yes, I’ll go to the metro station." },
  fareAsk: { native: "ಅಲ್ಲಿಗೆ ಎಷ್ಟು ಆಗುತ್ತೆ?", roman: "Allige eshtu aagutte?", en: "How much will it cost to get there?" },
  howMuch: { native: "ಎಷ್ಟು", roman: "Eshtu", en: "How much?" },
  rupees: { native: "ರೂಪಾಯಿ", roman: "Roopaayi", en: "Rupees" },
  fareBlank: { native: "ಅಲ್ಲಿಗೆ ___ ಆಗುತ್ತೆ?", roman: "Allige ___ aagutte?", en: "How much will it cost to get there?" },
  driverFareIntro: { native: "ಸರಿ. ಹೊರಡೋಣವಾ?", roman: "Sari. Horadonaava?", en: "All right. Shall we leave?" },
  driverFare: { native: "ಎಂಬತ್ತು ರೂಪಾಯಿ ಆಗುತ್ತೆ.", roman: "Embatthu roopaayi aagutte.", en: "It’ll cost eighty rupees." },
  fareAccepted: { native: "ಸರಿ, ಹತ್ತಿ. ಹೊರಡೋಣ.", roman: "Sari, hatthi. Horadona.", en: "All right, hop in. Let’s go." },
  stopAsk: { native: "ಇಲ್ಲೇ ನಿಲ್ಲಿಸಿ, ದಯವಿಟ್ಟು.", roman: "Ille nillisi, dayavittu.", en: "Please stop right here." },
  here: { native: "ಇಲ್ಲೇ", roman: "Ille", en: "Right here" },
  stopWord: { native: "ನಿಲ್ಲಿಸಿ", roman: "Nillisi", en: "Please stop" },
  stopBlank: { native: "___ ನಿಲ್ಲಿಸಿ, ದಯವಿಟ್ಟು.", roman: "___ nillisi, dayavittu.", en: "Please stop ___." },
  stopIntro: { native: "ಇಗೋ, ಮೆಟ್ರೋ ನಿಲ್ದಾಣ ಬಂತು.", roman: "Igo, metro nildaana bantu.", en: "Here we are, the metro station." },
  stopYes: { native: "ಸರಿ, ಇಲ್ಲೇ ನಿಲ್ಲಿಸುತ್ತೇನೆ.", roman: "Sari, ille nillisuttene.", en: "All right, I’ll stop right here." },
} as const satisfies Record<string, LanguageLine>;

export const autoRooms: readonly Room[] = [
  {
    title: "Ask for a ride", location: "Auto stand", task: "Ask the driver if they’ll take you to the metro station.", seconds: 75,
    goal: "Ask the auto-rickshaw driver to go to the metro station, or ask if the driver goes to the metro station.",
    phrases: ["rideAsk", "stationWord", "please"], hints: ["stationWord", "rideBlank", "rideAsk"],
    intro: "driverHello", success: "rideYes", requireRespect: false,
  },
  {
    title: "Listen to the fare", location: "Before boarding", task: "Ask what the ride costs, then choose the amount you hear.", seconds: 85,
    goal: "Ask how much the ride to the metro station costs. Accept short natural requests for the fare.",
    phrases: ["fareAsk", "howMuch", "rupees"], hints: ["howMuch", "fareBlank", "fareAsk"],
    intro: "driverFareIntro", success: "driverFare", requireRespect: false,
    choice: {
      prompt: "Listen to the driver, then choose the fare you heard.",
      options: [{ id: "fare-60", label: "₹60" }, { id: "fare-80", label: "₹80" }, { id: "fare-100", label: "₹100" }],
      correct: "fare-80", success: "fareAccepted",
      retry: "That isn’t the amount the driver said. Replay the fare and listen again.",
    },
  },
  {
    title: "Stop at the metro", location: "Metro entrance", task: "Ask the driver to stop right here.", seconds: 75,
    goal: "Ask or tell the auto-rickshaw driver to stop here, at the current location by the metro entrance.",
    phrases: ["stopAsk", "here", "stopWord"], hints: ["here", "stopBlank", "stopAsk"],
    intro: "stopIntro", success: "stopYes", requireRespect: false,
  },
];
