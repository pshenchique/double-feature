export type RatingMap = Map<string, number>;

export type Comparison = {
  shared: number;
  score: number;
  confidence: number;
  sameRatings: number;
  closeRatings: number;
  yourRated: number;
  theirRated: number;
};

export function compareRatings(
  yours: RatingMap,
  theirs: RatingMap,
): Comparison {
  let shared = 0;
  let similarityTotal = 0;
  let sameRatings = 0;
  let closeRatings = 0;

  const K = 0.12;
  const CONFIDENCE_THRESHOLD = 30;

  yours.forEach((yourRating, filmId) => {
    const theirRating = theirs.get(filmId);
    if (theirRating === undefined) return;

    shared++;

    const difference = Math.abs(yourRating - theirRating);
    const similarity = Math.exp(-K * difference ** 2);

    similarityTotal += similarity;

    if (difference === 0) sameRatings++;
    if (difference > 0 && difference <= 1) closeRatings++;
  });

  const confidence = shared / (shared + CONFIDENCE_THRESHOLD);

  const adjustedConfidence = 1 - (1 - confidence) / 2;

  const score = shared
    ? Math.round((similarityTotal / shared) * adjustedConfidence * 100)
    : 0;

  return {
    shared,
    score,
    confidence,
    sameRatings,
    closeRatings,
    yourRated: yours.size,
    theirRated: theirs.size,
  };
}

export function verdict(score: number, shared: number) {
  if (!shared) return "No rated films in common yet";
  if (score >= 80) return "Exceptional match!";
  if (score >= 70) return "Great match!";
  if (score >= 60) return "Great match!";
  if (score >= 50) return "Some shared taste";
  return "Different cinematic instincts";
}
