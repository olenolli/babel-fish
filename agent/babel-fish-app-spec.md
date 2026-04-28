# Babel-fish application spec

## Background

The Babel fish is a small, yellow, leech-like fish from Douglas Adams's The Hitchhiker's Guide to the Galaxy. You stick it in your ear, and it instantly translates any spoken language in the universe into your native tongue — it feeds on the brainwave energy of those around you and excretes a translation directly into your mind.

## The App Spec

Applications name is My Babel Fish App

This application's core functionality is analog to Adams's Babel fish, the difference being that you speak or write to it in one language and it writes and speaks back in a translated language instead of using brain waves.

You can easily select the two languages of the conversation. During the conversation you don't have specify which of the languages you are going to speak or write next, but the application detects it and automatically translates the input to the another selected language.

The app always prints your input if you are dictating it and always prints the output. You can choose with a simple switch whether to read out aloud the translation or not.

## Supported languages

- Finnish
- Estonian
- English
- German
- Brazilian portuguese

## Accessibility

The app has simple and easy to read UI which is well usable with mobile phone size screens. Texts and buttons are large enough to be read in dim lighting and by persons with mild defects on their eyesight.

## Tech

- Uses a LLM for voice transcription, translation and voice generation.
- uses users LLM subscription and it is configurable and changeable runtime
- User can set budget limit for LLM API usage
- MVP supports Claude subscriptions
- If possible runs local on mobile phone, and only backend it needs is the LLM API
- typescript
- pnpm
- vue 3

## Implementation techniques

Save all these into AGENTS.md in the project root directory.

- use karpathy-guidelines skill
- Use TDD
- Save plan and each plan iteration into agent/ -folder in the project root directory with incremental version number postfix
- generate also README.md for humans
- generate AGENTS.md for coding agents
- when doing commit or PR describe the "why", not "what" in the message. Ask me to elaborate or confirm, if you're not sure what is the "why" of this commit/PR
- split PRs into rebased commits by category:
  - documentation
  - CI and infrastructure
  - module 1
  - module 2
  - ...
  - module N
  - Agent related: context files, skills, etc.
- separate system prompts needed to guide LLM into their own module
