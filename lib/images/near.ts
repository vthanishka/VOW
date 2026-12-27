/**
 * Our own set of photos is small, so a search such as "internship" may have no
 * exact match. Each line says what else would suit those words, best first.
 */
const NEAR: [asked: RegExp, pictures: string][] = [
  [/\b(i?phones?|mobile|ipad|tablet|mac(book)?|laptop|computer|tech|gadgets?|airpods|apple|coding|software|developer|engineer(ing)?)\b/, "phone laptop computer technology desk headphones"],
  [/\b(intern(ship)?|jobs?|career|ceo|boss|business|office|work|corporate|startup|entrepreneur|meeting|linkedin|promotion|salary|money|rich|success|finance|millionaire|billionaire|wealth)\b/, "office business laptop desk work workspace skyscraper planning"],
  [/\b(exams?|study|studying|college|university|school|graduat\w*|scholarship|degree|student|topper|marks|library|books?|academic|classroom|notes|doctor|medical|law)\b/, "study library book student notes desk graduation reading writing"],
  [/\b(gym|workout|fitness|fit|exercise|pilates|yoga|running|run|sports?|strong|abs|body|weight|marathon|cricket|swimming)\b/, "yoga running fitness run stretch healthy exercise swimming hike"],
  [/\b(salad|healthy|diet|smoothie|protein|vegan|fruits?|eat)\b/, "healthy breakfast fruit salad smoothie berry vegetable brunch"],
  [/\b(skin ?care|skin|facial|spa|serum|glow|self ?care)\b/, "glow face spa bath cosmetics makeup beauty portrait"],
  [/\b(make ?up|lipstick|nails?|manicure|perfume|cosmetics|beauty|lashes)\b/, "makeup lipstick cosmetics vanity beauty glow perfume hair"],
  [/\b(hair|haircut|hairstyle|curls?|braids?)\b/, "hair hairstyle braid portrait beauty"],
  [/\b(jewell?ery|gold|rings?|necklace|earrings?|jhumkas?|bangles?|diamonds?|watch|accessor(y|ies)|luxury)\b/, "ring jewellery gold watch luxury elegant dress vanity"],
  [/\b(sarees?|sari|lehengas?|kurtis?|indian|desi|bride|bridal|wedding|shaadi|marriage|engagement|mehndi)\b/, "wedding bride dress ring bouquet india elegant flowers"],
  [/\b(famil(y|ies)|mum|mom|mother|dad|parents?|sisters?|brothers?|siblings?|baby|kids?|home ?coming)\b/, "family together friends picnic love home hands"],
  [/\b(friends?|friendship|bestie|besties|squad|girls|sleepover|party|birthday)\b/, "friends together party picnic brunch laughing celebration"],
  [/\b(couple|love|boyfriend|girlfriend|relationship|date|romance|romantic|husband)\b/, "couple love romance hands together sunset"],
  [/\b(dogs?|pupp(y|ies)|cats?|kittens?|pets?|animals?|horse|bird|butterfly)\b/, "dog cat animal bird horse butterfly garden nature meadow"],
  [/\b(cars?|bikes?|motorbike|scooter|vespa|bmw|mercedes|audi|porsche|ferrari|drive|road ?trip|thar)\b/, "car road scooter bicycle drive van street travel"],
  [/\b(house|home|apartment|bedroom|room|kitchen|living ?room|interiors?|decor|balcony|bathroom|villa|mansion)\b/, "interior bedroom sofa home kitchen living room chair plants cosy"],
  [/\b(gardens?|plants?|flowers?|roses?|tulips?|lil(y|ies)|sunflowers?|bouquet|spring)\b/, "flowers garden roses tulips bouquet plants bloom"],
  [/\b(london|new ?york|nyc|city|dubai|singapore|skyline|mumbai|delhi|bangalore|bengaluru|america|usa|canada|abroad|australia)\b/, "city skyline skyscraper street towers night bridge urban"],
  [/\b(japan|tokyo|kyoto|korea|seoul|china|bali|thailand|vietnam|asia|temples?)\b/, "japan tokyo kyoto korea seoul temple bali asia"],
  [/\b(paris|france|europe|italy|rome|spain|greece|switzerland|swiss|london)\b/, "paris europe italy france greece alps coast"],
  [/\b(beach|sea|ocean|island|maldives|goa|hawaii|summer|pool)\b/, "beach sea island ocean pool summer coast"],
  [/\b(mountains?|himalayas?|manali|ladakh|kashmir|trek(king)?|hik(e|ing)|camping|snow|winter|forest|lake)\b/, "mountain lake snow forest hike camping alps"],
  [/\b(airport|flights?|plane|passport|visa|suitcase|luggage|travel|trip|vacation|holiday|solo)\b/, "plane flight window seat suitcase map travel road holiday"],
  [/\b(shopping|bags?|handbag|purse|heels?|shoes?|sneakers?|nike|jordans?|dress(es)?|outfits?|clothes|fashion|jeans|style|zara|gucci|prada|chanel|dior)\b/, "outfit fashion dress shoes style street bag heels denim"],
  [/\b(matcha|coffee|cafe|tea|latte|chai|starbucks|boba)\b/, "coffee latte cafe tea matcha cup breakfast"],
  [/\b(cakes?|pizza|burger|desserts?|ice ?cream|chocolate|cookies?|donuts?|pasta|food|biryani|sushi|ramen|baking|cooking|chef)\b/, "cake dessert food pastry sweet pasta pizza restaurant brunch bake"],
  [/\b(music|guitar|piano|sing(ing|er)?|concerts?|dance|dancing|dancer|festival|spotify|vinyl|dj|taylor|bts)\b/, "music concert guitar piano stage vinyl dance headphones festival"],
  [/\b(movies?|films?|cinema|netflix|bollywood|actors?|actress|acting|theatre|director)\b/, "cinema movie film theatre projector camera stage"],
  [/\b(art|artist|paint(ing|er)?|draw(ing)?|sketch|craft|pottery|museum|design|creative)\b/, "art paint brush gallery museum colour studio sculpture"],
  [/\b(camera|photography|photographer|vlog|youtube|content|influencer|instagram|polaroid)\b/, "camera photography lens film instant laptop"],
  [/\b(sleep|rest|bed|night|stars?|moon|galaxy|sky|dreams?|clouds?|sunset|sunrise|rain|monsoon)\b/, "night sky sunset stars cloud moon bed cosy window"],
  [/\b(diwali|holi|eid|christmas|festive|lights?|candles?|celebration|new year)\b/, "lights candle celebration sparkler lantern night flowers party"],
  [/\b(journal\w*|diary|planner|desk|goals?|routine|morning|productiv\w*|discipline|habits?|writing)\b/, "journal desk notebook planning breakfast coffee morning writing"],
  [/\b(confiden(t|ce)|happy|happiness|peace|calm|mental|mindful\w*|meditat\w*|spiritual|god|prayer|healing|self ?love|strong|smile|glow up|soft life)\b/, "calm relax sunset yoga smile meadow freedom slow bath"],
];

/** Words for photos that suit a search, when few match it exactly. Empty when we have no idea. */
export function nearWords(query: string): string {
  const text = query.toLowerCase();
  return NEAR.filter(([asked]) => asked.test(text)).map(([, pictures]) => pictures).join(" ");
}
