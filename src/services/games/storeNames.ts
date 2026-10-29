// Names confirmed from live /games/{id} payloads (the proxy does not expose /stores).
export const RAWG_STORE_NAMES: Record<number, string> = {
  1: "Steam",
  2: "Xbox Store",
  3: "PlayStation Store",
  4: "App Store",
  5: "GOG",
  6: "Nintendo Store",
  7: "Xbox 360 Store",
  8: "Google Play",
  11: "Epic Games",
};

export interface EmbeddedStoreLink {
  id: number;
  url?: string;
  store_id?: number;
  store?: { id?: number; name?: string; slug?: string; domain?: string };
}

export interface EndpointStoreLink {
  id: number;
  url?: string;
  store_id: number;
  store?: { name?: string; slug?: string; domain?: string };
}

export const namedStores = (embedded: EmbeddedStoreLink[] = [], endpoint: EndpointStoreLink[] = []) =>
  endpoint.flatMap((item) => {
    const fromGame = embedded.find((entry) => entry.store?.id === item.store_id)?.store;
    const name = fromGame?.name || item.store?.name || RAWG_STORE_NAMES[item.store_id] || "";
    if (!name || !item.url) return [];
    return [{
      id: item.id,
      url: item.url,
      store: {
        id: item.store_id,
        name,
        slug: fromGame?.slug || item.store?.slug || "",
        domain: fromGame?.domain || item.store?.domain || "",
      },
    }];
  });
