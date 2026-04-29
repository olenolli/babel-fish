# Initial plan — My Babel Fish App

## Context

Greenfield project at `/Users/olenolli/claude-agent/src/babel-fish`. Only `agent/babel-fish-app-spec.md` and an empty git repo (branch `master`, two spec commits) exist today.

The app is a two-language voice/text translator inspired by Adams's Babel fish: speak or type in either of two pre-selected languages, the app auto-detects which, transcribes the input, prints both sides, and (optionally) speaks the translation aloud. Target is a mobile-first PWA running entirely on-device with the user's own Anthropic API key as the only backend dependency.

This plan establishes the scaffolding, module boundaries, and TDD workflow so subsequent iterations can ship vertical slices. It will be saved to `agent/plan-v1.md` once plan mode exits (per spec §40 "Save plan and each plan iteration into agent/").

## Decisions (confirmed with user)

- **Voice**: Web Speech API (`SpeechRecognition` + `SpeechSynthesis`) for STT/TTS. Claude is used only for translation + language detection. Keeps the app free of audio-token costs and aligns with the "only backend = LLM API" goal.
- **Packaging**: PWA via `vite-plugin-pwa`. Installable, offline shell, no app stores.
- **API key**: Stored in `localStorage` only. Browser calls Anthropic directly with `dangerouslyAllowBrowser: true` plus the required `anthropic-dangerous-direct-browser-access: true` header (CORS supported by Anthropic since Aug 2024).
- **Budget**: Local rolling estimate. App tallies `usage` fields from API responses against a user-set monthly USD cap; warns at 80%, blocks at 100%. Reset is manual.

## Verified assumptions

- **Anthropic browser CORS** works with the SDK's `dangerouslyAllowBrowser: true` and the `anthropic-dangerous-direct-browser-access: true` header. No proxy needed.
- **iOS Safari `SpeechRecognition`** is supported; audio is sent to Apple servers and the browser shows an "Access Speech Recognition" permission prompt. Acceptable for the use case.
- **Estonian STT is the weak language.** Web Speech / iOS dictation do not list Estonian as a first-class STT locale. TTS is similarly thin. Plan must degrade gracefully (see "Per-language voice support matrix" below).

## Per-language voice support matrix (best current knowledge, verify in Phase 5)

| Language | BCP-47 | STT (Web Speech) | TTS (Web Speech) | Fallback if STT unsupported |
| --- | --- | --- | --- | --- |
| English | `en-US` | yes | yes | n/a |
| Finnish | `fi-FI` | yes (Chromium); spotty on iOS | yes | text input |
| German | `de-DE` | yes | yes | n/a |
| Brazilian Portuguese | `pt-BR` | yes | yes | n/a |
| Estonian | `et-EE` | **likely no** | partial (varies by device) | text input only; UI hides mic when `et-EE` selected and STT unsupported |

The voice composables MUST expose `supportedFor(lang): boolean` so the UI can hide/disable the mic button per direction. Spec is satisfied because typing remains supported.

## Threat model (browser-stored key)

- App is served only from a known origin over HTTPS; strict CSP forbids inline scripts, third-party origins except `api.anthropic.com`, and limits connect-src to that single host.
- No analytics, no third-party fonts, no CDN beyond the SDK (which is bundled, not loaded at runtime).
- Key is shown masked; "show" toggle is opt-in. Clear-on-logout button.
- Document the residual risk in `README.md`: a compromised dependency or persistent XSS leaks the key. Mitigated by tight dependency review and the user-set budget cap. Users uncomfortable with this should run their own proxy (out of MVP scope).

## Tech stack

- Vue 3 + `<script setup>` + Composition API, TypeScript strict mode
- Vite + `vite-plugin-pwa`
- pnpm
- Pinia (settings/budget store — small, fits Vue 3 idioms)
- `@anthropic-ai/sdk` (browser mode)
- Vitest + `@vue/test-utils` for unit/component tests
- Playwright for one smoke E2E in a later iteration (not v0)
- ESLint + Prettier (Vue 3 + TS recommended configs)

## Module layout

The spec requires PRs split by module and system prompts in their own module. Each module below maps 1:1 to a commit category in the single MVP PR (see "PR & commit ordering" below).

