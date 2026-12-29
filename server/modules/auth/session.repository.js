import { createHash } from "node:crypto";
import { usersTable } from "../../models/user.schema.js";
import { sessionsTable } from "../../models/sessions.schema.js";
import db from "../../db/index.js";
import { and, desc, eq, sql } from "drizzle-orm";

export const hashRefreshToken = (token) =>
  createHash("sha256").update(token).digest("hex");

async function createSession(sessionData, tx = db) {
  const [session] = await tx
    .insert(sessionsTable)
    .values({
      ...sessionData,
      refresh_token: hashRefreshToken(sessionData.refresh_token),
    })
    .returning();
  return session;
}

async function getSessionByRefreshToken(refreshToken, tx = db) {
  const [session] = await tx
    .select()
    .from(sessionsTable)
    .where(eq(sessionsTable.refresh_token, hashRefreshToken(refreshToken)));
  return session;
}

async function deleteSessionsByUserId(userId) {
  await withSessionLock(userId, (tx) =>
    tx.delete(sessionsTable).where(eq(sessionsTable.user_id, userId)),
  );
}

// Serialize rotations and revocations before reading the replacement chain.
export function withSessionLock(userId, work) {
  return db.transaction(async (tx) => {
    const [user] = await tx
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .for("update");
    return work(tx, user);
  });
}

export async function activeReplacement(tx, session) {
  while (session?.rotated_at) {
    if (!session.replaced_by) return null;
    [session] = await tx
      .select()
      .from(sessionsTable)
      .where(
        and(
          eq(sessionsTable.session_id, session.replaced_by),
          eq(sessionsTable.user_id, session.user_id),
        ),
      );
  }
  return session;
}

async function markSessionRotated(tx, sessionId, replacedBySessionId) {
  await tx
    .update(sessionsTable)
    .set({
      rotated_at: new Date(),
      replaced_by: replacedBySessionId,
    })
    .where(
      and(
        eq(sessionsTable.session_id, sessionId),
        sql`${sessionsTable.rotated_at} IS NULL`,
      ),
    );
}

async function deleteSessionFamily(tx, sessionId) {
  await tx.execute(sql`
    WITH RECURSIVE family AS (
      SELECT session_id, replaced_by, user_id FROM sessions WHERE session_id = ${sessionId}
      UNION
      SELECT s.session_id, s.replaced_by, s.user_id
      FROM sessions s
      JOIN family f ON f.user_id = s.user_id
        AND (f.replaced_by = s.session_id OR s.replaced_by = f.session_id)
    )
    DELETE FROM sessions
    WHERE session_id IN (SELECT session_id FROM family)
  `);
}

async function getSessionById(sessionId) {
  const [session] = await db
    .select({
      session_id: sessionsTable.session_id,
      user_id: sessionsTable.user_id,
    })
    .from(sessionsTable)
    .where(eq(sessionsTable.session_id, sessionId));
  return session;
}

async function deleteSessionByIdAndUserId(sessionId, userId) {
  return withSessionLock(userId, async (tx) => {
    const [session] = await tx
      .select()
      .from(sessionsTable)
      .where(
        and(
          eq(sessionsTable.session_id, sessionId),
          eq(sessionsTable.user_id, userId),
        ),
      );
    if (session) await deleteSessionFamily(tx, sessionId);
    return session;
  });
}

async function getSessionsByUserId(userId) {
  return db
    .select({
      session_id: sessionsTable.session_id,
      refresh_token: sessionsTable.refresh_token,
      browser: sessionsTable.browser,
      os: sessionsTable.os,
      device_type: sessionsTable.device_type,
      country: sessionsTable.country,
      city: sessionsTable.city,
      created_at: sessionsTable.created_at,
    })
    .from(sessionsTable)
    .where(
      and(
        eq(sessionsTable.user_id, userId),
        sql`${sessionsTable.rotated_at} IS NULL`,
      ),
    )
    .orderBy(desc(sessionsTable.created_at), desc(sessionsTable.session_id));
}

export {
  createSession,
  getSessionById,
  getSessionByRefreshToken,
  markSessionRotated,
  deleteSessionFamily,
  deleteSessionByIdAndUserId,
  getSessionsByUserId,
  deleteSessionsByUserId,
};
