import * as ort from "onnxruntime-web/wasm";
import { dropCrumbs } from "./cutout.ts";
import { cutOut, decide, hasSubject, MASK_SIDE, modelInput, snapToEdges, stretch } from "./subject.ts";

/** Finds what a photo is of, away from the page so it stays smooth. The photo never leaves this browser. */

const MODEL = "/models/cutout.onnx", MODEL_BYTES = 45_643_925, SHELF = "vow-cutout-1";

export type CutOutRequest = { small: ArrayBuffer; full: ArrayBuffer; width: number; height: number };
export type CutOutReply =
  | { type: "loading"; share: number }
  | { type: "looking" }
  | { type: "done"; pixels: ArrayBuffer }
  | { type: "problem"; problem: "subject" | "network" | "unknown" };

const reply = (message: CutOutReply, transfer: Transferable[] = []) => postMessage(message, { transfer });

/** Downloaded once, then kept in the browser. */
async function model(): Promise<Uint8Array> {
  const shelf = await caches.open(SHELF).catch(() => null);
  const kept = await shelf?.match(MODEL).catch(() => undefined);
  if (kept) return new Uint8Array(await kept.arrayBuffer());
  const response = await fetch(MODEL);
  if (!response.ok || !response.body) throw new Error("download");
  const bytes = new Uint8Array(MODEL_BYTES), reader = response.body.getReader();
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (got + value.length > MODEL_BYTES) throw new Error("download");
    bytes.set(value, got);
    got += value.length;
    reply({ type: "loading", share: got / MODEL_BYTES });
  }
  if (got !== MODEL_BYTES) throw new Error("download");
  await shelf?.put(MODEL, new Response(bytes)).catch(() => {});
  return bytes;
}

let session: Promise<ort.InferenceSession> | null = null;
function open() {
  if (!session) {
    // More threads need special headers that would break photos from other sites.
    ort.env.wasm.numThreads = 1;
    ort.env.logLevel = "error";
    session = model().then((bytes) => ort.InferenceSession.create(bytes, { executionProviders: ["wasm"] }));
    session.catch(() => { session = null; });
  }
  return session;
}

async function work({ small, full, width, height }: CutOutRequest) {
  let loaded: ort.InferenceSession;
  try {
    loaded = await open();
  } catch (error) {
    console.error(error);
    return reply({ type: "problem", problem: "network" });
  }
  reply({ type: "looking" });
  const input = new ort.Tensor("float32", modelInput(new Uint8ClampedArray(small)), [1, 3, MASK_SIDE, MASK_SIDE]);
  const answer = (await loaded.run({ [loaded.inputNames[0]]: input }))[loaded.outputNames[0]];
  const mask = decide(answer.data as Float32Array);
  if (!hasSubject(mask)) return reply({ type: "problem", problem: "subject" });
  const gone = dropCrumbs(Uint8Array.from(mask, (v) => (v < 0.05 ? 1 : 0)), MASK_SIDE, MASK_SIDE, 0.004);
  for (let i = 0; i < mask.length; i++) if (gone[i]) mask[i] = 0;
  const rgba = new Uint8ClampedArray(full), reach = Math.max(2, Math.round(Math.max(width, height) / MASK_SIDE) * 2);
  const pixels = cutOut(rgba, snapToEdges(stretch(mask, MASK_SIDE, width, height), rgba, width, height, reach), width, height, reach * 2);
  reply({ type: "done", pixels: pixels.buffer as ArrayBuffer }, [pixels.buffer as ArrayBuffer]);
}

onmessage = (event: MessageEvent<CutOutRequest>) => {
  work(event.data).catch((error) => {
    console.error(error);
    reply({ type: "problem", problem: "unknown" });
  });
};