```
src/babel-fish/
├── agent/                          # specs, plans, agent context (git-tracked)
│   ├── babel-fish-app-spec.md      # exists
│   └── plan-v1.md                  # this plan, copied on Phase 0
├── public/                         # PWA icons, manifest assets
├── src/
│   ├── types.ts                    # shared types: Language, BCP47, Turn, Usage
│   ├── modules/
│   │   ├── prompts/                # MODULE: system prompts (spec §58)
│   │   │   ├── translate.ts        # buildTranslateRequest + tool schema
│   │   │   └── index.ts
│   │   ├── llm/                    # MODULE: Anthropic client + orchestrator
│   │   │   ├── client.ts           # SDK factory, reads from settingsStore
│   │   │   └── translator.ts       # translate() — calls SDK, returns Turn
│   │   ├── voice/                  # MODULE: Web Speech wrappers
│   │   │   ├── useSpeechRecognition.ts
│   │   │   └── useSpeechSynthesis.ts
│   │   ├── budget/                 # MODULE: rolling cost tracking
│   │   │   ├── pricing.ts          # per-model $/Mtok constants
│   │   │   └── store.ts            # Pinia store, persists to localStorage
│   │   ├── settings/               # MODULE: API key, language pair, TTS toggle
│   │   │   └── store.ts            # Pinia store, persists to localStorage
│   │   └── conversation/           # MODULE: transcript state + history adapter
│   │       └── store.ts            # Pinia store, in-memory; exports recentTurns(n) for prompt history
│   ├── components/                 # MODULE: UI
│   │   ├── ConversationView.vue
│   │   ├── LanguagePicker.vue
│   │   ├── MicButton.vue
│   │   ├── TextInput.vue
│   │   ├── SettingsSheet.vue
│   │   └── BudgetIndicator.vue
│   ├── App.vue
│   ├── main.ts
│   └── styles/                     # base CSS, design tokens
├── tests/                          # mirrors src/, Vitest
├── AGENTS.md                       # spec §40-58 baked in
├── README.md                       # human-readable overview
├── package.json
├── tsconfig.json
├── vite.config.ts
└── .github/workflows/ci.yml        # lint + typecheck + test on PR
```

## PR & commit ordering

Spec §50-58 says PRs are split into rebased commits by category. Interpretation: **one MVP PR** containing rebased commits in this exact order (each phase = one commit unless noted):

1. `docs: initial AGENTS.md, README.md, plan-v1.md` (Phase 0)
2. `agent: scaffold project context files` (Phase 0 — split if AGENTS-related changes are non-trivial; otherwise fold into commit 1)
3. `infra: vite + pnpm + tsconfig + vitest + lint scaffolding` (Phase 1)
4. `infra: GitHub Actions CI` (Phase 1)
5. `prompts: translate request builder + tool schema` (Phase 2)
6. `llm: Anthropic client + translator orchestration` (Phase 3)
7. `budget: pricing + rolling cost store` (Phase 4)
8. `voice: Web Speech composables with per-language gating` (Phase 5)
9. `state: settings + conversation Pinia stores` (Phase 6)
10. `ui: mobile-first conversation view + settings sheet` (Phase 7)
11. `infra: PWA manifest + service worker` (Phase 8)

Each commit message body answers *why* per spec §49. Bodies that aren't obvious will be drafted with the user before commit.

## Implementation phases

Each phase ends in a green test run and a separately-categorised commit. Bodies will explain the *why* per spec §49.

### Phase 0 — Repo bootstrap _(commit: documentation + agent)_
1. Write `AGENTS.md` containing the implementation rules from spec §40-58 verbatim plus karpathy-guidelines invocation note.
2. Write `README.md` (humans): one-paragraph what/why, getting-started, language support matrix, key-storage threat-model paragraph.
3. Copy this plan into the repo: `cp ~/.claude/plans/make-an-initial-plan-distributed-planet.md agent/plan-v1.md`. Future refinements become `plan-v2.md`, `plan-v3.md`, …
   - **Verify**: `git ls-files` shows `AGENTS.md`, `README.md`, `agent/plan-v1.md`.

