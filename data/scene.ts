export const searchSpots = [
  { id: "book", label: "Inside the book" },
  { id: "door", label: "By the door" },
  { id: "under-table", label: "Under the table" },
] as const;

export type SearchSpot = typeof searchSpots[number]["id"];

export const scenePalettes = [
  { wall: "#655744", floor: "#543b29", wood: "#643f2b", trim: "#9b7448", backdrop: "#24241d", accent: "#f8cd83" },
  { wall: "#405247", floor: "#414835", wood: "#5b4833", trim: "#84815c", backdrop: "#1c2a25", accent: "#d7df99" },
  { wall: "#4d5159", floor: "#45434b", wood: "#5c4543", trim: "#b08769", backdrop: "#212832", accent: "#ffd297" },
] as const;
