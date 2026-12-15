import { humanId } from 'human-id';

/**
 * Game codes: four lowercase words joined by hyphens, e.g. `busy-frank-weeks-press`
 * (two adjectives, a noun, a verb; ~3 billion combinations). Words come from the
 * MIT-licensed `human-id` library (200 adjectives, 300 nouns, 250 verbs, all a-z only).
 */
export const GAME_CODE = /^[a-z]+(-[a-z]+){3}$/;

export const isGameCode = (s: string): boolean => GAME_CODE.test(s);

export function generateGameCode(): string {
  return humanId({ separator: '-', capitalize: false, adjectiveCount: 2 });
}

/** Thrown by an `insert` callback when the database reports the code is already in use. */
export class CodeCollisionError extends Error {
  constructor() {
    super('game code already in use');
    this.name = 'CodeCollisionError';
  }
}

export interface UniqueCodeOptions {
  generate?: () => string;
  maxAttempts?: number;
}

/**
 * Insert a row under a fresh code, retrying with a new code whenever `insert` throws
 * CodeCollisionError (the unique-key check lives in the database, so the retry does too).
 * Any other error is passed through untouched.
 */
export async function createWithUniqueCode<T>(
  insert: (code: string) => Promise<T>,
  { generate = generateGameCode, maxAttempts = 5 }: UniqueCodeOptions = {},
): Promise<{ code: string; result: T }> {
  for (let attempt = 1; ; attempt++) {
    const code = generate();
    try {
      return { code, result: await insert(code) };
    } catch (e) {
      if (!(e instanceof CodeCollisionError) || attempt >= maxAttempts) throw e;
    }
  }
}
