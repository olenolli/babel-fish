# AGENTS.md — My Babel Fish App

Guidance for coding agents working on this repository. Read before touching any code.

## Implementation Rules (from spec)

- **Use karpathy-guidelines skill** at every implementation step (see `~/.claude/skills/karpathy-guidelines/`).
- **TDD**: write failing tests first, then implement minimum to pass.
- **Plan versioning**: save each plan iteration to `agent/plan-vN.md` with incrementing N.
- **Generate README.md** (human-readable) and keep it current.
- **Keep this file (AGENTS.md)** updated as the project evolves.
- **Commit and PR messages** must describe the *why*, not the *what*. Ask the user to elaborate or confirm if the why is unclear.
- **Split PRs into rebased commits by category**:
  - `docs:` — documentation
  - `infra:` — CI and infrastructure
  - `module — <name>:` — one commit per functional module
  - `agent:` — context files, skills, plans
- **System prompts** that guide LLM calls live in their own module: `src/modules/prompts/`.

## Karpathy Guidelines Summary

1. **Think before coding** — state assumptions, surface tradeoffs, ask when uncertain.
2. **Simplicity first** — minimum code that solves the problem; no speculative abstractions.
3. **Surgical changes** — touch only what you must; match existing style.
4. **Goal-driven execution** — transform tasks into verifiable goals; write the test first.

Full guidelines: `~/.claude/skills/karpathy-guidelines/karpathy-guidelines.md`

## Tech Stack

- Vue 3 + `<script setup>` + Composition API, TypeScript strict mode
- Vite + `vite-plugin-pwa`
- pnpm
- Pinia + `pinia-plugin-persistedstate`
- `@anthropic-ai/sdk` (browser mode, `dangerouslyAllowBrowser: true`)
- Vitest + `@vue/test-utils` + jsdom for unit/component tests
- ESLint + Prettier (Vue 3 + TS recommended configs)

## Module Layout

```
src/
├── types.ts                    # Language, BCP47, Turn, Usage
├── modules/
│   ├── prompts/                # System prompts + tool schemas (spec: isolated)
│   ├── llm/                    # Anthropic client + translator orchestration
│   ├── voice/                  # Web Speech composables
│   ├── budget/                 # Rolling cost tracker
│   ├── settings/               # API key, language pair, TTS toggle store
│   └── conversation/           # Transcript state store
├── components/                 # UI components
│   ├── ConversationView.vue
│   ├── LanguagePicker.vue
│   ├── MicButton.vue
│   ├── TextInput.vue
│   ├── SettingsSheet.vue
│   └── BudgetIndicator.vue
├── App.vue
├── main.ts
└── styles/                     # CSS custom properties / design tokens
```

## Key Design Decisions

- **Voice**: Web Speech API for STT/TTS; Claude used for translation + language detection only.
- **API key**: stored in `localStorage` only; browser calls Anthropic directly.
- **Budget**: local rolling estimate; warns at 80%, blocks at 100% of user-set cap.
- **Estonian STT**: not supported by Web Speech API — mic is hidden when Estonian is selected; text input is the only entry mode.
- **Structured LLM output**: Anthropic `tool_use` with forced `emit_translation` call; no JSON parsing of model text.
- **TTS**: reactive `speaking` flag + `cancel()` action; no Promise on `end` event (unreliable on Chromium).
- **Conversation history**: in-memory only (not persisted) for privacy.

## Per-Language Voice Support

| Language | BCP-47 | STT | TTS |
|---|---|---|---|
| English | `en-US` | yes | yes |
| Finnish | `fi-FI` | yes (Chromium); spotty iOS | yes |
| German | `de-DE` | yes | yes |
| Brazilian Portuguese | `pt-BR` | yes | yes |
| Estonian | `et-EE` | **no** | partial |

## Security Notes

- Strict CSP: no inline scripts, connect-src limited to `api.anthropic.com`.
- No analytics, no third-party CDN — all deps bundled.
- API key shown masked; clear-on-logout button available.
- Residual risk: a persistent XSS or compromised dependency leaks the key. Budget cap limits blast radius.
