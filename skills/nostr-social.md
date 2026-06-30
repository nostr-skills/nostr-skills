# Nostr Social — Identity Directory and DID Resolution

The discovery layer for `did:nostr`. nostr.social indexes Nostr identities, maps their follow graphs, and serves verifiable DID documents over plain HTTP — the resolvable, cacheable front end to keys that otherwise only live on relays.

Reference: https://nostr.social

## What It Is

nostr.social is a **directory service**, not a relay or client. It continuously indexes the Nostr network and exposes each identity as:

- a **profile listing** (from `kind 0` metadata),
- a **follow graph** (from `kind 3` follow lists),
- a **verifiable DID document** resolvable over HTTP.

This is the HTTP resolution tier described in the **did:nostr** skill, operated as a live, cacheable service.

## DID Resolution Endpoint

Resolve any key to its DID document with a single GET — no relay connection, no Nostr client:

```
GET https://nostr.social/.well-known/did/nostr/<pubkey>.json
```

`<pubkey>` is the 64-character lowercase hex public key (the `did:nostr` identifier — `npub` is display-only).

```js
const pubkey = '124c0fa99407182ece5a24fad9b7f6674902fc422843d3128d38a0afbee0fdd2'
const res = await fetch(`https://nostr.social/.well-known/did/nostr/${pubkey}.json`)
const didDoc = await res.json()
// → standard DID document: verificationMethod, authentication,
//   service (relays), profile, follows, alsoKnownAs
```

Because the response is a standard W3C DID document, any DID-aware verifier, wallet, or agent consumes it with no Nostr-specific code. The minimal document is derivable offline from the key alone; nostr.social enriches it with relay-sourced `profile`, `follows`, and `service` data.

## What's in the Enriched Document

| Field | Source | Use |
|-------|--------|-----|
| `verificationMethod` | The key (Multikey) | Verify signatures |
| `profile` | `kind 0` metadata | Display name, picture, about, NIP-05 |
| `follows` | `kind 3` follow list | Social graph edges |
| `service` | NIP-65 relay list | Where to reach the identity on Nostr |
| `alsoKnownAs` | Linked identities | Bridges to WebID, Solid pods, other DIDs |

## Pod Linking

`alsoKnownAs` is where a Nostr identity links out to other namespaces — including **Solid pods** (WebID). One `did:nostr` key can therefore advertise a pod, an ActivityPub actor, or a Bluesky handle, and a resolver following nostr.social can walk those links. (See the SolidOS / Solid Protocol skills in the companion `solidskills` collection.)

## Authentication

Resolution and auth share one keypair: the key nostr.social resolves is the same key that signs **NIP-98** HTTP requests. So a service can resolve an identity's DID document *and* verify a request from that identity using the same public key, with no extra registration. See the **NIP-98** and **did:nostr** skills.

## Infrastructure

nostr.social is built on **Beacon**, a decentralized server framework. The directory model — index the open network, expose verifiable documents over cacheable HTTP — is what turns ephemeral relay data into a stable, linkable identity layer.