### Phase 1 — Toolchain _(commits: infra ×2)_
1. `pnpm create vite . --template vue-ts` (Node ≥20, pnpm ≥9; pinned in `package.json` `engines` and `.nvmrc`).
2. Prune Vite template defaults: delete `src/components/HelloWorld.vue`, `src/style.css`, `src/assets/`, the counter logic in `App.vue`. Replace `App.vue` body with `<router-view />` placeholder (no router yet — single mount of `ConversationView` later).
3. Add deps:
   - runtime: `@anthropic-ai/sdk`, `pinia`, `pinia-plugin-persistedstate`, `vite-plugin-pwa`
   - dev: `vitest`, `@vue/test-utils`, `jsdom`, `vue-tsc`, `@vitejs/plugin-vue`, `eslint`, `eslint-plugin-vue`, `@typescript-eslint/parser`, `@typescript-eslint/eslint-plugin`, `prettier`, `eslint-config-prettier`
4. Configure:
   - `tsconfig.json`: `"strict": true`, `"noUncheckedIndexedAccess": true`, `"verbatimModuleSyntax": true`, path alias `"@/*": ["src/*"]`.
   - `vite.config.ts`: `vue()`, `VitePWA({ registerType: 'autoUpdate', injectRegister: 'auto', devOptions: { enabled: true } })`, alias `@` → `src`.
   - `vitest.config.ts`: `environment: 'jsdom'`, `globals: true`, `setupFiles: ['./tests/setup.ts']` (jsdom polyfills for `SpeechRecognition`, `speechSynthesis`).
   - `.eslintrc.cjs`: `vue/vue3-recommended` + `@typescript-eslint/recommended` + `prettier`.
   - `.prettierrc`: 2-space, single quotes, no semicolons, trailing commas `all`.
   - npm scripts: `dev`, `build` (= `vue-tsc -b && vite build`), `preview`, `test`, `test:watch`, `lint`, `typecheck`.
5. `.github/workflows/ci.yml`: matrix on Node 20; steps `pnpm install --frozen-lockfile` → `pnpm lint` → `pnpm typecheck` → `pnpm test --run` → `pnpm build`. Triggered on PR + push to `main`.
6. Local HTTPS for dev (mic + service worker need it on phones): document `mkcert` setup in README; Vite reads certs from `dev-cert/` if present.
   - **Verify**: `pnpm install`; `pnpm test --run` passes (zero tests OK); `pnpm build` emits `dist/sw.js`; `pnpm lint && pnpm typecheck` green; CI green on first push to a feature branch.

### Phase 2 — Prompts module _(commit: module — prompts)_
1. Define one shared system prompt: "You are a bilingual translator between {{langA}} and {{langB}}. Always respond by calling the `emit_translation` tool with the detected source language and the translated text in the other language. Never include commentary."
2. Define the `emit_translation` tool schema (used via Anthropic tool_use to force structured output, avoiding JSON-fence parsing):
   ```ts
   {
     name: "emit_translation",
     input_schema: {
       type: "object",
       required: ["detected_language", "translation"],
       properties: {
         detected_language: { type: "string", enum: ["en","fi","et","de","pt"] },
         translation: { type: "string" }
       }
     }
   }
   ```
3. Test (red): `buildTranslateRequest({ langA, langB, text, history })` returns `{ system, messages, tools, tool_choice: { type: "tool", name: "emit_translation" } }`. Snapshot for each pair (10 unordered pairs from 5 languages). `history` is the prior N=4 turns formatted as alternating user/assistant messages so context informs translation of short replies.
4. Implement.
   - **Why**: spec §58 — prompts isolated. Tool-use guarantees structured output; no regex parsing of model text.
   - **Verify**: `pnpm test modules/prompts` green; snapshots reviewed.

