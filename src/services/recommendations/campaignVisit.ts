/** A visit from an ad, a post or a link that promises one ticket: it has a utm_source or ?ticket=1. */
export const isCampaignVisit = (search: string): boolean => {
  const params = new URLSearchParams(search);
  if (params.get("ticket") === "1") return true;
  return (params.get("utm_source") ?? "").trim().length > 0;
};
