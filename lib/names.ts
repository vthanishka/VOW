/** An error whose message is safe and useful to show to the user. */
export class UserError extends Error {}

export const MAX_NAME_LENGTH = 60;

export function cleanName(input: string, kind: string, taken: { name: string }[]): string {
  const name = input.trim();
  if (!name) throw new UserError(`Give the ${kind} a name.`);
  if (name.length > MAX_NAME_LENGTH) throw new UserError(`Use ${MAX_NAME_LENGTH} characters or fewer.`);
  if (taken.some((t) => t.name.toLowerCase() === name.toLowerCase())) {
    throw new UserError(`You already have a ${kind} with that name.`);
  }
  return name;
}

export function count(n: number, noun: string, plural = `${noun}s`) {
  return `${n} ${n === 1 ? noun : plural}`;
}
