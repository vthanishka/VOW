/**
 * The owner's 50 starting ideas for a vision board. `label` is what people see.
 * `pictures` says what would be in the photo, because sources search for things,
 * not feelings: nothing is tagged "academic comeback", but plenty is tagged "study".
 */
type Idea = { label: string; pictures: string };

export const THEMES: { name: string; ideas: Idea[] }[] = [
  { name: "Dream life", ideas: [
    { label: "Dream life vision board", pictures: "luxury travel sunset" },
    { label: "2027 vision board ideas", pictures: "goals journal planning" },
    { label: "That girl lifestyle aesthetic", pictures: "healthy breakfast journal yoga" },
    { label: "Soft life inspiration", pictures: "relax slow breakfast" },
    { label: "Becoming my best self", pictures: "yoga running journal" },
  ] },
  { name: "Travel", ideas: [
    { label: "Paris aesthetic", pictures: "paris" },
    { label: "Japan travel bucket list", pictures: "japan" },
    { label: "Korea Seoul aesthetic", pictures: "seoul korea" },
    { label: "European summer aesthetic", pictures: "europe summer italy" },
    { label: "Dream vacation destinations", pictures: "vacation beach island" },
  ] },
  { name: "Style", ideas: [
    { label: "Personal style vision board", pictures: "fashion outfit" },
    { label: "Old money aesthetic outfits", pictures: "elegant outfit" },
    { label: "Pinterest outfit inspiration", pictures: "street style outfit" },
    { label: "Capsule wardrobe ideas", pictures: "minimal outfit wardrobe" },
    { label: "Dream wardrobe aesthetic", pictures: "dress outfit wardrobe" },
  ] },
  { name: "Beauty & self-care", ideas: [
    { label: "Glow up vision board", pictures: "glow makeup hair" },
    { label: "Natural makeup aesthetic", pictures: "natural makeup face" },
    { label: "Dream beauty routine", pictures: "makeup cosmetics vanity" },
    { label: "Hair transformation inspiration", pictures: "hair hairstyle" },
    { label: "Self-care Sunday aesthetic", pictures: "selfcare bath relax" },
  ] },
  { name: "Career & money", ideas: [
    { label: "Dream career vision board", pictures: "career office" },
    { label: "Financial freedom aesthetic", pictures: "luxury business success" },
    { label: "Successful woman lifestyle", pictures: "business success work" },
    { label: "Dream office workspace", pictures: "office workspace desk" },
    { label: "Entrepreneur lifestyle inspiration", pictures: "business laptop work" },
  ] },
  { name: "Study", ideas: [
    { label: "Academic comeback", pictures: "study library notes" },
    { label: "Study motivation aesthetic", pictures: "study desk books" },
    { label: "Dream university life", pictures: "university student library" },
    { label: "Graduation vision board", pictures: "graduation university" },
    { label: "Productive study desk", pictures: "study desk" },
  ] },
  { name: "Home", ideas: [
    { label: "Dream apartment aesthetic", pictures: "apartment living room" },
    { label: "Minimalist dream home", pictures: "minimal home" },
    { label: "Cozy bedroom inspiration", pictures: "bedroom cosy bed" },
    { label: "Luxury home aesthetic", pictures: "living room sofa" },
    { label: "Dream kitchen interiors", pictures: "kitchen" },
  ] },
  { name: "Wellness", ideas: [
    { label: "Pilates lifestyle aesthetic", pictures: "pilates yoga" },
    { label: "Healthy lifestyle inspiration", pictures: "healthy fitness" },
    { label: "Morning routine aesthetic", pictures: "morning breakfast coffee" },
    { label: "Mental wellness vision board", pictures: "calm mental peace" },
    { label: "Slow living aesthetic", pictures: "slow cosy tea" },
  ] },
  { name: "Love & friends", ideas: [
    { label: "Healthy relationship goals", pictures: "couple relationship" },
    { label: "Friendship memories aesthetic", pictures: "friends friendship together" },
    { label: "Romantic date night ideas", pictures: "romance couple date" },
    { label: "Dream wedding inspiration", pictures: "wedding" },
    { label: "Meaningful life experiences", pictures: "adventure together travel" },
  ] },
  { name: "Creativity", ideas: [
    { label: "Film photography inspiration", pictures: "film camera" },
    { label: "Creative studio aesthetic", pictures: "workspace art flatlay" },
    { label: "Concert and music memories", pictures: "concert" },
    { label: "Reading and bookish lifestyle", pictures: "book reading library" },
    { label: "Analog hobbies and journaling", pictures: "journal film writing" },
  ] },
];

