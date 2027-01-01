# PurposeLock 🔒

**Money that can only go where it was promised.**

Purpose-locked group money on **Stellar testnet** (valueless test XLM, no real money). Family and friends chip into a lock for one named purpose — school fees, supplier stock, rent, a family project. The lock is a dedicated Stellar account set to **2-of-2 multisig** (creator + trusted releaser) with the master key disabled, so neither side can move the money alone.

## What is different

- **2-of-2 by protocol, not by promise** — release/refund transactions need both signatures; Stellar itself enforces it.
- **Refund-first** — before release, every contributor can be paid back proportionally in one co-signed transaction.
- **Evidence checkpoints** — invoice/admission-letter references are SHA-256 hashed and written on-chain (co-signed `manageData`) before money moves.
- **Release by account merge** — the full balance, including reserve, goes to the named destination and the lock closes. Nothing is left behind.
- **WhatsApp-native sharing** — lock links carry only public data, built for how Nigerian families actually organise money.

## How to run

```bash
npm install
npm run dev     # local demo
npm test        # logic tests
npm run build   # production build
```

No environment variables, no secrets, no backend. Wallets are generated in the browser and funded by Friendbot; locks/contributions are read live from Horizon testnet.

## Flow

1. Create wallets (creator / releaser / contributor / destination) — Friendbot-funded testnet keys in your browser.
2. Create a lock → dedicated account + `manageData` purpose + 2-of-2 multisig, master weight 0.
3. Chip in → real testnet payment to the lock; contributors list is read from Horizon payments.
4. Add evidence checkpoint → co-signed on-chain hash.
5. Co-sign release (account merge to destination) **or** refund contributors proportionally.

## Honest limits

- Testnet only. Demo wallet secrets live in browser localStorage — never use for real funds.
- In this demo one browser holds both signer keys so a judge can complete the flow; in production creator and releaser hold keys on separate devices and co-sign remotely (e.g. via SEP-7 / wallet connect).
- A real-money version needs a licensed partner, KYC and audited custody. PurposeLock does not hold naira.
- Built for Stellar Hacks: Full Orbit. MIT licence.

By NaajihBiz · [Biyani](https://biyani.com.ng) · [NaajihBiz early access](https://naajihplatform-user-web-3y9z.vercel.app/)

## Testnet proof (verified 2027-01-01)

End-to-end run against Horizon testnet: lock created, 2-of-2 set, two contributions, single-signer release rejected (`tx_bad_auth`), co-signed release merged the full balance to the destination.

- Create lock: `56416ce0b24168458a77560784192ec91f74102c73e8cf2b24b7807108ad59bf`
- 2-of-2 multisig: `612e31b6baa9074988c248b1278aa77f42a0e62da240db595abcb3b2457492b3`
- Chip-in 25: `753f15025702d8119b424b13dcd6b93dc7436f5354dadbe29d4a38bb2a899128`
- Chip-in 15: `bf7ebe82b74fdd31d293ebf8563f8c8b5ada6c13b0b5c4031fe9cf2d9fb29e46`
- Co-signed release: `ac14226df418eb80eac935ed9e6e8b3d8747abe5fb0e47e44485e38e747f1969`
