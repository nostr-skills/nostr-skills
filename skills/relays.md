# Nostr Relays — WebSocket Wire Protocol and the Outbox Model

Talk to relays directly. Relays are dumb WebSocket servers that store and forward events. The entire protocol is a handful of JSON array messages — you can speak it with a raw socket.

## Connect

A relay is a `wss://` WebSocket endpoint. Messages in both directions are JSON arrays whose first element is the message type.

```
wss://relay.damus.io
wss://nos.lol
wss://relay.primal.net
```

## Client → Relay

| Message | Purpose |
|---------|---------|
| `["EVENT", <event>]` | Publish a signed event |
| `["REQ", <sub-id>, <filter>, …]` | Open a subscription with one or more filters |
| `["CLOSE", <sub-id>]` | Cancel a subscription |
| `["AUTH", <event>]` | Authenticate (NIP-42) |
| `["COUNT", <sub-id>, <filter>]` | Ask for a count (NIP-45) |

## Relay → Client

| Message | Meaning |
|---------|---------|
| `["EVENT", <sub-id>, <event>]` | A stored/live event matching your subscription |
| `["OK", <event-id>, <bool>, <msg>]` | Result of your EVENT publish |
| `["EOSE", <sub-id>]` | End of stored events — live tail begins |
| `["CLOSED", <sub-id>, <msg>]` | Relay terminated your subscription |
| `["NOTICE", <msg>]` | Human-readable relay message |
| `["AUTH", <challenge>]` | Relay requests authentication (NIP-42) |

The `OK` message tells you whether a publish succeeded. The `<msg>` carries a machine-readable prefix on failure: `duplicate:`, `pow:`, `blocked:`, `rate-limited:`, `invalid:`, `error:`, `auth-required:`, `restricted:`.

## Filters

A `REQ` carries one or more filter objects. A relay returns events matching **any** filter; within a filter, every condition must match (AND), and array conditions match **any** value (OR).

```json
{
  "ids": ["<event-id>", "…"],
  "authors": ["<pubkey>", "…"],
  "kinds": [1, 7],
  "#e": ["<event-id>"],
  "#p": ["<pubkey>"],
  "since": 1700000000,
  "until": 1700100000,
  "limit": 50
}
```

`#e`, `#p`, `#<letter>` filter on indexable single-letter tags. `since`/`until` are inclusive unix-second bounds. `limit` caps the stored events returned before `EOSE`.

## Raw session

```
→ ["REQ","sub1",{"kinds":[1],"limit":2}]
← ["EVENT","sub1",{…}]
← ["EVENT","sub1",{…}]
← ["EOSE","sub1"]
→ ["EVENT",{"id":"…","kind":1,…}]
← ["OK","<id>",true,""]
→ ["CLOSE","sub1"]
```

## With nostr-tools

`SimplePool` manages many relay connections and dedupes events across them:

```js
import { SimplePool } from 'nostr-tools/pool'

const pool = new SimplePool()
const relays = ['wss://relay.damus.io', 'wss://nos.lol']

const sub = pool.subscribeMany(
  relays,
  [{ kinds: [1], limit: 20 }],
  {
    onevent(ev) { console.log(ev.pubkey, ev.content) },
    oneose()    { console.log('caught up — now live') }
  }
)

// publish to all
await Promise.any(pool.publish(relays, signedEvent))

sub.close()
pool.close(relays)
```

## NIP-65 — The Outbox Model

There is no global relay. To find someone's notes reliably, read their **relay list** (`kind 10002`) and query the relays *they* write to. This is the outbox (a.k.a. gossip) model and it's how you scale beyond a hardcoded relay set.

```json
{
  "kind": 10002,
  "tags": [
    ["r", "wss://relay.damus.io"],
    ["r", "wss://nos.lol", "write"],
    ["r", "wss://inbox.example.com", "read"]
  ],
  "content": ""
}
```

An `r` tag with no marker means read **and** write. To reach a user, publish `p`-tagged events to their **read** relays; to fetch their notes, query their **write** relays.

```js
const list = await pool.get(bootstrapRelays, { kinds: [10002], authors: [pubkey] })
const writeRelays = list.tags
  .filter(t => t[0] === 'r' && (t[2] === undefined || t[2] === 'write'))
  .map(t => t[1])
```

## NIP-42 — Relay Auth

Some relays gate reads or writes behind authentication. On connect (or on demand) the relay sends `["AUTH", "<challenge>"]`. You reply with a signed `kind 22242` event whose tags include the `relay` URL and the `challenge`:

```js
import { finalizeEvent } from 'nostr-tools/pure'

const auth = finalizeEvent({
  kind: 22242,
  created_at: Math.floor(Date.now() / 1000),
  tags: [['relay', 'wss://relay.example.com'], ['challenge', challenge]],
  content: ''
}, sk)
// → ["AUTH", auth]
```

For authenticating to *HTTP* services with the same key, see the NIP-98 skill.
