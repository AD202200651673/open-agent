---
applyTo: "server/src/tools/**"
---

# Adding a tool

1. Add one camelCase file in `server/src/tools/`. Default-export `tool()` from `langchain`.
2. Add one alphabetized line to `index.tools.ts`. The export name must match the file name.
3. Use a unique `snake_case` tool name with at most 64 characters.
4. Write a description of at least 20 characters explaining what the tool does and when to use it.
5. Define `schema` with `z.object`. Add `.describe()` and an example to every field.
6. Return a short string containing only what the model needs, not a raw API response.
7. Throw `Error` with a clear message on failure. Do not catch and hide errors.
8. For network calls, use `fetch` with `AbortSignal.timeout(10_000)` and check `res.ok`.
9. Prefer APIs without keys. Read a required key from `process.env` inside the tool, throw clearly if it is missing, and add an empty entry to `.env.example`. The server must start without the optional key.
10. Add `<fileName>.test.ts` beside the tool. Call `.invoke()` and mock `fetch`.
11. Do not edit other files, add dependencies unless the issue allows them, write to disk, run shell commands from a tool, or call an LLM inside a tool.