### Phase 3 — LLM client + translator _(commit: module — llm)_
1. `client.ts`: lazily instantiate `new Anthropic({ apiKey, dangerouslyAllowBrowser: true, defaultHeaders: { "anthropic-dangerous-direct-browser-access": "true" } })` from the settings store. Re-create on key change.
2. Default model: `claude-sonnet-4-6` (per system context — current canonical Sonnet 4.6 ID). Model is settable in `settingsStore` to honour spec §32.
3. Test (red): `translator.translate(text)` given mocked SDK returning a `tool_use` block with `{ detected_language: "fi", translation: "Good morning" }` resolves to `{ detected: "fi", translated: "Good morning", usage }`. Cover: tool-use happy path, `stop_reason !== "tool_use"` error, network error, 401 (bad key), 429 (rate limit), and `BudgetExceededError` thrown pre-call — each surfaces a typed error the UI can render.
4. Translator depends on three stores: reads `langA`/`langB`/`model` from `settingsStore`, calls `conversationStore.recentTurns(4)` for prompt history, and after a successful response calls `budgetStore.record(response.usage, model)`. Order: budget pre-check → SDK call → budget record → return Turn.
   - **Verify**: unit tests mock SDK; manual smoke with real key in dev (`pnpm dev`).

### Phase 4 — Budget module _(commit: module — budget)_
1. `pricing.ts` exports a frozen map keyed by model ID (`claude-sonnet-4-6`, `claude-haiku-4-5-20251001`, `claude-opus-4-7`) with `{ inputUsdPerMtok, outputUsdPerMtok, cacheReadUsdPerMtok?, cacheWriteUsdPerMtok? }`. Values are pulled from Anthropic's pricing page at scaffolding time. Header comment: "Update manually when Anthropic changes prices."
2. `budgetStore.record(usage, model)` accepts the SDK's full `Usage` object (`{ input_tokens, output_tokens, cache_creation_input_tokens, cache_read_input_tokens }`) and adds USD using `pricing.ts`. If the model isn't in the map, it logs a dev warning and adds $0 (so a missing entry never silently leaks budget — the warn surfaces in dev console).
3. `budgetStore.status` returns `'ok' | 'warn' | 'blocked'` at 0–80% / 80–<100% / ≥100% of `capUsd`. Persists `{ capUsd, totalUsd, periodStartIso }` to `localStorage` under `babel-fish.budget.v1` via `pinia-plugin-persistedstate`. Reset action clears `totalUsd` and stamps a new `periodStartIso`.
4. `translator.translate` calls `budgetStore.assertOk()` before the SDK call — throws `BudgetExceededError` when status is `blocked`. (Race-safe enough for a single-user app.)
   - **Verify**: unit tests cover (a) threshold transitions across the two boundaries, (b) localStorage round-trip via the persisted plugin, (c) unknown-model warn-then-zero, (d) `assertOk` throws on `blocked` and returns on others.

### Phase 5 — Voice module _(commit: module — voice)_
1. `useSpeechRecognition()` exposes:
   - `supportedFor(lang: BCP47): boolean` — feature-detects `window.SpeechRecognition || webkitSpeechRecognition` AND checks against the static support matrix above (Estonian returns `false`).
   - `start(lang)`, `stop()`, reactive `transcript`, `listening`, `error`.
   - On iOS Safari uses `webkitSpeechRecognition`; on others `SpeechRecognition`.
2. `useSpeechSynthesis()` exposes:
   - `supportedFor(lang): boolean` — checks `speechSynthesis.getVoices()` for any voice whose `lang` starts with the BCP-47 prefix; voice list loads async, so `supportedFor` is reactive.
   - `speak(text, lang)`, `cancel()`, reactive `speaking`. **No promise**: TTS `end`/`error` events are unreliable across Chromium; UI binds to `speaking` instead.
3. Test (jsdom): mock `window.SpeechRecognition` and `window.speechSynthesis`; verify lang plumbing, error surfacing, support-matrix gating.
   - **Why**: isolating Web Speech behind composables means a later swap to Claude-STT (or a per-language fallback) is a one-module change. The `supportedFor` predicate is the contract the UI uses to hide the mic for Estonian.
   - **Verify**: unit tests pass; manual checklist on real devices before merging — iPhone Safari, Android Chrome, desktop Chrome — covering `[en, fi, de, pt, et]` × {STT, TTS}. Record results in commit body.

