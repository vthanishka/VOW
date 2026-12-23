import type { ImageAsset } from "../types.ts";
import { CATEGORIES, COLORS, type ImageProvider } from "./search.ts";

/**
 * Drawn placeholders used until a Pexels key is added. They let every feature
 * be tried without pretending to be real search results.
 */

const PAGE_SIZE = 24;

const TOPICS: Record<string, string[]> = {
  fashion: ["Linen outfit", "Vintage coat", "Silk scarf", "Leather boots", "Street style", "Knitwear", "Denim layers", "Evening dress"],
  beauty: ["Soft makeup", "Braided hair", "Perfume bottle", "Red lipstick", "Skincare shelf", "Painted nails", "Fresh face", "Hair ribbon"],
  lifestyle: ["Slow morning", "Reading corner", "Journal page", "Picnic blanket", "Sunday market", "Candlelight", "Bike ride", "Coffee table"],
  travel: ["Paris street", "Tokyo at night", "Seoul alley", "Train window", "Island beach", "Desert road", "Mountain cabin", "Old harbour"],
  interiors: ["Minimal bedroom", "Sunny kitchen", "Wooden desk", "Arched doorway", "Linen curtains", "Gallery wall", "Reading chair", "Tiled bathroom"],
  art: ["Clay vase", "Paper collage", "Oil painting", "Glass bowl", "Ink sketch", "Marble bust", "Woven basket", "Printed poster"],
  photography: ["Film portrait", "Double exposure", "Window light", "Contact sheet", "Long shadow", "Instant photo", "Street scene", "Still life"],
  movies: ["Empty cinema", "Film reel", "Neon marquee", "Director's chair", "Ticket stub", "Movie night", "Projector beam", "Clapperboard"],
  music: ["Record player", "Grand piano", "Concert lights", "Headphones", "Guitar strings", "Mixtape", "Violin case", "Studio desk"],
  technology: ["Tidy desk setup", "Old computer", "Pocket camera", "Keyboard", "Circuit board", "Smart lamp", "Robot arm", "Game console"],
  food: ["Berry cake", "Fresh bread", "Matcha cup", "Pasta plate", "Fruit bowl", "Ramen", "Iced coffee", "Garden salad"],
  nature: ["Wild flowers", "Forest path", "Ocean wave", "Snowy peak", "Autumn leaves", "Tulip field", "Quiet lake", "Night sky"],
  architecture: ["Spiral stairs", "Glass tower", "Stone arch", "White facade", "Brick house", "Concrete curve", "Old library", "Garden bridge"],
};

const SHAPES = [[600, 800], [800, 600], [600, 600], [600, 1000], [900, 600]];
const HEX: Record<string, string> = {
  red: "#c9665f", orange: "#d9905a", yellow: "#d9bd5f", green: "#84a07c", turquoise: "#6faaa5", blue: "#7596bd",
  violet: "#9484b8", pink: "#d59aa8", brown: "#9b7a61", black: "#3d3b3a", gray: "#929292", white: "#e9e6e0",
};

const SAMPLES = Object.entries(TOPICS).flatMap(([category, topics], c) =>
  topics.map((topic, t) => {
    const [width, height] = SHAPES[(c + t) % SHAPES.length];
    const color = COLORS[(c * 5 + t) % COLORS.length];
    const url = `/api/sample-image/${category}-${t}`;
    const image: ImageAsset = {
      id: `sample:${category}-${t}`,
      provider: "sample",
      title: topic,
      thumbUrl: url,
      fullUrl: url,
      sourceUrl: null,
      creator: null,
      creatorUrl: null,
      width,
      height,
      color: HEX[color],
    };
    return { category, color, image, order: t };
  }),
).sort((a, b) => a.order - b.order);

function orientationOf({ width, height }: ImageAsset) {
  return width === height ? "square" : width > height ? "landscape" : "portrait";
}

export const sampleProvider: ImageProvider = {
  id: "sample",
  async search({ query, category, orientation, color, page }) {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = SAMPLES.filter((s) => {
      const label = CATEGORIES.find((c) => c.id === s.category)?.label ?? "";
      const text = `${s.image.title} ${label}`.toLowerCase();
      return (
        words.every((word) => text.includes(word)) &&
        (!category || s.category === category) &&
        (!orientation || orientationOf(s.image) === orientation) &&
        (!color || s.color === color)
      );
    });
    const end = page * PAGE_SIZE;
    return {
      images: matches.slice(end - PAGE_SIZE, end).map((s) => s.image),
      total: matches.length,
      nextPage: end < matches.length ? page + 1 : null,
    };
  },
};

export function drawSample(id: string): string | null {
  const image = SAMPLES.find((s) => s.image.id === `sample:${id}`)?.image;
  if (!image) return null;
  const { width: w, height: h, color, title } = image;
  const safeTitle = title.replace(/'/g, "&#39;");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<rect width="${w}" height="${h}" fill="${color}"/>
<circle cx="${w * 0.72}" cy="${h * 0.3}" r="${w * 0.2}" fill="#fff" opacity=".35"/>
<path d="M0 ${h * 0.75}L${w * 0.35} ${h * 0.45}L${w * 0.6} ${h * 0.68}L${w * 0.8} ${h * 0.55}L${w} ${h * 0.72}V${h}H0Z" fill="#000" opacity=".25"/>
<text x="${w / 2}" y="${h - 60}" text-anchor="middle" font-family="sans-serif" font-size="42" fill="#fff" stroke="#000" stroke-opacity=".45" stroke-width="5" paint-order="stroke">${safeTitle}</text>
<text x="24" y="48" font-family="sans-serif" font-size="28" fill="#fff" stroke="#000" stroke-opacity=".45" stroke-width="4" paint-order="stroke">SAMPLE</text>
</svg>`;
}
