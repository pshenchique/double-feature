import { useEffect, useState } from "react";
import styled from "styled-components";
import { compareRatings, verdict, type Comparison } from "../lib/compatibility";
import {
  getLoggedInUsername,
  getRatings,
  isValidUsername,
  rememberUsername,
} from "../lib/letterboxd";
import {
  cacheComparison,
  getCachedComparison,
  getCachedRatings,
} from "../lib/cache";
import { HStack, VStack } from "./Stacks";
import { motion, useMotionValue, useTransform, animate } from "motion/react";

const Card = styled(motion.div)`
  margin: 18px 0 24px;
  color: #d8e0e6;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  background: #202830;
  border: 1px solid #38454e;
  border-radius: 4px;
  overflow: hidden;
`;

const Head = styled(HStack)`
  padding: 14px 16px 12px;
  border-bottom: 1px solid #38454e;
`;

const Kicker = styled.div`
  color: #8fa3b2;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
`;

const Title = styled.h2`
  margin: 3px 0 0;
  color: #fff;
  font-size: 17px;
  font-weight: 700;
`;

const Body = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 16px;
  @media (max-width: 500px) {
    gap: 12px;
  }
`;

const Action = styled.button`
  border: 0;
  border-radius: 3px;
  padding: 8px 10px;
  background: #00b020;
  color: #fff;
  cursor: pointer;
  font-size: 12px;
  font-weight: 700;
  &:hover {
    background: #00ca28;
  }
  &:disabled {
    opacity: 0.65;
    cursor: wait;
  }
`;

const Summary = styled.div`
  color: #aebcc5;
  font-size: 13px;
  line-height: 1.45;
  strong {
    color: #fff;
    font-size: 15px;
  }
`;

const Score = styled(motion.div)`
  display: grid;
  width: 72px;
  height: 72px;
  place-items: center;
  border-radius: 50%;
  position: relative;

  background: conic-gradient(
    var(--score-color) var(--score-progress),
    #38454e var(--score-progress) 100%
  );

  &::before {
    content: "";
    position: absolute;
    inset: 5px;
    border-radius: 50%;
    background: #202830;
  }

  color: #fff;
  font-size: 22px;
  font-weight: 800;

  span {
    position: relative;
    z-index: 1;
  }
`;

const Stats = styled.div`
  display: flex;
  gap: 20px;
  margin-top: 8px;
  @media (max-width: 500px) {
    gap: 10px;
  }
`;

const Stat = styled.div`
  b {
    display: block;
    color: #fff;
    font-size: 22px;
  }
  span {
    color: #8fa3b2;
    font-size: 11px;
  }
`;

const ErrorMessage = styled.div`
  padding: 14px 16px;
  color: #d9b2ae;
  font-size: 13px;
`;

const UsernameInput = styled.input`
  display: block;
  box-sizing: border-box;
  width: 100%;
  margin: 10px 0 8px;
  padding: 8px 9px;
  border: 1px solid #52616c;
  border-radius: 3px;
  background: #14181c;
  color: #fff;
  font: inherit;
  &:focus {
    outline: 1px solid #00b020;
  }
