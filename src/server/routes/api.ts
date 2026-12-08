import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import type {
  DecrementResponse,
  IncrementResponse,
  InitResponse,
  LeaderboardEntry,
  LeaderboardResponse,
} from '../../shared/api';

const LEADERBOARD_KEY = 'heavensfall:leaderboard';
const RANKS_KEY = 'heavensfall:ranks';
const ALLOWED_RANKS = new Set(['SSS', 'SS', 'S', 'A', 'B', 'C']);

async function getLeaderboardSnapshot(username: string): Promise<LeaderboardResponse> {
  const [rawEntries, ranksMap, myScore] = await Promise.all([
    redis.zRange(LEADERBOARD_KEY, 0, 4, { by: 'rank', reverse: true }),
    redis.hGetAll(RANKS_KEY),
    redis.zScore(LEADERBOARD_KEY, username),
  ]);

  const entries: LeaderboardEntry[] = rawEntries.map((entry) => ({
    username: entry.member,
    score: entry.score,
    rank: ranksMap[entry.member] ?? 'B',
  }));

  const personalBest: LeaderboardEntry | null =
    myScore !== undefined && myScore !== null
      ? {
          username,
          score: myScore,
          rank: ranksMap[username] ?? 'B',
        }
      : null;

  return { entries, username, personalBest };
}

type ErrorResponse = {
  status: 'error';
  message: string;
};

export const api = new Hono();

api.get('/init', async (c) => {
  const { postId } = context;

  if (!postId) {
    console.error('API Init Error: postId not found in devvit context');
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required but missing from context',
      },
      400
    );
  }

  try {
    const [count, username] = await Promise.all([
      redis.get('count'),
      reddit.getCurrentUsername(),
    ]);

    return c.json<InitResponse>({
      type: 'init',
      postId: postId,
      count: count ? parseInt(count) : 0,
      username: username ?? 'anonymous',
    });
  } catch (error) {
    console.error(`API Init Error for post ${postId}:`, error);
    let errorMessage = 'Unknown error during initialization';
    if (error instanceof Error) {
      errorMessage = `Initialization failed: ${error.message}`;
    }
    return c.json<ErrorResponse>(
      { status: 'error', message: errorMessage },
      400
    );
  }
});

api.post('/increment', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required',
      },
      400
    );
  }

  const count = await redis.incrBy('count', 1);
  return c.json<IncrementResponse>({
    count,
    postId,
    type: 'increment',
  });
});

api.post('/decrement', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required',
      },
      400
    );
  }

  const count = await redis.incrBy('count', -1);
  return c.json<DecrementResponse>({
    count,
    postId,
    type: 'decrement',
  });
});

api.get('/leaderboard', async (c) => {
  try {
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const snapshot = await getLeaderboardSnapshot(username);
    return c.json<LeaderboardResponse>(snapshot);
  } catch (error) {
    console.error('GET /api/leaderboard error:', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Failed to load leaderboard' },
      500
    );
  }
});

api.post('/leaderboard', async (c) => {
  try {
    const body = (await c.req.json()) as { score?: unknown; rank?: unknown };
    const rawScore = Number(body?.score);
    if (!Number.isFinite(rawScore) || rawScore < 0 || rawScore > 10_000_000) {
      return c.json<ErrorResponse>(
        { status: 'error', message: 'Invalid score' },
        400
      );
    }

    const cleanScore = Math.round(rawScore);
    const rawRank = typeof body?.rank === 'string' ? body.rank.trim().toUpperCase() : 'B';
    const cleanRank = ALLOWED_RANKS.has(rawRank) ? rawRank : 'B';

    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const currentBest = await redis.zScore(LEADERBOARD_KEY, username);

    if (currentBest === undefined || currentBest === null || cleanScore > currentBest) {
      await Promise.all([
        redis.zAdd(LEADERBOARD_KEY, { member: username, score: cleanScore }),
        redis.hSet(RANKS_KEY, { [username]: cleanRank }),
      ]);
    }

    const snapshot = await getLeaderboardSnapshot(username);
    return c.json<LeaderboardResponse>(snapshot);
  } catch (error) {
    console.error('POST /api/leaderboard error:', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Failed to submit score' },
      500
    );
  }
});
