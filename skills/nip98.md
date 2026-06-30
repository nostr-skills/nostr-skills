# NIP-98 — HTTP Auth with Nostr

Authenticate HTTP requests by signing a Nostr event instead of holding a session, cookie, or bearer token. The same key that is your `did:nostr` identity authorizes the request — self-contained, stateless, replay-resistant.

Reference: https://nip98.com

## What It Does

The client builds a short-lived signed event bound to one specific request (URL + method), base64-encodes it, and sends it in the `Authorization` header. The server verifies the signature and the bindings. No challenge-response round trip, no server-side session.

## The Event

`kind 27235` (ephemeral — relays don't store it; it travels in the HTTP header, not over relays):

```json
{
  "kind": 27235,
  "created_at": 1700000000,
  "tags": [
    ["u", "https://api.example.com/upload"],
    ["method", "POST"],
    ["payload", "<sha256 hex of request body>"]
  ],
  "content": "",
  "pubkey": "<hex>",
  "id": "<hex>",
  "sig": "<hex>"
}
```

| Tag | Required | Value |
|-----|:--------:|-------|
| `u` | ✓ | Absolute target URL |
| `method` | ✓ | HTTP method — `GET`, `POST`, `PUT`, … |
| `payload` | optional | Lowercase hex sha256 of the request body |

## Authorization Header

```
Authorization: Nostr <base64(JSON of the signed event)>
```

The scheme is literally `Nostr`, a space, then the base64 of the event's JSON.

## Server Validation

The server must check all of:

1. **Kind** is `27235`.
2. **Signature** is valid for `pubkey` over `id`.
3. **`u`** matches the requested URL.
4. **`method`** matches the request's HTTP verb.
5. **`created_at`** is within a short window (≈ 60 seconds) of now — this is the replay defense.
6. If a body is present, **`payload`** equals its sha256.

The URL + method binding stops a captured token from being replayed against a different endpoint; the timestamp window stops replay against the same one.

## Client

```js
import { nip98 } from 'nostr-tools'

const token = await nip98.getToken(
  'https://api.example.com/upload',  // url
  'POST',                            // method
  e => finalizeEvent(e, secretKey),  // sign
  true                               // include payload hash
  /* , payload */
)

await fetch('https://api.example.com/upload', {
  method: 'POST',
  headers: { Authorization: token },   // already "Nostr <base64…>"
  body
})
```

## Server

```js
import { nip98 } from 'nostr-tools'

const ok = await nip98.validateToken(authHeader, url, method)
if (!ok) return new Response('Unauthorized', { status: 401 })
// authHeader === request.headers.get('authorization')
```

For the broader identity model this auth plugs into, see the **did:nostr** skill — the resolver key and the signing key are one and the same.
