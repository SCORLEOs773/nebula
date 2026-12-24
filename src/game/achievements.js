// Milestones. Text lives here so it is easy to edit. Add more any time.
export const ACHIEVEMENTS = {
  first_flight: { title: "LIFT", text: "You flew with the jetpack." },
  first_structure: {
    title: "BUILDERS",
    text: "You found something that was made.",
  },
  first_contact: {
    title: "OTHER LIGHTS",
    text: "You passed close to another ship.",
  },
  first_victory: {
    title: "STILL HERE",
    text: "You survived your first raider.",
  },
  first_artifact: {
    title: "KEEPSAKE",
    text: "You recovered your first artifact.",
  },
  legend_artifact: {
    title: "PRICELESS",
    text: "You recovered a legendary artifact.",
  },
  first_trade: {
    title: "OPEN FOR BUSINESS",
    text: "You made your first trade.",
  },
  first_contract: {
    title: "HIRED HAND",
    text: "You completed your first contract.",
  },
  first_warden: { title: "TRESPASSER", text: "You brought down a Warden." },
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
  entered: {
    title: "THROUGH THE DOOR",
    text: "You stepped into the structure.",
  },
  echo_solved: {
    title: "THE ECHO",
    text: "You taught the structure your voice.",
  },
  kept: { title: "THE KEPT", text: "You heard all four MERIDIAN crew." },
  first_choice: {
    title: "A VOICE IN THE QUIET",
    text: "You answered, or chose not to.",
  },
  chapter1: {
    title: "CHAPTER ONE",
    text: "You completed The Last Signal, part one.",
  },
  first_mine: {
    title: "FIRST HAUL",
    text: "You extracted your first resource.",
  },
  upgrade1: {
    title: "UPGRADED",
    text: "You installed your first ship upgrade.",
  },
  salvager: {
    title: "WHAT THE AUTHORITY LEFT",
    text: "You salvaged all three Authority wrecks.",
  },
  jump_core: { title: "WAY OUT", text: "You built the jump core." },
  prospector: {
    title: "PROSPECTOR",
    text: "You extracted every resource on the surface.",
  },
  confession: {
    title: "CORRECTION",
    text: "Control told you what it did to Varga's warning.",
  },
  farewell: {
    title: "THE LAST WORD",
    text: "You said goodbye, or chose not to.",
  },
  chapter2: {
    title: "CHAPTER TWO",
    text: "You completed The Way Out.",
  },
  drift_jump: {
    title: "FIRST JUMP",
    text: "You left one sun behind for another.",
  },
  drift_five: {
    title: "FIVE LIGHTS",
    text: "You have been to five different stars.",
  },
  drift_survey: {
    title: "EVERY WORLD",
    text: "You surveyed every world in a system.",
  },
  cosmo_first: { title: "FIRST ENTRY", text: "You added to the Cosmopedia." },
  cosmo_rare: { title: "RARE FIND", text: "You discovered something rare." },
  cosmo_epic: { title: "EPIC FIND", text: "You discovered something epic." },
  cosmo_legend: {
    title: "ONCE IN A GALAXY",
    text: "You discovered something legendary.",
  },
  cosmo_25: { title: "CURATOR", text: "You recorded 25 discoveries." },
  cosmo_100: { title: "ENCYCLOPAEDIST", text: "You recorded 100 discoveries." },
  first_life: { title: "NOT ALONE", text: "You recorded a living creature." },
  drift_land5: {
    title: "FIVE WORLDS UNDERFOOT",
    text: "You landed on five different worlds.",
  },
};
export const ACHIEVEMENT_COUNT = Object.keys(ACHIEVEMENTS).length;
