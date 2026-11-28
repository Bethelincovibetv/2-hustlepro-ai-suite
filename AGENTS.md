# Project Decisions

- Treat `credit_wallets.balance` as funded credits and `daily_balance` as non-transferable daily allowance; keep balance changes atomic in trusted wallet operations to prevent resets or invalid transfers from removing funds.

- Keep backend configuration checks in `src/lib/backendConfig.ts`; the generated client exports only the managed client and must not be customized or overridden from the sign-in page.
- Run the Lovable preview with Vite on port 8080; runtime backend work belongs in Cloud functions rather than a persistent local server.
- Route JSON AI requests through `invokeAIFunction` in `src/lib/ai.ts`; preserve the AI SDK UI stream contract for Executive chat.
- Use database auth lifecycle triggers for profile, wallet, and verified bootstrap-admin setup; never assign privileged roles from client signup.
