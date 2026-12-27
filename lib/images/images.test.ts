import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { ALL_IDEAS, FIRST_IDEAS, pictureWords, relatedTo } from "./ideas.ts";
import { pexelsProvider } from "./pexels.ts";
import { drawSample } from "./sample.ts";
import { CATEGORIES, parseSearch, ProviderError, searchToQuery } from "./search.ts";
import { STARTER_PHOTOS } from "./starter-photos.ts";
import { starterProvider } from "./starter.ts";

const search = (query = "") => parseSearch(new URLSearchParams(query));

const photo = {
  id: 7, width: 3000, height: 4000, url: "https://www.pexels.com/photo/7/", photographer: "Ana",
  photographer_url: "https://www.pexels.com/@ana", avg_color: null, alt: " A street ",
  src: { original: "https://images.pexels.com/photos/7/7.jpeg" },
};

/** Stands in for Pexels and records what it was asked. */
function fakePexels(status: number, body: unknown) {
  const calls: { url: URL; init: RequestInit }[] = [];
  const fetcher = (async (url: string, init: RequestInit) => {
    calls.push({ url: new URL(url), init });
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return { calls, provider: pexelsProvider("secret", fetcher) };
}

test("a search survives a trip through the web address", () => {
  const query = "q=paris+caf%C3%A9&category=travel&orientation=portrait&color=blue";
  assert.equal(searchToQuery(search(query)), query);
});

test("unknown filters and pages are ignored", () => {
  assert.deepEqual(search("category=nope&orientation=wide&color=mud&page=-2"), search());
  assert.equal(search("page=1.5").page, 1);
  assert.equal(search(`q=${"x".repeat(300)}`).query.length, 100);
});

test("Pexels searches combine words, category and filters", async () => {
  const { calls, provider } = fakePexels(200, { photos: [photo], total_results: 50, next_page: "yes" });
  const result = await provider.search(search("q=paris&category=travel&orientation=portrait&color=blue&page=2"));
  assert.equal(calls[0].url.pathname, "/v1/search");
  assert.deepEqual(Object.fromEntries(calls[0].url.searchParams), {
    page: "2", per_page: "40", query: "paris travel", orientation: "portrait", color: "blue",
  });
  assert.equal(new Headers(calls[0].init.headers).get("Authorization"), "secret");
  assert.equal(result.nextPage, 3);
  assert.equal(result.total, 50);
  assert.equal(result.images[0].id, "pexels:7");
  assert.equal(result.images[0].title, "A street");
  assert.equal(result.images[0].creator, "Ana");
});

test("an empty search uses the curated feed, and the last page has no next", async () => {
  const { calls, provider } = fakePexels(200, { photos: [] });
  assert.equal((await provider.search(search())).nextPage, null);
  assert.equal(calls[0].url.pathname, "/v1/curated");
});

test("Pexels problems become clear messages", async () => {
  for (const [status, message] of [[401, /API key/], [429, /limit/], [500, /problem/]] as const) {
    await assert.rejects(fakePexels(status, {}).provider.search(search()), (e) => e instanceof ProviderError && message.test(e.message));
  }
  await assert.rejects(fakePexels(200, { odd: true }).provider.search(search()), /unexpected/);
  const offline = pexelsProvider("k", (async () => { throw new TypeError("offline"); }) as unknown as typeof fetch);
  await assert.rejects(offline.search(search()), /didn't respond/);
});

test("sample pictures saved earlier can still be drawn", () => {
  assert.match(drawSample("travel-0") ?? "", /Paris street/);
  assert.equal(drawSample("nope"), null);
});

const starter = async (q: string) => {
  const { images, matches = 0 } = await starterProvider.search(search(q));
  return images.slice(0, matches).map((i) => i.title);
};

test("starter photos: every page is distinct and every file exists", async () => {
  const ids: string[] = [];
  for (let page: number | null = 1; page; ) {
    const result = await starterProvider.search({ ...search(), page });
    for (const image of result.images) {
      ids.push(image.id);
      assert.ok(existsSync(new URL(`../../public${image.fullUrl}`, import.meta.url)), image.id);
    }
    page = result.nextPage;
  }
  assert.equal(ids.length, STARTER_PHOTOS.length);
  assert.equal(new Set(ids).size, ids.length);
  for (const { id } of CATEGORIES.filter((c) => c.id)) {
    const first = await starterProvider.search(search(`category=${id}`)), inside = STARTER_PHOTOS.filter((p) => p.category === id).map((p) => `starter:${p.id}`);
    assert.ok(inside.length >= 8, id);
    assert.equal(first.matches, inside.length, id);
    assert.ok(first.images.slice(0, inside.length).every((i) => inside.includes(i.id)), id);
    assert.equal(first.total, STARTER_PHOTOS.length, id);
  }
});

test("starter photos: matches come first, best match on top", async () => {
  assert.equal((await starter("q=paris rooftops"))[0], "Paris rooftops");
  assert.deepEqual(await starter("q=paris rooftops"), await starter("q=Paris Rooftop aesthetic"));
  assert.ok((await starter("q=flowers")).includes("Roses and wildflowers"));
  assert.ok((await starter("q=dresses")).includes("Plum floral dress"));
  assert.ok((await starter("q=crepe")).includes("Crêpe stall in Paris"));
  assert.ok(!(await starter("q=art")).includes("Autumn lake"));
});

test("starter photos: a search with no match says so and still shows photos", async () => {
  const result = await starterProvider.search(search("q=zebra"));
  assert.equal(result.matches, 0);
  assert.equal(result.images.length, 40);
  assert.equal((await starterProvider.search(search())).matches, undefined);
});

test("vision-board ideas: all 50 are there, and each finds starter photos", async () => {
  assert.equal(new Set(ALL_IDEAS).size, 50);
  const few: string[] = [];
  for (const idea of [...ALL_IDEAS, ...FIRST_IDEAS]) {
    const { matches = 0 } = await starterProvider.search({ ...search(), query: pictureWords(idea) });
    if (matches < 3) few.push(`${idea}: ${matches}`);
  }
  // The starter set has no kitchens.
  assert.deepEqual(few, ["Dream kitchen interiors: 0"]);
});

test("vision-board ideas: short versions work, and other searches are left alone", () => {
  assert.equal(pictureWords("soft life"), pictureWords("Soft life inspiration"));
  assert.equal(pictureWords("Academic Comeback aesthetic"), "study library notes");
  assert.equal(pictureWords("red bicycle"), "red bicycle");
  assert.equal(relatedTo("Paris aesthetic")[0], "Paris cafés");
  assert.ok(!relatedTo("paris cafés").includes("Paris cafés"));
  assert.deepEqual(relatedTo("zebra"), []);
});
