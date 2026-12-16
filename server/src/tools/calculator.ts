import { evaluate } from 'mathjs';
import { tool } from 'langchain';
import { z } from 'zod';

/** Evaluates arithmetic expressions when an exact calculation is more reliable than mental math. */
export default tool(
  ({ expression }) => JSON.stringify({ expression, result: evaluate(expression) }),
  {
    name: 'calculator',
    description: 'Evaluates a math expression; use it whenever a numeric answer needs an exact calculation.',
    schema: z.object({
      expression: z.string().describe('Arithmetic expression to evaluate, e.g. 18% of 2499 as 0.18 * 2499'),
    }),
  },
);
