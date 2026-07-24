# Security Policy

## Supported versions

The current public preview, `0.0.1`, receives security fixes. Older preview snapshots are not supported.

## Reporting a vulnerability

Please use GitHub's private vulnerability reporting for this repository. Do not open a public issue containing an exploit, access token, CDP WebSocket URL, private conversation, local path, or unredacted log.

Include the affected version, macOS and Codex Desktop versions, reproduction steps, impact, and the smallest possible redacted proof of concept.

## Security boundary

Codex Theme Studio binds its web server to `127.0.0.1`, authenticates API requests with a random per-launch token, validates theme data against a whitelist, and does not expose arbitrary JavaScript, CSS, shell, path, or CDP evaluation APIs.

CDP still increases the attack surface for other processes running as the same local user. Run the Helper only while using themes and launch Codex normally when a managed debugging session is not needed.

See [docs/SECURITY.md](docs/SECURITY.md) for the complete threat model.
