export type StreamEvent =
  | { type: 'token'; text: string }
  | { type: 'tool'; name: string; status: 'started' | 'finished' }
  | { type: 'done'; messageId: string; text: string; toolsUsed: string[] }
  | { type: 'error'; message: string };

export async function* readSseStream(stream: ReadableStream<Uint8Array>): AsyncGenerator<StreamEvent> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer = (buffer + decoder.decode(value, { stream: !done })).replace(/\r\n/g, '\n');
      let boundary = buffer.indexOf('\n\n');
      while (boundary >= 0) {
        const block = buffer.slice(0, boundary).replace(/\r/g, '');
        buffer = buffer.slice(boundary + 2);
        const data = block.split('\n')
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trim())
          .join('\n');
        if (data) yield JSON.parse(data) as StreamEvent;
        boundary = buffer.indexOf('\n\n');
      }
      if (done) break;
    }
    if (buffer.startsWith('data:')) yield JSON.parse(buffer.slice(5).trim()) as StreamEvent;
  } finally {
    reader.releaseLock();
  }
}
