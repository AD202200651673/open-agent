import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { AIMessage } from '@langchain/core/messages';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { buildAgent } from './agent/agent.js';
import { createApp } from './app.js';
import { ChatModel } from './models/chat.model.js';
import { MessageModel } from './models/message.model.js';
import { UserModel } from './models/user.model.js';
import { ScriptedModel } from './test/scriptedModel.js';

let mongo: MongoMemoryServer;

async function register(app: ReturnType<typeof createApp>, email: string) {
  const response = await request(app).post('/api/auth/register').send({
    name: 'Student',
    email,
    password: 'valid-pass-123',
  });
  return response.body.data.accessToken as string;
}

describe('chat API', () => {
  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
  });

  afterEach(async () => {
    await Promise.all([ChatModel.deleteMany({}), MessageModel.deleteMany({}), UserModel.deleteMany({})]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongo.stop();
  });

  it('creates, lists, and gets chats, and hides chats owned by another user', async () => {
    const app = createApp();
    const firstToken = await register(app, 'first@example.com');
    const secondToken = await register(app, 'second@example.com');
    const created = await request(app)
      .post('/api/chats')
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ title: 'My chat' });
    const chatId = created.body.data.chat.id as string;
    const list = await request(app).get('/api/chats').set('Authorization', `Bearer ${firstToken}`);
    const get = await request(app).get(`/api/chats/${chatId}`).set('Authorization', `Bearer ${firstToken}`);
    const hidden = await request(app).get(`/api/chats/${chatId}`).set('Authorization', `Bearer ${secondToken}`);

    expect(created.status).toBe(201);
    expect(list.body.data.chats).toHaveLength(1);
    expect(get.status).toBe(200);
    expect(hidden.status).toBe(404);
    expect(hidden.body.error.code).toBe('CHAT_NOT_FOUND');
  });

  it('streams a plain answer, saves both messages, and derives the initial title', async () => {
    const app = createApp({
      buildAgent: () => buildAgent(new ScriptedModel([new AIMessage('The answer is 42.')])) ,
    });
    const token = await register(app, 'stream@example.com');
    const chat = await request(app).post('/api/chats').set('Authorization', `Bearer ${token}`).send({});
    const chatId = chat.body.data.chat.id as string;
    const response = await request(app)
      .post(`/api/chats/${chatId}/messages`)
      .set('Authorization', `Bearer ${token}`)
      .send({ content: 'What is the answer?' });
    const messages = await MessageModel.find({ chatId }).sort({ createdAt: 1 });
    const savedChat = await ChatModel.findById(chatId);

    expect(response.status).toBe(200);
    expect(response.text).toContain('event: token');
    expect(response.text).toContain('event: done');
    expect(messages.map((message) => message.role)).toEqual(['user', 'assistant']);
    expect(messages[1].content).toBe('The answer is 42.');
    expect(savedChat?.title).toBe('What is the answer?');
  });

  it('streams tool lifecycle events and persists tools used', async () => {
    const app = createApp({
      buildAgent: () =>
        buildAgent(
          new ScriptedModel([
            new AIMessage({
              content: '',
              tool_calls: [
                {
                  name: 'calculator',
                  args: { expression: '18 * 2499 / 100' },
                  id: 'tool-call',
                  type: 'tool_call',
                },
              ],
            }),
            new AIMessage('The result is 449.82.'),
          ]),
        ),
    });
    const token = await register(app, 'tool@example.com');
    const chat = await request(app).post('/api/chats').set('Authorization', `Bearer ${token}`).send({});
    const chatId = chat.body.data.chat.id as string;
    const response = await request(app)
      .post(`/api/chats/${chatId}/messages`)
      .set('Authorization', `Bearer ${token}`)
      .send({ content: 'Calculate 18% of 2499.' });
    const assistant = await MessageModel.findOne({ chatId, role: 'assistant' });

    expect(response.text).toContain('event: tool\ndata: {"name":"calculator","status":"started"}');
    expect(response.text).toContain('event: tool\ndata: {"name":"calculator","status":"finished"}');
    expect(response.text).toContain('"toolsUsed":["calculator"]');
    expect(assistant?.toolsUsed).toEqual(['calculator']);
  });

  it('rejects an empty message before beginning the SSE stream', async () => {
    const app = createApp();
    const token = await register(app, 'empty@example.com');
    const chat = await request(app).post('/api/chats').set('Authorization', `Bearer ${token}`).send({});
    const response = await request(app)
      .post(`/api/chats/${chat.body.data.chat.id}/messages`)
      .set('Authorization', `Bearer ${token}`)
      .send({ content: '   ' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
