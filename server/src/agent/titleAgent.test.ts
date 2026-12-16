import { describe, expect, it } from 'vitest';
import { AIMessage } from '@langchain/core/messages';
import { buildTitleAgent, generateTitle } from './titleAgent.js';
import { ScriptedModel } from '../test/scriptedModel.js';

function titleFrom(reply: string) {
  return generateTitle(buildTitleAgent(new ScriptedModel([new AIMessage(reply)])), 'Plan my Kyoto trip');
}

describe('generateTitle', () => {
  it('keeps one clean line without a label, quotes, or ending punctuation', async () => {
    await expect(titleFrom('\n**Title: "Kyoto  Trip Plan."**\nHere is why...')).resolves.toBe('Kyoto Trip Plan');
  });

  it('caps the title at 80 characters', async () => {
    const title = await titleFrom('word '.repeat(40));

    expect(title.length).toBeLessThanOrEqual(80);
    expect(title).toMatch(/^word( word)*$/);
  });

  it('throws when the agent returns no usable title', async () => {
    await expect(titleFrom(' "" ')).rejects.toThrow('The title agent returned an empty title');
  });
});