### Phase 6 — Settings + conversation stores _(commit: module — state)_
1. `src/types.ts` defines:
   ```ts
   export type Language = 'en' | 'fi' | 'et' | 'de' | 'pt'
   export type BCP47 = 'en-US' | 'fi-FI' | 'et-EE' | 'de-DE' | 'pt-BR'
   export const BCP47_FOR: Record<Language, BCP47> = { en: 'en-US', fi: 'fi-FI', et: 'et-EE', de: 'de-DE', pt: 'pt-BR' }
   export interface Turn { id: string; at: number; sourceLang: Language; targetLang: Language; input: string; output: string; mode: 'voice' | 'text' }
   ```
2. `settingsStore` (Pinia, persisted to `babel-fish.settings.v1`):
   - State: `{ apiKey: string; langA: Language; langB: Language; speakAloud: boolean; model: string; budgetCapUsd: number }`.
   - Defaults: `apiKey: ''`, `langA: 'en'`, `langB: 'fi'`, `speakAloud: true`, `model: 'claude-sonnet-4-6'`, `budgetCapUsd: 5`.
   - Validation: `setLanguagePair(a, b)` rejects `a === b` and any value outside `Language`.
   - Pinia stores are reactive — components/composables just `storeToRefs(useSettingsStore())`. No manual event emission.
3. `conversationStore` (Pinia, **not** persisted — privacy by design):
   - State: `{ turns: Turn[] }`.
   - Actions: `addTurn(t: Turn)` (pushes), `clear()` (empties), `recentTurns(n)` (returns last `n` for prompt history).
   - Tests assert `recentTurns(4)` returns chronological tail, never throws on empty.
   - **Verify**: unit tests for both stores cover defaults, validation rejection, persistence round-trip (settings only), and `recentTurns` ordering.

### Phase 7 — UI components _(commit: module — ui)_

**Approach**: hand-rolled CSS, no UI library. Spec §27 calls for "simple and easy to read"; a library would be excess weight. Design tokens live in `src/styles/tokens.css` as CSS custom properties (`--font-base: 18px`, `--tap-min: 56px`, `--bg`, `--fg`, `--accent`, `--warn`, `--err`). Light/dark via `prefers-color-scheme`.

**Layout** (single screen, no router):
```
┌──────────────────────────┐
│ ⚙  Babel Fish    [budget]│  header: settings cog (left), budget pill (right)
├──────────────────────────┤
│                          │
│   [scrolling transcript] │  ConversationView: list of Turn cards,
│   (newest at bottom)     │  each shows source text + arrow + target text
│                          │
├──────────────────────────┤
│  langA ⇄ langB           │  LanguagePicker: two large buttons, swap arrow
├──────────────────────────┤
│  [text input………………]      │  TextInput: full-width, sends on Enter
│  [   🎙 hold to talk   ] │  MicButton: full-width, press-and-hold
└──────────────────────────┘
```

**Component contracts** (state ownership noted):
- `App.vue`: mounts Pinia, renders `ConversationView` and the `SettingsSheet` via a portal/teleport.
- `ConversationView.vue`: reads `conversationStore.turns`; renders cards; auto-scrolls to bottom on new turn; shows error toasts for `BudgetExceededError`, network/401/429 errors.
- `LanguagePicker.vue`: bound to `settingsStore.langA/langB` via `storeToRefs`; tap a chip to open a select; swap button calls `setLanguagePair(b, a)`.
- `TextInput.vue`: local `text` ref; on submit, calls `translator.translate(text, { mode: 'text' })`, pushes Turn into `conversationStore`, optionally TTS via `useSpeechSynthesis().speak(turn.output, BCP47_FOR[turn.targetLang])`.
- `MicButton.vue`: **press-and-hold semantics** (pointerdown → start, pointerup/pointercancel → stop). On stop, take `transcript`, call same translate-and-speak path. If `useSpeechRecognition().supportedFor(BCP47_FOR[langA]) === false && supportedFor(langB) === false`, hide the button entirely. If only one direction is unsupported, show but disable while that language is the likely active speaker — degrade by relying on detection from text. Simpler MVP rule: hide mic if **either** selected language is unsupported. Document in README.
- `SettingsSheet.vue`: bottom-sheet teleported to `body`; opens from cog. Fields: API key (`type="password"`, eye toggle, "Test key" button that pings `/v1/models` for a 200), two `<select>`s for `langA`/`langB` from the `Language` enum, model `<select>`, speak-aloud `<input type="checkbox">` (large styled switch), budget cap `<input type="number" min="0" step="0.5">`, "Reset budget" button, "Clear conversation" button.
- `BudgetIndicator.vue`: small pill in header, color from `budgetStore.status` (`ok` neutral, `warn` amber, `blocked` red); tap to open settings sheet at the budget section.

