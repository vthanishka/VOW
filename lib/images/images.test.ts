import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { ALL_IDEAS, FIRST_IDEAS, pictureWords, relatedTo } from "./ideas.ts";
import { makeLimit } from "./limit.ts";
import { pexelsProvider } from "./pexels.ts";
import { drawSample } from "./sample.ts";
import { CATEGORIES, newSearch, parseSearch, ProviderError, searchToQuery } from "./search.ts";
import { STARTER_PHOTOS } from "./starter-photos.ts";
import { starterProvider } from "./starter.ts";
import { countUse, unsplashProvider } from "./unsplash.ts";
import { mainWords } from "./used.ts";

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

test("typing a new search leaves the old category behind", () => {
  const inFood = search("category=food");
  assert.equal(searchToQuery(newSearch(inFood, "India")), "q=India");
  assert.equal(searchToQuery(newSearch(inFood, "")), "category=food");
  assert.equal(searchToQuery(newSearch(search("q=India&category=travel"), "India")), "q=India&category=travel");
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

/** Stands in for Unsplash. `total` decides how many photos each search finds. */
function fakeUnsplash(total: (query: string) => number, status = 200) {
  const asked: { url: URL; init: RequestInit }[] = [];
  const fetcher = (async (address: string, init: RequestInit) => {
    const url = new URL(address), query = url.searchParams.get("query") ?? "", n = total(query);
    asked.push({ url, init });
    const results = Array.from({ length: Math.min(n, 30) }, (_, i) => ({
      id: `${query}-${url.searchParams.get("page")}-${i}`, width: 3000, height: 4000, color: null, description: null, alt_description: "a phone on a desk",
      urls: { raw: "https://images.unsplash.com/photo-1?ixid=abc" }, user: { name: "Ana", links: { html: "https://unsplash.com/@ana" } },
      links: { html: "https://unsplash.com/photos/1", download_location: "https://api.unsplash.com/photos/1/download?ixid=abc" },
    }));
    return new Response(JSON.stringify({ total: n, total_pages: Math.ceil(n / 30), results }), { status });
  }) as unknown as typeof fetch;
  return { asked, fetcher, provider: unsplashProvider("secret", fetcher) };
}

test("Unsplash finds what was typed, credits it, and keeps its tracking code", async () => {
  const { asked, provider } = fakeUnsplash(() => 90);
  const result = await provider.search(search("q=iphone&page=2"));
  assert.equal(asked.length, 1);
  assert.equal(asked[0].url.searchParams.get("query"), "iphone");
  assert.equal(new Headers(asked[0].init.headers).get("Authorization"), "Client-ID secret");
  const [image] = result.images;
  assert.deepEqual([result.images.length, result.nextPage, image.title], [30, 3, "A phone on a desk"]);
  assert.match(image.thumbUrl, /\?ixid=abc&w=640/);
  assert.match(image.sourceUrl!, /utm_source=vow&utm_medium=referral$/);
  assert.match(image.creatorUrl!, /utm_source=vow/);
  assert.equal(JSON.stringify(result).includes("secret"), false);
});

test("a search that finds little is tried again with fewer words", async () => {
  const { asked, provider } = fakeUnsplash((query) => (query === "internship" ? 40 : 2));
  assert.equal((await provider.search(search("q=my+first+internship&category=food"))).images.length, 30);
  assert.deepEqual(asked.map((a) => a.url.searchParams.get("query")), ["my first internship food", "my first internship", "first internship", "internship"]);
});

test("the front page mixes three searches, and the next page brings three others", async () => {
  const { asked, provider } = fakeUnsplash(() => 60);
  const first = await provider.search(search()), second = await provider.search(search("page=2"));
  assert.equal(first.images.length, 90);
  assert.equal(new Set(first.images.slice(0, 3).map((i) => i.id.split("-")[0])).size, 3);
  assert.equal(new Set(asked.map((a) => a.url.searchParams.get("query"))).size, 6);
  assert.equal(new Set([...first.images, ...second.images].map((i) => i.id)).size, 180);
});

test("Unsplash problems are recognised, and only Unsplash is ever sent the key", async () => {
  for (const [status, message] of [[401, /key/], [403, /limit/], [500, /problem/]] as const) {
    await assert.rejects(fakeUnsplash(() => 1, status).provider.search(search("q=a")), (e) => e instanceof ProviderError && message.test(e.message));
  }
  const { asked, fetcher } = fakeUnsplash(() => 1);
  assert.equal(await countUse("https://api.unsplash.com/photos/a_b-1/download?ixid=M3w%3D&x=1", "secret", fetcher), true);
  for (const bad of ["https://evil.example/photos/1/download", "https://api.unsplash.com.evil.example/photos/1/download", "https://api.unsplash.com/me", "http://api.unsplash.com/photos/1/download", "undefined"]) {
    assert.equal(await countUse(bad, "secret", fetcher), false);
  }
  assert.equal(asked.length, 1);
});

test("our own photos always answer with at least ten that suit the search", async () => {
  for (const query of ["iphone", "internship", "gym", "kitchen", "saree", "car", "dog", "college", "matcha", "ceo"]) {
    const { matches = 0, close = 0, images } = await starterProvider.search(search(`q=${query}`));
    assert.ok(matches + close >= 10 && images.length >= 25, query);
  }
  assert.equal((await starterProvider.search(search("q=zzzz"))).close, 0);
});

test("a photo's title is cut down to the words that say what it shows", () => {
  assert.equal(mainWords("A woman standing in front of the Eiffel Tower in Paris"), "front eiffel tower");
  assert.equal(mainWords(""), "");
});

test("one visitor can't use up everyone's searches", () => {
  const may = makeLimit(2, 1000);
  assert.deepEqual([may("a", 0), may("a", 1), may("a", 2), may("b", 3), may("a", 1001)], [true, true, false, true, true]);
});
