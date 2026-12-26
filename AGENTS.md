# AGENTS.md

## Scope

A Home Assistant wall dashboard. Home Assistant itself is managed elsewhere.

## Invariants

- Do not change how the dashboard looks unless asked.
- This repository is public: keep names, places, entity IDs, addresses and photos
  in the ignored files copied from `example/`, and update `example/` with them.
- Each setting in `settings.js` is a 1Password field of the same name in Kubelab,
  except `home-assistant-access-token` (`provider-home-assistant-access-token`);
  the Immich key is `provider-immich-api-key`. Add, rename or
  remove a setting in `example/`, Kubelab and 1Password together.
- Keep it a static page, with Vite its only package and no Vite configuration.
- `settings.js`, `people/` and `memories/` are mounted or copied beside `serve.py`
  at runtime; never import them into the bundle.
- Write looping animations as plain CSS; `src/lib/ticker.js` steps them together
  ten times a second. Draw pixel art through `src/lib/pixels.js` and avoid
  `backdrop-filter`, as the tablet cannot keep up otherwise.

## Verification

Run `mise run check`, then compare day and night modes and any changed popup at
`http://localhost:8080/?mock=1`.
