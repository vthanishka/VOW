/** Real things, cut out like stickers. Each picture is /stickers/<id>.webp, with its white edge already on it. */
export type PhotoSticker = { id: string; label: string; width: number; height: number };
export const PHOTO_STICKERS: PhotoSticker[] = [
  { id: "disco", label: "Disco ball", width: 424, height: 444 },
  { id: "cherries", label: "Cherries", width: 298, height: 444 },
  { id: "heart-balloon", label: "Heart balloon", width: 444, height: 439 },
  { id: "jhumka", label: "Jhumkas", width: 366, height: 444 },
  { id: "matcha", label: "Iced matcha", width: 239, height: 444 },
  { id: "gift", label: "Gift with a bow", width: 444, height: 390 },
  { id: "headphones", label: "Pink headphones", width: 352, height: 444 },
  { id: "rose", label: "Red rose", width: 444, height: 313 },
  { id: "teddy", label: "Teddy bear", width: 444, height: 429 },
  { id: "lipstick", label: "Lipstick", width: 185, height: 444 },
  { id: "butterfly", label: "Butterfly", width: 444, height: 325 },
  { id: "marigold", label: "Yellow flower", width: 444, height: 438 },
  { id: "camera", label: "Film camera", width: 444, height: 407 },
  { id: "pink-heel", label: "Pink heel", width: 444, height: 327 },
  { id: "tulip", label: "Tulip", width: 444, height: 351 },
  { id: "strawberry", label: "Strawberry", width: 382, height: 444 },
  { id: "perfume", label: "Perfume", width: 205, height: 444 },
  { id: "vinyl", label: "Vinyl record", width: 444, height: 444 },
  { id: "latte", label: "Latte", width: 444, height: 403 },
  { id: "gold-star", label: "Gold star", width: 444, height: 364 },
  { id: "daisy", label: "Daisy", width: 444, height: 254 },
  { id: "heels", label: "Heels", width: 444, height: 395 },
  { id: "pancakes", label: "Pancakes", width: 444, height: 419 },
  { id: "marigold-red", label: "Marigold", width: 433, height: 444 },
  { id: "turtle", label: "Sea turtle", width: 444, height: 443 },
  { id: "donut", label: "Bitten donut", width: 444, height: 398 },
];
export const photoSticker = (id: string) => PHOTO_STICKERS.find((s) => s.id === id);
export const stickerUrl = (id: string) => `/stickers/${id}.webp`;

/**
 * The flat stickers VOW started with. They aren't offered any more, but boards and
 * Yearbooks that already have them still draw them. A 100 by 100 box, in any colour.
 */
const FLAT_STICKERS: { id: string; label: string; path: string }[] = [
  { id: "heart", label: "Heart", path: "M50 90C20 66 6 50 6 31 6 17 17 8 29 8c9 0 17 5 21 13C54 13 62 8 71 8c12 0 23 9 23 23 0 19-14 35-44 59Z" },
  { id: "star", label: "Star", path: "M50 4c4 28 18 42 46 46-28 4-42 18-46 46-4-28-18-42-46-46 28-4 42-18 46-46Z" },
  { id: "bow", label: "Bow", path: "M50 40C40 20 18 12 6 20c-6 10-4 34 4 42 12 2 28-4 36-12L30 92l12-6 8-26 8 26 12 6-16-42c8 8 24 14 36 12 8-8 10-32 4-42-12-8-34 0-44 20Z" },
  { id: "flower", label: "Flower", path: "M50 36C40 6 74 2 66 32 92 14 104 46 70 48c30 14 8 42-14 20 4 32-30 32-26 0C8 90-10 60 24 48-8 40 10 10 36 34 30 4 62 8 50 36Zm-1 6a9 9 0 1 0 .1 0Z" },
  { id: "moon", label: "Moon", path: "M66 6A46 46 0 1 0 94 68 38 38 0 0 1 66 6Z" },
  { id: "tape", label: "Tape", path: "M2 36l4 4-4 4 4 4-4 4 4 4-4 4 4 4H94l4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4H6Z" },
  { id: "arrow", label: "Arrow", path: "M6 72C22 34 50 24 76 32L70 16l26 22-30 18 6-15C50 34 28 44 14 76Z" },
  { id: "cloud", label: "Cloud", path: "M26 78C2 78 0 48 22 46 22 20 58 14 66 38 90 32 100 50 92 64 88 74 80 78 72 78Z" },
];

export const stickerPath = (id: string) => (FLAT_STICKERS.find((s) => s.id === id) ?? FLAT_STICKERS[0]).path;
export const stickerLabel = (id: string) => (photoSticker(id) ?? FLAT_STICKERS.find((s) => s.id === id))?.label ?? "Sticker";
