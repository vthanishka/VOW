/** Remembers that this browser has already watched the intro. */

const KEY = "vow:intro-seen";
export const REPLAY_EVENT = "vow:replay-intro";

/** Runs before the page appears, so returning visitors never see the intro flash. */
export const INTRO_SEEN_SCRIPT =
  `try{if(localStorage.getItem("${KEY}"))document.documentElement.dataset.introSeen=""}catch{}`;

export const introSeen = () => "introSeen" in document.documentElement.dataset;

export function markIntroSeen() {
  document.documentElement.dataset.introSeen = "";
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    // Storage is blocked. The intro will simply play again next time.
  }
}

export function forgetIntroForNow() {
  delete document.documentElement.dataset.introSeen;
}
