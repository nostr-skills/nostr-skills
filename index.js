const { readFileSync } = require('fs')
const { join } = require('path')

const skillsDir = join(__dirname, 'skills')

module.exports = {
  protocol: readFileSync(join(skillsDir, 'protocol.md'), 'utf8'),
  relays: readFileSync(join(skillsDir, 'relays.md'), 'utf8'),
  didNostr: readFileSync(join(skillsDir, 'did-nostr.md'), 'utf8'),
  nip98: readFileSync(join(skillsDir, 'nip98.md'), 'utf8'),
  nostrSocial: readFileSync(join(skillsDir, 'nostr-social.md'), 'utf8'),
  nostrFinance: readFileSync(join(skillsDir, 'nostr-finance.md'), 'utf8')
}
