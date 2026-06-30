# Nostr Protocol — Events, Signatures, and Kinds

Build on Nostr using NIP-01, the base protocol. Everything is a signed JSON event broadcast to relays over WebSocket. No accounts, no servers you own — just keypairs and events.

## The Event

Every piece of data in Nostr is an event. There is exactly one object shape:

```json
{
  "id": "<32-byte lowercase hex sha256 of the serialized event>",
  "pubkey": "<32-byte lowercase hex public key>",
  "created_at": 1700000000,
  "kind": 1,
  "tags": [["e", "<event-id>"], ["p", "<pubkey>"]],
  "content": "hello nostr",
  "sig": "<64-byte lowercase hex schnorr signature of id>"
}
```

| Field | Type | Meaning |
|-------|------|---------|
| `id` | hex | sha256 of the serialized event (see below) |
| `pubkey` | hex | Author's x-only secp256k1 public key |
| `created_at` | unix seconds | Claimed creation time |
| `kind` | integer | What the event means (see kinds) |
| `tags` | array of arrays | Structured references and metadata |
| `content` | string | Free-form payload, meaning depends on `kind` |
| `sig` | hex | Schnorr signature of `id` over secp256k1 |

## Computing the ID

The `id` is the sha256 of the UTF-8 JSON serialization of this array — **no whitespace, exact field order**:

```
[0, pubkey, created_at, kind, tags, content]
```

```js
import { getEventHash, finalizeEvent, verifyEvent } from 'nostr-tools/pure'

const event = finalizeEvent({
  kind: 1,
  created_at: Math.floor(Date.now() / 1000),
  tags: [],
  content: 'hello nostr'
}, secretKey)        // computes id + schnorr sig

verifyEvent(event)   // → true
```

Strings must be escaped per JSON, with these and only these escapes: `\n \" \\ \r \t \b \f`. Anything else stays literal. Get this wrong and every relay rejects your `id`.

## Signatures

`sig` is a BIP-340 Schnorr signature over the 32-byte `id`, using the secp256k1 curve. Public keys are **x-only** (32 bytes) — the same key format Bitcoin Taproot uses, which is what lets one key serve identity *and* value (see the Nostr Finance skill).

## Kinds

The `kind` integer determines meaning and storage behavior:

| Range | Class | Relay behavior |
|-------|-------|----------------|
| `0`, `3`, `10000`–`19999` | Replaceable | Only the newest per `(pubkey, kind)` is kept |
| `1`–`9999` | Regular | All stored |
| `20000`–`29999` | Ephemeral | Relayed, not stored |
| `30000`–`39999` | Addressable | Newest per `(pubkey, kind, d-tag)` kept |

Common kinds:

| Kind | Purpose | NIP |
|------|---------|-----|
| `0` | Profile metadata (JSON in content) | 01 |
| `1` | Short text note | 01 |
| `3` | Follow list | 02 |
| `5` | Deletion request | 09 |
| `7` | Reaction | 25 |
| `10002` | Relay list (outbox model) | 65 |
| `27235` | HTTP Auth (see NIP-98 skill) | 98 |
| `9734` / `9735` | Zap request / receipt | 57 |

## Kind 0 — Profile

`content` is a JSON string:

```json
{"name":"alice","about":"building on nostr","picture":"https://…/a.png","nip05":"alice@example.com"}
```

## Tags

Tags are arrays of strings; the first element is the tag name. Single-letter tags are indexable by relays (queryable via filters).

| Tag | Points to | Example |
|-----|-----------|---------|
| `e` | An event id | `["e", "<id>", "<relay-hint>", "root"]` |
| `p` | A pubkey | `["p", "<pubkey>", "<relay-hint>"]` |
| `a` | An addressable event | `["a", "30023:<pubkey>:<d>"]` |
| `d` | Identifier for addressable events | `["d", "my-article"]` |
| `t` | Hashtag | `["t", "nostr"]` |

## Identity

A user *is* their keypair. The secret key (`nsec` in display form) signs; the public key (`npub` in display form) identifies. There is no registration. See the did:nostr skill to turn a pubkey into a resolvable W3C DID.

## Minimal end-to-end

```js
import { generateSecretKey, getPublicKey, finalizeEvent } from 'nostr-tools/pure'
import { Relay } from 'nostr-tools/relay'

const sk = generateSecretKey()
const pk = getPublicKey(sk)

const note = finalizeEvent(
  { kind: 1, created_at: Math.floor(Date.now() / 1000), tags: [], content: 'gm' },
  sk
)

const relay = await Relay.connect('wss://relay.damus.io')
await relay.publish(note)
relay.close()
```

See the Relays skill for subscriptions, filters, and the outbox model.
