/** Where the site lives, for link previews. Vercel fills the first one in by itself. */
export const SITE = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000";

/** Where people can write to. Shown on the Privacy and Terms pages once it's filled in. */
export const CONTACT = "thanishkavtsd@gmail.com";

/** Who may open the People page. firestore.rules has the same address, and is what really protects the list. */
const OWNER = "thanishkavtsd@gmail.com";
export const isOwner = (email: string) => email.toLowerCase() === OWNER;
