export type RatingMap = Map<string, number>;

export type Comparison = {
  shared: number;
  score: number;
  closeRatings: number;
  yourRated: number;
  theirRated: number;
};

export function compareRatings(yours: RatingMap, theirs: RatingMap): Comparison {
  let shared = 0;
  let similarityTotal = 0;
  let closeRatings = 0;

  yours.forEach((yourRating, filmId) => {
    const theirRating = theirs.get(filmId);
    if (theirRating === undefined) return;
    shared += 1;
    const difference = Math.abs(yourRating - theirRating);
    similarityTotal += Math.max(0, 1 - difference / 4.5);
    if (difference <= 1) closeRatings += 1;
  });

  return {
    shared,
    score: shared ? Math.round((similarityTotal / shared) * 100) : 0,
    closeRatings,
    yourRated: yours.size,
    theirRated: theirs.size,
  };
}

export function verdict(score: number, shared: number) {
  if (!shared) return "No rated films in common yet";
  if (score >= 80) return "Exceptional match!";
  if (score >= 67) return "Great match!";
  if (score >= 55) return "Some shared taste";
  return "Different cinematic instincts";
}
