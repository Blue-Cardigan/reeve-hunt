import type { APIRoute } from 'astro';
import { DB } from '../../lib/bindings';
import { hashIp } from '../../lib/access';
import { GAMES, isGameId, type GameId } from '../../data/games';

/**
 * Leaderboards for the person-page minigames. Public, no accounts: a score is saved under
 * whatever name the player types. Each name appears once per board, at its best score.
 *
 *   GET  /api/scores?game=raven-boots        → { top: [{ name, score }] }
 *   POST /api/scores { game, name, score }   → { top, rank }
 */

const TOP = 10;
const PER_HOUR = 40;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

/** Printable characters only, single spaces, at most 24 characters. */
function cleanName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .normalize('NFC')
    .replace(/[\p{C}<>]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
}

async function top(db: D1Database, game: GameId) {
  const agg = GAMES[game].better === 'high' ? 'MAX' : 'MIN';
  const dir = GAMES[game].better === 'high' ? 'DESC' : 'ASC';
  const { results } = await db
    .prepare(
      `SELECT name, ${agg}(score) AS score FROM game_scores WHERE game = ?
       GROUP BY name COLLATE NOCASE ORDER BY score ${dir}, MIN(created_at) ASC LIMIT ?`
    )
    .bind(game, TOP)
    .all<{ name: string; score: number }>();
  return results;
}

export const GET: APIRoute = async ({ url }) => {
  const game = url.searchParams.get('game') ?? '';
  if (!isGameId(game)) return json({ error: 'unknown game' }, 404);
  if (!DB) return json({ top: [] });
  return json({ top: await top(DB, game) });
};

export const POST: APIRoute = async ({ request }) => {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad json' }, 400);
  }
  const game = String(body?.game ?? '');
  if (!isGameId(game)) return json({ error: 'unknown game' }, 404);
  const def = GAMES[game];
  const score = Number(body?.score);
  if (!Number.isInteger(score) || score < def.min || score > def.max) {
    return json({ error: 'score out of range' }, 400);
  }
  const name = cleanName(body?.name);
  if (!name) return json({ error: 'name required' }, 400);
  if (!DB) return json({ error: 'no database' }, 503);

  const ipHash = await hashIp(request.headers.get('cf-connecting-ip'));
  if (ipHash) {
    const row = await DB.prepare(
      "SELECT COUNT(*) AS n FROM game_scores WHERE ip_hash = ? AND created_at > datetime('now', '-1 hour')"
    )
      .bind(ipHash)
      .first<{ n: number }>();
    if ((row?.n ?? 0) >= PER_HOUR) return json({ error: 'too many scores this hour' }, 429);
  }

  await DB.prepare('INSERT INTO game_scores (game, name, score, ip_hash) VALUES (?, ?, ?, ?)')
    .bind(game, name, score, ipHash)
    .run();

  const cmp = def.better === 'high' ? '>' : '<';
  const agg = def.better === 'high' ? 'MAX' : 'MIN';
  const ahead = await DB.prepare(
    `SELECT COUNT(*) AS n FROM (SELECT ${agg}(score) AS s FROM game_scores WHERE game = ?
     GROUP BY name COLLATE NOCASE) WHERE s ${cmp} ?`
  )
    .bind(game, score)
    .first<{ n: number }>();

  return json({ top: await top(DB, game), rank: (ahead?.n ?? 0) + 1 });
};
