# Project Decisions

- Treat `credit_wallets.balance` as funded credits and `daily_balance` as non-transferable daily allowance; keep balance changes atomic in trusted wallet operations to prevent resets or invalid transfers from removing funds.
