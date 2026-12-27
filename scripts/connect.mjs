// Asks for the Firebase and Unsplash values and writes them to .env.local: npm run connect
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

const FILE = new URL("../.env.local", import.meta.url);
const NAMES = {
  apiKey: "NEXT_PUBLIC_FIREBASE_API_KEY",
  authDomain: "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  projectId: "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  appId: "NEXT_PUBLIC_FIREBASE_APP_ID",
};

const input = createInterface({ input: process.stdin });
const waiting = [];
let receive = null;
let ended = false;
input.on("line", (line) => (receive ? receive(line) : waiting.push(line)));
input.on("close", () => { ended = true; receive?.(null); });
const nextLine = () => new Promise((resolve) => {
  if (waiting.length) return resolve(waiting.shift());
  if (ended) return resolve(null);
  receive = (line) => { receive = null; resolve(line); };
});
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function findConfig(text) {
  const found = {};
  for (const name of Object.keys(NAMES)) {
    const value = text.match(new RegExp(`\\b${name}["']?\\s*:\\s*["']([^"'\\s]+)["']`))?.[1];
    if (value) found[name] = value;
  }
  return found;
}

console.log("\n1 of 2: copy the whole firebaseConfig block from Firebase, paste it here and press Enter.");
console.log("  (Firebase: gear icon > Project settings > Your apps. To skip, type skip and press Enter.)\n");
let pasted = "";
let config = {};
for (;;) {
  const line = await nextLine();
  if (line === null || line.trim().toLowerCase() === "skip") { config = {}; break; }
  pasted += `${line}\n`;
  config = findConfig(pasted);
  if (Object.keys(config).length === Object.keys(NAMES).length) {
    // The rest of a paste arrives at once. Don't take it as the next answer.
    await pause(400);
    waiting.length = 0;
    break;
  }
  if (/^\s*\}\s*;?\s*$/.test(line)) {
    const missing = Object.keys(NAMES).filter((name) => !config[name]);
    console.log(`\nThat block has no ${missing.join(", ")}. Copy it again from the "const firebaseConfig" line to the closing "};" and paste it here.\n`);
    pasted = "";
  }
}

console.log("\n2 of 2: paste your Unsplash Access Key and press Enter. No key yet? Just press Enter.");
console.log("  (Unsplash: unsplash.com/oauth/applications > your app > Keys > Access Key. Not the Secret key.)\n");
const unsplash = ((await nextLine()) ?? "").trim();
input.close();

const values = Object.fromEntries(Object.entries(config).map(([name, value]) => [NAMES[name], value]));
if (unsplash) values.UNSPLASH_ACCESS_KEY = unsplash;

if (Object.keys(values).length === 0) {
  console.log("\nNothing was changed.");
} else {
  if (!existsSync(FILE)) copyFileSync(new URL("../.env.example", import.meta.url), FILE);
  let text = readFileSync(FILE, "utf8");
  for (const [name, value] of Object.entries(values)) {
    const line = new RegExp(`^${name}=.*$`, "m");
    // A function, so a $ in a value is kept as it is.
    text = line.test(text) ? text.replace(line, () => `${name}=${value}`) : `${text.trimEnd()}\n${name}=${value}\n`;
  }
  writeFileSync(FILE, text);
  console.log("\nSaved in .env.local.");
  console.log(`  Firebase: ${config.projectId ? `yes, project "${config.projectId}"` : "not changed"}`);
  console.log(`  Unsplash: ${unsplash ? "yes" : "not changed"}`);
  console.log("\nRestart the site to use them.");
}
