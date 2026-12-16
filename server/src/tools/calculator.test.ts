import { describe, expect, it } from 'vitest';
import calculator from './calculator.js';

describe('calculator tool', () => {
  it('evaluates a numeric expression and returns a compact string result', async () => {
    const result = await calculator.invoke({ expression: '0.18 * 2499' });

    expect(JSON.parse(result)).toEqual({ expression: '0.18 * 2499', result: 449.82 });
  });
});
