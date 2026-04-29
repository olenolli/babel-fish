# My Babel Fish App

A mobile-first, offline-capable web app that translates between two languages in real time — you speak or type in either language and it responds in the other. Named after the Babel fish from Douglas Adams's *The Hitchhiker's Guide to the Galaxy*: a creature you put in your ear that instantly translates any language. This app does the same, just without the leech.

## Features

- **Auto-detect**: no need to say which language you're speaking — the app detects it and translates to the other.
- **Voice in / voice out**: hold the mic button to dictate; the translation is spoken aloud (toggle-able).
- **Text fallback**: type instead of speaking at any time.
- **Your API key, your cost**: uses your own Anthropic API key; no backend server required beyond the Anthropic API.
- **Budget cap**: set a monthly USD limit; the app warns at 80% and blocks at 100%.
- **PWA**: installable to your home screen, offline shell cached.

## Supported Languages

| Language | Code | Voice input | Voice output |
|---|---|---|---|
| English | `en` | yes | yes |
| Finnish | `fi` | yes (Chromium); partial iOS | yes |
| German | `de` | yes | yes |
| Brazilian Portuguese | `pt` | yes | yes |
| Estonian | `et` | **text only** | partial |

Estonian speech recognition is not supported by the Web Speech API on any major browser. When Estonian is selected, the mic button is hidden and text input is the only entry mode.

## Getting Started

Requires Node 20+ and pnpm 9+.

```bash
pnpm install
pnpm dev
```

For microphone and PWA service worker to work on a mobile device over LAN, you need HTTPS. Generate a local certificate with [mkcert](https://github.com/FiloSottile/mkcert):

```bash
mkcert -install
mkdir dev-cert
mkcert -cert-file dev-cert/cert.pem -key-file dev-cert/key.pem localhost 192.168.x.x
pnpm dev --host
```

Vite picks up `dev-cert/cert.pem` and `dev-cert/key.pem` automatically (configured in `vite.config.ts`).

## Configuration

Open the settings sheet (⚙ icon) to:

- Paste your Anthropic API key (stored in `localStorage` only — see security note below).
- Select the two languages.
- Choose the Claude model.
- Set a monthly budget cap in USD.
- Toggle text-to-speech output.

## Security: API Key Storage

Your API key is stored in your browser's `localStorage` — it never leaves your device except in requests sent directly to `api.anthropic.com`. Implications:

- **Risk**: a persistent XSS vulnerability or a compromised npm dependency in a future version could read `localStorage` and exfiltrate the key.
- **Mitigations**: strict Content Security Policy (no inline scripts, `connect-src` limited to `api.anthropic.com`), no third-party scripts or CDN, pinned dependencies, and a user-set budget cap that limits the blast radius.
- **If you need stronger guarantees**: run your own proxy that holds the key server-side — that is out of MVP scope but the architecture supports it (swap `client.ts`).

## Running Tests

```bash
pnpm test          # watch mode
pnpm test --run    # single pass (used in CI)
pnpm typecheck     # vue-tsc type check
pnpm lint          # ESLint + Prettier check
```

## Building

```bash
pnpm build   # outputs to dist/; includes PWA service worker
pnpm preview # serve dist/ locally
```

## Architecture

See `AGENTS.md` for module layout and key design decisions. See `agent/plan-v1.md` for the full implementation plan.

## License

MIT
