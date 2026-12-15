export const PICKS_AFTER_LIKES = 10;
/** Someone who rejects almost everything still gets picks, built from what they rejected. */
export const PICKS_AFTER_SWIPES = 30;

export const shouldShowPicks = (likes: number, swipes: number) =>
  likes >= PICKS_AFTER_LIKES || swipes >= PICKS_AFTER_SWIPES;
