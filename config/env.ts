// Typed access to process.env. Add every new env var here as the app
// introduces one, so there's a single place to see what's configurable.
export const env = {
  LOCATIONIQ_API_KEY: process.env.LOCATIONIQ_API_KEY,
} as const;
