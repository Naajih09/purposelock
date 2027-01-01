# PurposeLock — Stellar Hacks: Full Orbit submission draft (DO NOT SUBMIT without Naajih approval)

**Tagline:** Money that can only go where it was promised.

**Problem:** In Nigeria, money sent home for school fees, stock or rent often gets diverted — not always from bad intent, but because nothing enforces the purpose. Group contributions for family projects run on trust and screenshots.

**Solution:** PurposeLock creates a dedicated Stellar account per purpose, set to 2-of-2 multisig (creator + trusted releaser, master key disabled). Contributors chip in with real testnet payments anyone can verify. Evidence checkpoints (invoice/admission references) are hashed on-chain co-signed. Release merges the full balance to the named destination; before release, contributors can be refunded proportionally. One person alone can do neither — Stellar enforces it.

**Distinct from similar entries:** protocol-enforced 2-of-2 (not an app-level promise), refund-first design, evidence checkpoints before release, WhatsApp-native lock links, Nigerian family/SME use cases.

**Proof (testnet):** create `56416ce0…`, multisig `612e31b6…`, chip-ins `753f1502…` / `bf7ebe82…`, single-signer release rejected `tx_bad_auth`, co-signed release `ac14226d…` (full hashes in README).

**Honest limits:** testnet only, demo keys in browser, both signers in one browser for judging; production needs separate-device co-signing + licensed partner. No real money.

**Needs before submit:** public repo URL, live Vercel URL, confirm deadline extension on DoraHacks (official cached page: Dec 29 2026; secondary source: extended to Jan 1 2027 17:00 UTC / 18:00 WAT), Naajih approval. Note Verifi already submitted to Full Orbit — check multiple-entry rules before submitting a second project.
