import { collection, deleteDoc, doc, getDoc, getDocs, increment, limit, orderBy, query, serverTimestamp, setDoc, updateDoc, type Timestamp } from "firebase/firestore";
import { db } from "./rooms-store.ts";

/** Who uses VOW, for its owner: a name, an email address, and when they visit. Never what they make. firestore.rules keeps it private. */
export type Member = { id: string; name: string; email: string; how: "google" | "password"; first: Date; last: Date; visits: number };

const memberOf = (id: string) => doc(db(), "members", id);

/** Writes down that someone is here. `again` is false when only their name has changed. */
export async function noteVisit(who: { id: string; name: string; email: string; how: Member["how"] }, again: boolean) {
  const { id, how } = who;
  const name = who.name.slice(0, 40), email = who.email;
  const before = await getDoc(memberOf(id));
  if (before.exists()) await updateDoc(memberOf(id), { name, email, how, ...(again && { last: serverTimestamp(), visits: increment(1) }) });
  else await setDoc(memberOf(id), { name, email, how, first: serverTimestamp(), last: serverTimestamp(), visits: 1 });
}

export const forgetMember = (id: string) => deleteDoc(memberOf(id));

export const MOST_MEMBERS = 500;
/** Everyone, with whoever was here last at the top. Refused for anyone but the owner. */
export async function readMembers(): Promise<Member[]> {
  const found = await getDocs(query(collection(db(), "members"), orderBy("last", "desc"), limit(MOST_MEMBERS)));
  return found.docs.map((d) => {
    const data = d.data() as Omit<Member, "id" | "first" | "last"> & { first: Timestamp; last: Timestamp };
    return { ...data, id: d.id, first: data.first.toDate(), last: data.last.toDate() };
  });
}
