# Glassly app deployment

Cloudflare deploys the existing `glassly-app` Worker from this folder via `node scripts/deploy-live.mjs`. Deployments keep existing Worker variables, secrets and the existing D1 database. Set `GLASSLY_D1_DATABASE_ID` only as an encrypted Cloudflare build variable; never commit its value. A missing binding prevents deployment. Run `node --test tests/*.test.js` before changes.
