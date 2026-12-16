import { describe, expect, it } from 'vitest';
import currentTime from './currentTime.js';

describe('current-time tool', () => {
  it('returns a formatted value for an IANA time zone', async () => {
    const result = await currentTime.invoke({ timeZone: 'Asia/Tokyo' });
    const parsed: { timeZone: string; currentTime: string } = JSON.parse(result);

    expect(parsed.timeZone).toBe('Asia/Tokyo');
    expect(parsed.currentTime).toMatch(/\d{4}/);
  });

  it('throws for an invalid time zone', async () => {
    await expect(currentTime.invoke({ timeZone: 'not/a-zone' })).rejects.toThrow();
  });
});
