export type InitResponse = {
  type: 'init';
  postId: string;
  count: number;
  username: string;
};

export type IncrementResponse = {
  type: 'increment';
  postId: string;
  count: number;
};

export type DecrementResponse = {
  type: 'decrement';
  postId: string;
  count: number;
};

export type LeaderboardEntry = {
  username: string;
  score: number;
  rank: string;
};

export type LeaderboardResponse = {
  entries: LeaderboardEntry[];
  username: string;
  personalBest: LeaderboardEntry | null;
};
