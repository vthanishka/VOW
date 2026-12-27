/** Counts how often each visitor asks, so one person or a robot can't use up everyone's photo searches. Kept in memory, so it's a speed bump and not a wall. */
export function makeLimit(most: number, ms: number) {
  const seen = new Map<string, { count: number; until: number }>();
  return (who: string, now = Date.now()): boolean => {
    const known = seen.get(who);
    if (known && known.until > now) return ++known.count <= most;
    if (seen.size > 5000) for (const [key, value] of seen) if (value.until <= now) seen.delete(key);
    seen.set(who, { count: 1, until: now + ms });
    return true;
  };
}
