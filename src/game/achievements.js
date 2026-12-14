// Milestones. Text lives here so it is easy to edit. Add more any time.
export const ACHIEVEMENTS = {
  first_scan: { title: "FIRST LIGHT", text: "You scanned your first world." },
  boost: { title: "BURN", text: "You pushed the engines to full boost." },
  signal_found: {
    title: "SOURCE IDENTIFIED",
    text: "You traced the MERIDIAN beacon.",
  },
  touchdown: {
    title: "GROUNDED",
    text: "You made planetfall on an unknown world.",
  },
  cartographer: {
    title: "CARTOGRAPHER",
    text: "You surveyed every world in Vesper.",
  },
  wreck_found: {
    title: "WHAT REMAINS",
    text: "You found the wreck of the MERIDIAN.",
  },
  archivist: { title: "ARCHIVIST", text: "You recovered every crew fragment." },
  threshold: { title: "THRESHOLD", text: "You stood before the door." },
};
export const ACHIEVEMENT_COUNT = Object.keys(ACHIEVEMENTS).length;
