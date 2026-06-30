# Nostr Finance — Native Bitcoin Payments on Nostr

One cryptographic identity for communication *and* value. Nostr and Bitcoin Taproot both use secp256k1 with x-only public keys — so a Nostr key can directly control Bitcoin. No bridges, no wrapping, just native Bitcoin.

Reference: https://nostrfinance.com

## The Core Insight

A Nostr identity (`pubkey`) and a Bitcoin Taproot output key are the **same kind of key** — a 32-byte x-only secp256k1 point. That means the key you use to sign notes can also receive on-chain Bitcoin via Pay-to-Taproot (P2TR), with no custodian or token wrapper in between.

```
Nostr pubkey (x-only secp256k1)  ─┬─►  signs events  (NIP-01)
                                  └─►  P2TR address   (native Bitcoin)
```

## Building Blocks

| Layer | NIP / spec | Role |
|-------|-----------|------|
| Wallet Connect | **NIP-47** | App ↔ wallet RPC for payments and balances |
| Lightning Zaps | **NIP-57** | Content-tied micropayments with cryptographic receipts |
| Zap Goals | **NIP-75** | Crowdfunding targets with progress |
| Marketplace | **NIP-15** | Decentralized listings, orders, checkout |
| Identity | **did:nostr** | W3C-compliant identity verification |
| Settlement | secp256k1 · Schnorr · P2TR | On-chain Bitcoin, natively |

## Zaps (NIP-57)

A zap ties a Lightning payment to a specific note or profile and leaves a verifiable on-Nostr receipt.

1. Client builds a **zap request** (`kind 9734`) tagging the recipient (`p`), optional event (`e`), `amount` (millisats), and the recipient's `relays`.
2. The request goes to the recipient's LNURL-pay callback; the wallet returns a Lightning invoice.
3. Payer pays the invoice.
4. The recipient's LNURL server publishes a **zap receipt** (`kind 9735`) referencing the request — public, verifiable proof of payment.

```json
{
  "kind": 9734,
  "tags": [
    ["p", "<recipient-pubkey>"],
    ["e", "<note-id>"],
    ["amount", "21000"],
    ["relays", "wss://relay.damus.io", "wss://nos.lol"]
  ],
  "content": "⚡ great post"
}
```

## Wallet Connect (NIP-47)

NWC lets an app request payments from a remote wallet over Nostr itself — encrypted `kind 23194/23195` request/response events against a wallet-service pubkey. The app never holds keys to the funds; it holds a connection secret scoped to permissions and budget.

```
nostr+walletconnect://<wallet-pubkey>?relay=wss://…&secret=<hex>
```

## Zap Goals (NIP-75)

A `kind 9041` goal event names a target amount; zaps referencing it count toward the total, giving trustless, public crowdfunding with live progress — no platform in the middle.

## Identity → Value

Because **did:nostr** resolves a key to a verifiable identity and **NIP-98** lets that key authorize HTTP requests, a single keypair carries identity, authorization, and settlement. Web Ledgers and Blocktrails build financial infrastructure on top of that unified key.

See the **did:nostr** and **NIP-98** skills for the identity and auth halves of this stack.
