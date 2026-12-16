import type { StructuredToolInterface } from '@langchain/core/tools';
import * as registeredTools from '../tools/index.tools.js';

/** Validates registry names, descriptions, and uniqueness before the agent starts. */
export function validateTools(tools: readonly StructuredToolInterface[]): StructuredToolInterface[] {
  const seen = new Set<string>();
  for (const registeredTool of tools) {
    if (!/^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(registeredTool.name) || registeredTool.name.length > 64) {
      throw new Error(`Tool name "${registeredTool.name}" must be snake_case and at most 64 characters`);
    }
    if (registeredTool.description.length < 20) {
      throw new Error(`Tool "${registeredTool.name}" must have a description of at least 20 characters`);
    }
    if (seen.has(registeredTool.name)) {
      throw new Error(`Duplicate tool name "${registeredTool.name}"`);
    }
    seen.add(registeredTool.name);
  }
  return [...tools];
}

/** The validated tools explicitly registered in index.tools.ts. */
export const tools = validateTools(Object.values(registeredTools));
