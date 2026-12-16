import { createAgent } from 'langchain';
import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { llmService } from '../services/llm.service.js';
import { tools } from './toolRegistry.js';

/** Builds the tool-using assistant, optionally with a test or alternate model. */
export function buildAgent(model?: BaseChatModel) {
  return createAgent({
    model: model ?? llmService.getChatModel(),
    tools,
    systemPrompt: 'Use a tool whenever it can provide a more accurate answer than guessing.',
    // Tool selection and search middleware can be added here later.
    middleware: [],
  });
}
