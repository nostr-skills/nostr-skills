# did:nostr — W3C DIDs from Nostr Keys

Turn any Nostr public key into a resolvable W3C Decentralized Identifier. One secp256k1 keypair becomes a portable, standards-compliant identity that works across the DID ecosystem — and signs HTTP requests via NIP-98.

Reference: https://did-nostr.com

## The DID

```
did:nostr:124c0fa99407182ece5a24fad9b7f6674902fc422843d3128d38a0afbee0fdd2
```

The identifier is the **64-character lowercase hex** public key. `npub` (bech32) is display-only — the DID itself is always hex.

## Resolution Tiers

A resolver works in three deterministic stages, each enriching the last:

| Tier | Source | Network |
|------|--------|---------|
| **Minimal** | The public key alone | None — fully offline |
| **HTTP** | `https://<domain>/.well-known/did/nostr/<pubkey>.json` | One cacheable fetch |
| **Enhanced** | Nostr relays (`kind 0`, `kind 3`) | Relay queries |

A resolver **MUST** produce a valid DID document from the key alone, with no network. The HTTP and relay tiers only add data — they never change the core identity.

## Minimal DID Document

Derivable offline from the key:

```json
{
  "@context": [
    "https://www.w3.org/ns/cid/v1",
    "https://w3id.org/nostr/context"
  ],
  "id": "did:nostr:124c0fa9…bee0fdd2",
  "type": "DIDNostr",
  "verificationMethod": [{
    "id": "did:nostr:124c0fa9…bee0fdd2#key1",
    "type": "Multikey",
    "controller": "did:nostr:124c0fa9…bee0fdd2",
    "publicKeyMultibase": "fe70102124c0fa9…bee0fdd2"
  }],
  "authentication": ["#key1"],
  "assertionMethod": ["#key1"]
}
```

## Multikey Encoding

`publicKeyMultibase` encodes the key as a Multikey under *Controlled Identifiers v1.0*:

```
f       multibase prefix — base16 (hex)
e701    secp256k1 multicodec
<parity byte>
<64-char hex public key>
```

So `f` + `e701` + parity + the hex key. The key sits in both `authentication` and `assertionMethod`, so it can prove identity and make signed assertions.

## Enhanced Document

The relay tier fills in social and service data from the user's events:

| Field | Source |
|-------|--------|
| `profile` | `kind 0` metadata event |
| `follows` | `kind 3` follow list |
| `service` | Relay endpoints (NIP-65 relay list) |
| `alsoKnownAs` | Links to WebID, ActivityPub, Bluesky, other DIDs |

`alsoKnownAs` is how a Nostr identity bridges to the wider identity web without bridges or wrapping — one key, many namespaces.

## Auth Shares the Keypair

Resolution and authentication use the **same key**. Once you have a `did:nostr`, that key signs HTTP requests via **NIP-98** (see that skill) — so identity resolution and request authorization never diverge.

## Standards

Built on **W3C DID Core** and **Controlled Identifiers v1.0**, developed in the Nostr Community Group. Because the document is a standard DID document, any DID-aware verifier, wallet, or agent can consume a Nostr identity with no Nostr-specific code.
