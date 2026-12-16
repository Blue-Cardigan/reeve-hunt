/**
 * The minigames that save scores. The server checks every submitted score against this
 * list: an unknown game, or a score outside its range, is refused. `better` says which way
 * the leaderboard sorts; `unit` is how a score is printed.
 */
export interface GameDef {
  title: string;
  better: 'high' | 'low';
  min: number;
  max: number;
  /** How to print a score: '£{n}', '{n} miles' and so on. */
  format: string;
}

export const GAMES = {
  'raven-boots': { title: 'Match the boot', better: 'high', min: 0, max: 60, format: '{n} matched' },
  'simms-coast': { title: 'The riding officer', better: 'high', min: 0, max: 5000, format: '£{n}' },
  'wreck-witness': { title: 'Who said it?', better: 'high', min: 0, max: 1000, format: '{n} points' },
  'reepham-round': { title: "The doctor's round", better: 'high', min: 0, max: 600, format: '{n} points' },
  'probate-ladder': { title: 'Who left more?', better: 'high', min: 0, max: 99, format: '{n} in a row' },
  'torgau-escape': { title: 'Over the wire', better: 'low', min: 1, max: 999, format: '{n} moves' },
  'reeve-tetra': { title: 'Count the points', better: 'high', min: 0, max: 1500, format: '{n} points' },
  'dodman-will': { title: 'Read the will', better: 'high', min: 0, max: 2000, format: '{n} points' },
  'marryat-hoist': { title: 'Read the hoist', better: 'high', min: 0, max: 1500, format: '{n} points' },
} as const satisfies Record<string, GameDef>;

export type GameId = keyof typeof GAMES;

export function isGameId(id: string): id is GameId {
  return Object.prototype.hasOwnProperty.call(GAMES, id);
}

export function formatScore(id: GameId, n: number): string {
  return GAMES[id].format.replace('{n}', n.toLocaleString('en-GB'));
}
