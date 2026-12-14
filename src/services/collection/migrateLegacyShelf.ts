import { collection, doc, getDoc, getDocs, query, writeBatch } from "firebase/firestore";
import { auth, db } from "../../firebase";
import apiClient from "../apiClient";
import { isLegacyGameId, pickIgdbMatch } from "./legacyIds";
import { getPublicProfile, savePublicProfile } from "./collectionService";

const ROOT = "user_collections";
const PER_VISIT = 20;

/**
 * The catalog moved from RAWG to IGDB, so a shelf entry saved with a RAWG id no longer opens.
 * This finds the same game by name and moves the entry to its new id. Entries it cannot match
 * stay as they are and are tried again on the next visit.
 */
export const migrateLegacyShelf = async () => {
  const user = auth.currentUser;
  if (!user) return 0;

  const gamesRef = collection(db, ROOT, user.uid, "games");
  const snapshot = await getDocs(query(gamesRef));
  const legacy = snapshot.docs.filter((gameDoc) => isLegacyGameId(Number(gameDoc.id))).slice(0, PER_VISIT);
  const moved = new Map<number, number>();

  for (const gameDoc of legacy) {
    const data = gameDoc.data();
    if (typeof data.name !== "string") continue;
    try {
      const { data: page } = await apiClient.get<{ results?: { id: number; name: string; ratings_count?: number }[] }>(
        "/games",
        { params: { search: data.name, page_size: 10 } },
      );
      const match = pickIgdbMatch(data.name, page.results ?? []);
      if (!match) continue;

      const target = doc(db, ROOT, user.uid, "games", String(match.id));
      const existing = await getDoc(target);
      const noteRef = doc(db, ROOT, user.uid, "private", gameDoc.id);
      const note = await getDoc(noteRef);
      const batch = writeBatch(db);
      if (!existing.exists()) {
        // Tags and platforms use the old catalog's vocabulary; leaving them out lets the shelf refresh them.
        const { tags: _tags, platforms: _platforms, ...kept } = data;
        void _tags;
        void _platforms;
        batch.set(target, { ...kept, id: match.id });
        if (note.exists()) batch.set(doc(db, ROOT, user.uid, "private", String(match.id)), note.data());
      }
      batch.delete(gameDoc.ref);
      if (note.exists()) batch.delete(noteRef);
      await batch.commit();
      moved.set(Number(gameDoc.id), match.id);
    } catch {
      /* the next visit can retry this entry */
    }
  }

  if (moved.size > 0) {
    const profile = await getPublicProfile();
    const favorites = profile?.favoriteGameIds;
    if (profile && favorites?.some((id) => moved.has(id))) {
      await savePublicProfile({ ...profile, favoriteGameIds: favorites.map((id) => moved.get(id) ?? id) });
    }
  }
  return moved.size;
};
