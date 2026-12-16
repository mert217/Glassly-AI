# Accounts-only cutover

The production deploy reads the selected D1 binding from encrypted Cloudflare build configuration. The new binding contains the verified account snapshot only. Chat history, old sessions, integrations and API keys are not migrated. Keep the previous database available for rollback until production checks are complete. Do not commit data, credentials or database identifiers.
