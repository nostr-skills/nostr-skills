# nostrskills

LLM skills for the Nostr ecosystem. Grounded in working code, not theory.

## Skills

| Skill | Description |
|-------|-------------|
| [skills/protocol.md](skills/protocol.md) | Nostr Protocol — events, schnorr signatures, kinds, tags (NIP-01) |
| [skills/relays.md](skills/relays.md) | Relays — WebSocket wire protocol, filters, the outbox model (NIP-65) |
| [skills/did-nostr.md](skills/did-nostr.md) | did:nostr — W3C DIDs from Nostr keys |
| [skills/nip98.md](skills/nip98.md) | NIP-98 — stateless HTTP auth with a signed event |
| [skills/nostr-social.md](skills/nostr-social.md) | Nostr Social — identity directory and did:nostr resolution |
| [skills/nostr-finance.md](skills/nostr-finance.md) | Nostr Finance — native Bitcoin payments, zaps, NWC |

## Install

```
npm install nostrskills
```

## Usage

Point your AI coding assistant at the skill files, or copy them into your project's context.

```js
const skills = require('nostrskills')
skills.protocol   // → contents of skills/protocol.md
```

## License

AGPL-3.0-only
