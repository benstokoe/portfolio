import { kv } from "@vercel/kv";

export const getVotes = async (uid: string): Promise<number> => {
  try {
    return (await kv.get<number>(uid)) ?? 0;
  } catch {
    return 0;
  }
};

export const addVote = async (uid: string): Promise<number> => kv.incr(uid);
