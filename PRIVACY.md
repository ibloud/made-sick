# Privacy approach

Made Sick should collect the minimum information required to operate a consent-first creator directory.

## Public directory data

- AT Protocol DID and current handle
- Creator-selected display information
- Creator-selected links and posts
- Milestone and upcoming-event references
- Field-level verification labels and review dates
- Optional public contact preference

## Data the directory should not request

- Medical records or diagnosis documents
- Treatment details submitted for verification
- Private Germ message contents
- Government identity documents retained after a bounded identity check
- Precise home addresses or private telephone numbers

## Creator controls

Creators should be able to see what is indexed, correct inaccurate fields, revoke directory consent, disable contact, and request deletion of directory-held data. Revoking directory consent cannot delete records the creator independently published through another AT Protocol application.

## Story Finder network search

Only when a visitor selects Search network does the browser send their search terms, optional public URL, author, date filters and request connection data to the public Bluesky index at `https://api.bsky.app/xrpc/app.bsky.feed.searchPosts`. No sign-in, credentials, private records or site-side storage are used. The source provider is separate and follows its [privacy policy](https://bsky.social/about/support/privacy-policy); public results do not make queries private. Do not enter secrets or sensitive details. Results and selections stay in memory in the current tab and can be cleared. Only explicitly chosen source references (links, AT URI, CID, source author identifiers, post date and retrieval time) are exported to the visitor's device; no post text is included in the network reference export. Exported files and provider logs are not recalled by clearing a tab. Unavailable, blocked and provider-restricted results are not displayed. The external index is neither a complete historical archive nor consent to publish or enroll anyone.

## Human perspectives references

Manual cards contain only visitor-entered public links, displayed bylines, dates, review classifications, optional supporting links and original research notes. Adding, editing, removing or clearing cards makes no external request and uses no browser persistence, analytics or backend. Opening a source explicitly visits the external site. Export downloads a separate reference packet including optional notes; it is never automatically uploaded to PIXIE, published, or used for enrollment or model training. Do not enter private records, copied answers or secrets. Clear or close the tab to remove the cards; independently delete exported copies. Authorship and authority are not authenticated.

## Important distinction

End-to-end encrypted messaging protects message content in transit and from service access as designed; it does not eliminate all metadata, device-security, impersonation, harassment, or recipient-sharing risks.

## Livestreams and embeds

A Streamplace player must not load until a real, consented session is configured. Loading a third-party player can disclose viewer connection data to that service. The page must identify the stream provider, link its applicable terms and privacy information, and distinguish public chat from Germ private messaging. Hosts must tell participants whether a session is recorded, where a replay will live, and how clips may be reused before going live.

## Germ private communication

Made Sick does not operate a DM inbox, message composer, or messaging proxy. It must not collect Germ cards, cryptographic keys, contact relationships, activity data, or message content. A creator's current published contact policy is authoritative; the absence of permission is a closed channel, not an invitation to find another route.

The Phase 2 interface may store a contact-policy draft in the creator's browser for review and export. That draft does not change Germ or the creator's public AT Protocol profile. Real configuration and card exchange occur in Germ. End-to-end encryption protects transport and service access as designed, but it cannot prevent a conversation participant from saving, copying, or sharing received content.

## PIXIE habit cue prototype

The PIXIE demonstration stores one user-authored cue, one user-authored action, and an optional check-in response in that browser's local storage. It does not send notifications, read HealthKit, collect location or age, create an account, transmit the record, infer a diagnosis, or share a consistency history. Pause and delete controls are always available. A production reminder service would require a new, explicit permission and a separate privacy review before any device notification, health integration, caregiver contact, analytics, or synchronization is added.

## Diary adventure pilot — proposed anonymous evaluation

The October 2026 diary pilot will not create a separate solver list or add tracking or cross-post reader identifiers. Participants may keep clue letters privately. No DM tally or solver submissions will be solicited in this pilot because an additional operator and backup will not be available. The evaluation will not measure unique solvers, matched diary return or clue completion. Optional public feedback may be summarized as anonymous counts, separately from the operator hours log.

Do not copy handles, message text, personal details or identifiable quotations into evaluation records. Optional public feedback remains subject to platform controls and retention. On 21 October 2026, the pilot operator should review evaluation notes and retain only anonymous aggregate results. This proposed manual review does not promise deletion of platform DMs or public replies, and no collection or deletion automation is implemented by this draft. Identifiable case-study reuse requires separate permission.

Matched-return measurement or a solver list would require a separately approved purpose, minimum fields, storage, responsible owner, consent process and enforceable deletion procedure before collection. A no-list tally must not be described as that measurement.

This document is a product-design baseline, not a final privacy policy. A production launch requires jurisdiction-specific privacy and platform counsel.

## Made Sick account hosting — 7 October 2026

The @made-sick.org account is hosted on Eurosky; account, website, participant PDS and AppView boundaries are recorded in the [canonical ecosystem hosting note](https://github.com/ibloud/ibloud.github.io/blob/main/docs/ECOSYSTEM_ARCHITECTURE.md#made-sick-account-hosting--7-october-2026), including PLC evidence and the dated policy baseline.

