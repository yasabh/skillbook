# Go desktop apps

Load when the project is a Go desktop app (Wails, Fyne, a webview, or a CLI that
installs or runs with admin rights).

## Server and network

- MUST pin TLS trust for the app's own server to a CA embedded in the binary,
  never the system store: a corporate proxy or a planted root then cannot read it.
- MUST check everything the server sends before using it (routes, addresses,
  sizes, URLs) against a client-side limit; a compromised server must not be able
  to steer the machine.
- Settings that widen access (route all traffic, open a port) come only from the
  user's click, never from a server reply.

## Secrets on the machine

- MUST keep keys and tokens in the OS store (Windows Credential Manager / DPAPI,
  macOS Keychain), never in a plain file or the app's config.
- NEVER save the password; logs hold errors only, never a password, code or key.

## Webview front end

- SHOULD set a strict CSP (`default-src 'none'`, `script-src 'self'`); no remote
  scripts or fonts; bound methods are the only way out, so each one checks its input.

## Running with privileges

- A part that runs as root/admin MUST: run no shell, use fixed argument lists,
  re-check its input itself (never trust the unprivileged app), and touch only
  paths it owns.
- Anything changed outside the app (routes, DNS rules, firewall) MUST be undone
  on close AND again at the next start, so a crash leaves nothing behind.

## Release

- Sign the binaries; dependency updates go through `govulncheck` (pinned) before
  commit; CI actions pinned by commit SHA.
- Auto-update: manifest (version, URL, SHA-256) only from the app's own server
  over the pinned CA; MUST verify hash + own signature before running, else
  delete and keep the current version. macOS without Developer ID: link only.
