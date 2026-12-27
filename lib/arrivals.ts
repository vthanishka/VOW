/** Works out who has just come into a room, without saying it twice when someone's connection drops for a moment. */

/** Someone has to be away this long before coming back counts as arriving. */
const AWAY = 2 * 60_000;
/** Without the live channel we only notice people when they change something, so a quiet spell means less. */
const AWAY_UNSEEN = 10 * 60_000;
/** After our own connection comes back, friends turn up again over the next few seconds. They never left. */
const CATCH_UP = 20_000;
const START = 5_000;

export class Arrivals {
  private seen = new Map<string, number>();
  private up = false;
  private met = false;
  private quietUntil: number;
  constructor(now: number) { this.quietUntil = now + START; }

  /** Call whenever something changes. `up` is whether our own live channel works. Gives back whoever just came in. */
  look(here: readonly string[], up: boolean, now: number): string[] {
    const connected = up && !this.up;
    this.up = up;
    if (connected) {
      // Whoever is here as we come in was here first.
      this.quietUntil = this.met ? now + CATCH_UP : now;
      this.met = true;
    }
    const gap = up ? AWAY : AWAY_UNSEEN;
    const fresh = here.filter((id) => now - (this.seen.get(id) ?? -Infinity) > gap);
    for (const id of here) this.seen.set(id, now);
    return connected || now < this.quietUntil ? [] : fresh;
  }
  /** Someone joined the room for the first time, which has a welcome of its own. */
  joined(id: string, now: number) { this.seen.set(id, now); }
}
