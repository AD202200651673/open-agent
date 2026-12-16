import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    testTimeout: 30000,
    exclude: ["dist/**", "node_modules/**"],
    env: {
      NODE_ENV: "test",
      PORT: "3000",
      MONGO_URI: "mongodb://127.0.0.1:27017/open-agent-test",
      JWT_ACCESS_SECRET: "test-access-secret-at-least-32-characters",
      JWT_REFRESH_SECRET: "test-refresh-secret-at-least-32-characters",
    },
  },
});
