import { AIMessage, AIMessageChunk, ToolMessage } from '@langchain/core/messages';
import type { buildAgent } from './agent.js';

type Agent = ReturnType<typeof buildAgent>;
export type AgentReplyEvent =
  | { type: 'token'; text: string }
  | { type: 'tool'; name: string; status: 'started' | 'finished' }
  | { type: 'done'; text: string; toolsUsed: string[] };

/** Reads the plain text from string or multi-part message content. */
export function extractText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .map((part) =>
      typeof part === 'object' && part !== null && 'text' in part && typeof part.text === 'string'
        ? part.text
        : '',
    )
    .join('');
}

/** Streams answer tokens and tool lifecycle events from a LangChain agent. */
export async function* streamAgentReply(
  agent: Agent,
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
  signal?: AbortSignal,
): AsyncGenerator<AgentReplyEvent> {
  const options = signal ? { streamMode: 'messages' as const, signal } : { streamMode: 'messages' as const };
  const stream = await agent.stream({ messages: history }, options);
  const finalParts: string[] = [];
  const toolsUsed: string[] = [];
  const startedIds = new Set<string>();

  for await (const [message] of stream) {
    if (message instanceof ToolMessage) {
      if (!message.name) continue;
      if (!toolsUsed.includes(message.name)) toolsUsed.push(message.name);
      yield { type: 'tool', name: message.name, status: 'finished' };
      continue;
    }

    if (message instanceof AIMessageChunk || message instanceof AIMessage) {
      const calls =
        (message instanceof AIMessageChunk ? message.tool_call_chunks : message.tool_calls) ?? [];
      const hasToolCall = calls.some((call) => Boolean(call.name));
      for (const [index, call] of calls.entries()) {
        if (!call.name) continue;
        const id = 'id' in call && call.id ? call.id : `${call.name}-${index}`;
        if (startedIds.has(id)) continue;
        startedIds.add(id);
        finalParts.length = 0;
        yield { type: 'tool', name: call.name, status: 'started' };
      }

      const text = extractText(message.content);
      if (text) {
        if (!hasToolCall) finalParts.push(text);
        yield { type: 'token', text };
      }
    }
  }

  yield { type: 'done', text: finalParts.join(''), toolsUsed };
}