**Accessibility checklist** (verified per-component, not just globally):
- All buttons ≥ `--tap-min` (56px) square or full-width.
- Base font 18px; transcript text 22px.
- Contrast ≥ 4.5:1 verified with Lighthouse and a manual axe-core run.
- Focus rings preserved (no `outline: none` without replacement).
- All interactive elements have accessible names (`aria-label` where text is missing — mic button, swap arrow, settings cog).
- Mic permission denied → user-visible message, not silent failure.

**Verify**:
1. `pnpm test` — component tests for each `.vue` (via `@vue/test-utils`) cover the state contracts above.
2. `pnpm dev` over `mkcert`-served HTTPS, open on iPhone + Android.
3. Run through the end-to-end Verification section below.
4. Lighthouse mobile audit: PWA installable ≥ 90, a11y ≥ 90.

### Phase 8 — PWA polish _(commit: infra)_
1. `vite-plugin-pwa` manifest: `name: "My Babel Fish App"`, `short_name: "Babel"`, icons 192/512 (placeholder yellow leech-fish glyph; user can swap later), `theme_color`, `background_color`, `display: "standalone"`, `start_url: "/"`.
2. Service worker (Workbox under the hood): `precache` the Vite build assets; runtime strategy `NetworkOnly` for `https://api.anthropic.com/*` (never cache responses — API keys + privacy).
3. Hosting story: not in MVP scope. The README documents two ways to run: (a) `pnpm dev` over LAN with `mkcert`, (b) `pnpm build` + serve `dist/` from any static HTTPS host (GitHub Pages with custom domain works).
   - **Verify**: install to iOS + Android home screen via the install prompt; standalone launch loads; offline launch shows cached shell with a clear "no network" error on translate.

## TDD workflow per module

Per karpathy-guidelines §4 ("Goal-Driven Execution"):
1. Write failing test that encodes the acceptance criterion.
2. Implement minimum to pass.
3. Refactor only files you've touched (karpathy §3).
4. Commit with *why* in body; push; CI green; merge.

## Critical files & references

- `agent/babel-fish-app-spec.md` — source of truth for requirements (re-read before each phase)
- `~/.claude/skills/karpathy-guidelines/karpathy-guidelines.md` — invoked at every implementation step
- Anthropic SDK reference: `@anthropic-ai/sdk` browser usage with `dangerouslyAllowBrowser: true`
- Web Speech API: `SpeechRecognition` (vendor-prefixed on iOS Safari as `webkitSpeechRecognition`)

## Verification (end-to-end, after Phase 7)

1. `pnpm install && pnpm test` — all green.
2. `pnpm dev`, open on a phone via LAN.
3. Set API key + Finnish/English pair + speak-aloud on.
4. Tap mic, say "Hyvää huomenta" → see Finnish transcript and English translation, hear English spoken.
5. Tap mic, say "How are you today?" → see English transcript and Finnish translation, hear Finnish spoken.
6. Type "Vielen Dank" with German/English pair → see German→English text appear; no audio output if speak-aloud off.
7. Set budget cap to $0.01, translate twice → second attempt blocked with clear error.
8. Lighthouse: PWA installable, a11y ≥ 90.
9. Toggle airplane mode → app shell still loads, translation shows network error.

## Out of MVP scope (intentional, not deferred bugs)

- Conversation history persistence — kept in-memory by design for privacy. Revisit only if user asks.
- Multiple LLM provider support — spec §34 says MVP is Claude only.
- Estonian voice via specialized providers (e.g., TalTech) — out of scope; users type Estonian in MVP.

## Likely follow-ups (next iterations)

- Claude-based STT as a fallback when Web Speech is unsupported (already isolated behind `voice/` module).
- Playwright smoke E2E once the UI is stable.
- Custom voice/accent picker for TTS.
- Export conversation transcript.