/** Shorter versions of six of them, for the top of Discover. Chosen by hand, not counted. */
export const FIRST_IDEAS = ["Dream life", "Paris aesthetic", "Academic comeback", "Glow up", "Soft life", "Dream apartment"];

export const ALL_IDEAS = THEMES.flatMap((theme) => theme.ideas.map((idea) => idea.label));

/** "Soft life inspiration" and "soft life" are the same wish. */
const core = (text: string) =>
  text.toLowerCase().replace(/\b(aesthetic|vision board|inspiration|inspo|ideas?|lifestyle)\b/g, " ").replace(/\s+/g, " ").trim();

const PICTURES = new Map(THEMES.flatMap((theme) => theme.ideas.map((idea) => [core(idea.label), idea.pictures] as const)));

/** What to ask the photo source for. Anything that isn't one of the ideas is searched as typed. */
export function pictureWords(query: string): string {
  return PICTURES.get(core(query)) ?? query;
}

/** The first group whose words appear in the search is used, so places come first. */
const RELATED: [RegExp, string[]][] = [
  [/\bparis/, ["Paris cafés", "Paris street style", "Paris architecture", "Paris outfits", "Paris hotels", "Paris photography"]],
  [/\b(japan|tokyo|kyoto)/, ["Tokyo at night", "Japanese food", "Kyoto temples", "Japan train", "Tokyo street style", "Japan in spring"]],
  [/\b(korea|seoul|hanok)/, ["Seoul at night", "Korean street food", "Seoul cafés", "Hanok houses", "Korean outfits", "Seoul in spring"]],
  [/\b(europe|ital|amalfi|rome|greece)/, ["Italian coast", "European architecture", "Italian food", "Greek islands", "Paris aesthetic", "Summer outfits"]],
  [/\b(travel|vacation|holiday|beach|island|destination|trip)/, ["Beach sunset", "Island water", "Mountain lake", "Hotel pool", "Window seat flight", "Travel journal"]],
  [/\b(wedding|bride|married)/, ["Wedding flowers", "Wedding rings", "Wedding dress", "Wedding venue", "Wedding cake", "Couple photos"]],
  [/\b(relationship|romantic|date|couple|love|friend)/, ["Couple at sunset", "Holding hands", "Friends having coffee", "Brunch with friends", "Picnic date", "Wedding flowers"]],
  [/\b(academic|study|university|graduat|student|exam)/, ["Library books", "Study desk", "Handwritten notes", "Graduation day", "Study with friends", "Coffee and books"]],
  [/\b(outfit|wardrobe|fashion|style|old money|dress|clothes)/, ["Street style", "Elegant dress", "Denim outfit", "Summer dress", "Autumn outfit", "Minimal outfit"]],
  [/\b(hair|makeup|beauty|glow|skincare|nails)/, ["Red lipstick", "Makeup brushes", "Long hair", "Braids", "Vanity mirror", "Flowers in hair"]],
  [/\b(career|office|entrepreneur|financial|business|successful|workspace)/, ["Minimal office", "Desk setup", "Laptop and coffee", "Glass towers", "Meeting room", "Planning journal"]],
  [/\b(apartment|home|bedroom|kitchen|interior|living room|sofa)/, ["Cosy bedroom", "Living room sofa", "Reading chair", "Bookshelves", "Indoor plants", "Minimal home"]],
  [/\b(pilates|yoga|wellness|healthy|self-care|morning|fitness|slow living)/, ["Yoga by the sea", "Morning run", "Healthy breakfast", "Coffee and a book", "Spa day", "Sunset stretch"]],
  [/\b(music|concert|guitar|piano)/, ["Concert lights", "Guitar", "Piano", "Festival crowd", "Singer on stage", "Sheet music"]],
  [/\b(film|camera|photography|studio|creative)/, ["Vintage camera", "Instant camera", "Film portrait", "Camera and flowers", "Travel photography", "Desk flatlay"]],
  [/\b(read|book|journal|analog|writing)/, ["Coffee and a book", "Old library", "Fountain pen", "Travel journal", "Bookshelves", "Cosy evening"]],
  [/\b(dream life|soft life|best self|that girl|vision board)/, ["Morning routine aesthetic", "Dream apartment", "Dream vacation destinations", "Healthy breakfast", "Luxury hotel", "Journaling"]],
];

/** Narrower searches to try next. Empty when we have nothing useful to suggest. */
export function relatedTo(query: string): string[] {
  const text = query.toLowerCase();
  const terms = RELATED.find(([words]) => words.test(text))?.[1] ?? [];
  return terms.filter((term) => term.toLowerCase() !== text);
}
