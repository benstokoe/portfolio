export const getVotes = async (db: D1Database | undefined, uid: string): Promise<number> => {
  if (!db) return 0;

  try {
    const row = await db
      .prepare("SELECT votes FROM votes WHERE uid = ?")
      .bind(uid)
      .first<{ votes: number }>();
    return row?.votes ?? 0;
  } catch {
    return 0;
  }
};

export const addVote = async (db: D1Database | undefined, uid: string): Promise<number> => {
  if (!db) return 0;

  const row = await db
    .prepare(
      `INSERT INTO votes (uid, votes) VALUES (?, 1)
       ON CONFLICT (uid) DO UPDATE SET votes = votes + 1
       RETURNING votes`,
    )
    .bind(uid)
    .first<{ votes: number }>();

  return row?.votes ?? 0;
};
