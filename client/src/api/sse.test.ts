import { describe, expect, it } from 'vitest';
import { readSseStream } from './sse.ts';

describe('readSseStream', () => {
  it('parses split CRLF events and a final event without a trailing blank line', async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode(': ping\r\n\r\n'));
        controller.enqueue(encoder.encode('data: {"type":"token","text":"Hello"}\r'));
        controller.enqueue(encoder.encode('\n\r\ndata: {"type":"done","messageId":"m1","text":"Hello","toolsUsed":[]}'));
        controller.close();
      },
    });

    const events = [];
    for await (const event of readSseStream(stream)) events.push(event);
    expect(events).toEqual([
      { type: 'token', text: 'Hello' },
      { type: 'done', messageId: 'm1', text: 'Hello', toolsUsed: [] },
    ]);
  });
});
