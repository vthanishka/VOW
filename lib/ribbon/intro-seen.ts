/**
 * Remembers that the intro has played since the page was loaded. Refreshing
 * plays it again; moving around inside the site doesn't.
 */

export const REPLAY_EVENT = "vow:replay-intro";

export const introSeen = () => "introSeen" in document.documentElement.dataset;

export function markIntroSeen() {
  document.documentElement.dataset.introSeen = "";
}

export function forgetIntro() {
  delete document.documentElement.dataset.introSeen;
}
