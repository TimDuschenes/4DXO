import { describe, expect, it } from 'vitest';
import { CodeCollisionError, createWithUniqueCode, generateGameCode, isGameCode } from './gameCode';

describe('generateGameCode', () => {
  it('makes four hyphenated lowercase words', () => {
    for (let i = 0; i < 500; i++) {
      const code = generateGameCode();
      expect(code.split('-')).toHaveLength(4);
      expect(isGameCode(code)).toBe(true);
    }
  });

  it('is not constant', () => {
    const codes = new Set(Array.from({ length: 50 }, generateGameCode));
    expect(codes.size).toBeGreaterThan(40);
  });
});

describe('isGameCode', () => {
  it('rejects non-codes', () => {
    for (const s of ['', 'about', 'local', 'a-b-c', 'a-b-c-d-e', 'A-b-c-d', 'a-b-c-', 'a--b-c-d', 'a_b_c_d', 'a-b-c-1'])
      expect(isGameCode(s)).toBe(false);
  });
});

describe('createWithUniqueCode', () => {
  it('returns the first code when there is no collision', async () => {
    const seen: string[] = [];
    const out = await createWithUniqueCode(async (c) => { seen.push(c); return 'row'; }, { generate: () => 'a-b-c-d' });
    expect(out).toEqual({ code: 'a-b-c-d', result: 'row' });
    expect(seen).toEqual(['a-b-c-d']);
  });

  it('retries with a new code after a collision', async () => {
    const generated = ['taken-one-two-three', 'taken-one-two-three', 'fresh-one-two-three'];
    const queue = [...generated];
    const used = new Set(['taken-one-two-three']);
    const tried: string[] = [];
    const out = await createWithUniqueCode(
      async (c) => {
        tried.push(c);
        if (used.has(c)) throw new CodeCollisionError();
        used.add(c);
        return c;
      },
      { generate: () => queue.shift()! },
    );
    expect(out.code).toBe('fresh-one-two-three');
    expect(tried).toEqual(generated);
  });

  it('gives up after maxAttempts collisions', async () => {
    let calls = 0;
    await expect(
      createWithUniqueCode(async () => { calls++; throw new CodeCollisionError(); }, { generate: () => 'a-b-c-d', maxAttempts: 3 }),
    ).rejects.toBeInstanceOf(CodeCollisionError);
    expect(calls).toBe(3);
  });

  it('does not retry other errors', async () => {
    let calls = 0;
    await expect(createWithUniqueCode(async () => { calls++; throw new Error('network'); })).rejects.toThrow('network');
    expect(calls).toBe(1);
  });
});
