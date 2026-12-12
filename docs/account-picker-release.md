# Shared atmosphere account UI — release candidate

Review branch only. Release depends on the participant privacy repair in #64, an exact-commit preview and owner review. No new OAuth provider, account store or enrollment flow.

## Owning source and integration

`shared/atproto-account.js` is the canonical dependency-free picker. It contacts Bluesky’s public `searchActorsTypeahead` endpoint after deliberate typing (two characters, 250 ms debounce, six results). It cancels stale requests, treats remote text as text, supports arrow keys/Enter/Escape/Tab and pointer selection, and leaves direct custom-handle entry available when suggestions are absent or fail. Selection does not authenticate, submit a form or load a feed/player. Names and handles are shown without fetching avatars.

Made-Sick integrates it into `join.html`, `story-finder.html` and the published-work check in `stories.html`. Existing join consent and PDS writes are unchanged. The privacy page discloses prefix queries. All pages retain the same versioned `styles.css`; its account styles inherit the site's theme and text size.

[Companion](https://github.com/Loptr-Lab/pixie-ecosystem-guide/blob/main/apps/companion/app/account.tsx) owns sign-in, session handling and private project authorization. Training and Creator OS open [that account panel](https://pixie-project-companion-production.up.railway.app/#account). Browsing and manual handoffs remain available without signing in. The earlier client-only wrapper survives solely as an inert test fixture for its lifecycle regressions. These tests cannot certify the current server session.

## Maintain one implementation

Run from Made-Sick:

```sh
python scripts/sync-account-ui.py ../companion ../pixie-creator-os
python scripts/sync-account-ui.py --check ../companion ../pixie-creator-os
cd tests
npm ci --ignore-scripts
npm test
```

Use the existing Guide checkout’s apps/companion directory for the Companion argument. The sync script copies only the picker and updates its marked block in Made-Sick and Creator OS styles.css. Companion owns its scoped styling and authentication adapter. Preserve the submit-pointer fix when syncing.

## Acceptance

Check keyboard and pointer selection, public browsing, manual entry and draft recovery. Verify both consent choices and explicit publication separately using mocks. Confirm the exact preview and owner review before release. Browser simulation does not establish provider, iPad, Safari or VoiceOver acceptance.
