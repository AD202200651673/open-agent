import { ChatOpenAI } from '@langchain/openai';
import { config } from '../config/env.js';

/** Provides the Cohere chat-completions model through its OpenAI-compatible endpoint. */
export class LlmService {
  /** Creates a configured Cohere chat model without making a network request. */
  getChatModel(): ChatOpenAI {
    if (!config.cohereApiKey) {
      throw new Error('COHERE_API_KEY is required to use the assistant');
    }
    return new ChatOpenAI({
      model: 'command-a-plus-05-2026',
      apiKey: config.cohereApiKey,
      temperature: 0,
      useResponsesApi: false,
      configuration: { baseURL: 'https://api.cohere.ai/compatibility/v1' },
    });
  }
}

/** Shared LLM provider adapter. */
export const llmService = new LlmService();