`;

function scoreColor(result: Comparison | null) {
  if (!result || result.shared < 3) return "#8999a3";
  if (result.score >= 70) return "#00c030";
  return result.score >= 50 ? "#f5b941" : "#e55b4f";
}

function getConfidenceLevel(confidence: number): string {
  if (confidence < 0.15) return "limited data";
  if (confidence < 0.3) return "small sample size";
  if (confidence < 0.45) return "normal sample size";
  if (confidence < 0.6) return "decent sample size";
  if (confidence < 0.75) return "good sample size";
  return "great sample size";
}

function AnimatedScore({ result }: { result: Comparison }) {
  const progress = useMotionValue(0);
  const roundedScore = useTransform(
    progress,
    (value) => `${Math.round(value)}%`,
  );

  useEffect(() => {
    const controls = animate(progress, result.score, {
      duration: 1.2,
      ease: [0.22, 1, 0.36, 1],
    });

    return controls.stop;
  }, [result.score, progress]);

  return (
    <Score
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35 }}
      style={
        {
          "--score-progress": useTransform(progress, (v) => `${v}%`),
          "--score-color": scoreColor(result),
        } as any
      }
    >
      <motion.span>{roundedScore}</motion.span>
    </Score>
  );
}

export default function CompatibilityCard({ target }: { target: string }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Comparison | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showManualUsername, setShowManualUsername] = useState<boolean>(false);
  const [manualUsername, setManualUsername] = useState("");
  const [cacheChecked, setCacheChecked] = useState(false);
  const [isOwnProfile, setIsOwnProfile] = useState(false);

  useEffect(() => {
    let active = true;

    const restoreCachedComparison = async () => {
      try {
        const username = await getLoggedInUsername();

        if (username.toLowerCase() === target.toLowerCase()) {
          if (active) setIsOwnProfile(true);
          return;
        }

        const savedComparison = await getCachedComparison(username, target);
        if (savedComparison) {
          if (active) setResult(savedComparison);
          return;
        }

        const [yourRatings, theirRatings] = await Promise.all([
          getCachedRatings(username),
          getCachedRatings(target),
        ]);

        if (!yourRatings || !theirRatings) return;

        const comparison = compareRatings(yourRatings, theirRatings);
        await cacheComparison(username, target, comparison);

        if (active) setResult(comparison);
      } catch {
      } finally {
        if (active) setCacheChecked(true);
      }
    };

    void restoreCachedComparison();

    return () => {
      active = false;
    };
  }, [target]);

  const calculate = async () => {
    setLoading(true);
    setError(null);

    try {
      const enteredUsername = manualUsername.trim();

      if (enteredUsername && !isValidUsername(enteredUsername))
        throw new Error("Username not found");

      const rememberedUsername = await getLoggedInUsername();

      if (!rememberedUsername) {
        setShowManualUsername(true);
      }

      const username = enteredUsername || rememberedUsername;
      if (enteredUsername) rememberUsername(enteredUsername);

      if (username.toLowerCase() === target.toLowerCase())
        throw new Error("This is your own profile.");

      console.log("starting to fetch");

      const cachedComparison = await getCachedComparison(username, target);
      if (cachedComparison) {
        setResult(cachedComparison);
        return;
      }

      const [yours, theirs] = await Promise.all([
        getRatings(username),
        getRatings(target),
      ]);

      const comparison = compareRatings(yours, theirs);
      await cacheComparison(username, target, comparison);
      setResult(comparison);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Could not calculate compatibility.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (isOwnProfile) {
    return null;
  }

  return (
    <Card
      layout
      transition={{
        layout: {
          duration: 0.2,
          ease: [0.22, 1, 0.36, 1],
        },
      }}
    >
      <Head fill_width hor="between">
        <VStack hor="left">
          <Kicker>Double Feature</Kicker>
          <Title>Your compatibility with {target}</Title>
        </VStack>
        {!result && cacheChecked && (
          <Action type="button" onClick={calculate} disabled={loading}>
            {loading ? "Comparing…" : "Compare taste"}
          </Action>
        )}
      </Head>

      {result ? (
        <Body>
          <AnimatedScore result={result} />
          <Summary>
            <VStack fill_width hor="left" gap="xs">
              <strong>{verdict(result.score, result.shared)}</strong>
              <small>based on a {getConfidenceLevel(result.confidence)}</small>
            </VStack>

            <Stats>
              <Stat>
                <b>{result.shared}</b>
                <span>rated in common</span>
              </Stat>
              <Stat>
                <b>{result.sameRatings}</b>
                <span>same ratings</span>
              </Stat>
              <Stat>
                <b>{result.closeRatings + result.sameRatings}</b>
                <span>close ratings</span>
              </Stat>
              <Stat>
                <b>
                  {result.yourRated} / {result.theirRated}
                </b>
                <span>ratings compared</span>
              </Stat>
            </Stats>
          </Summary>
        </Body>
      ) : error ? (
        <>
          <ErrorMessage>{error}</ErrorMessage>
          {showManualUsername && (
            <>
              <UsernameInput
                aria-label="Your Letterboxd username"
                placeholder="Your Letterboxd username"
                value={manualUsername}
                onChange={(event) => setManualUsername(event.target.value)}
              />
              <Action type="button" onClick={calculate}>
                Compare with this username
              </Action>
            </>
          )}
        </>
      ) : (
        <Body>
          <Summary>
            Compare the films you have both rated to see how closely your taste
            lines up.
          </Summary>
        </Body>
      )}
    </Card>
  );
}
