# Editorial feed and Eurosky review

The feed is generated from `editorial-feed.json` with `node scripts/build-editorial-feed.cjs`.
Use `--check` in review. Stable canonical URLs are GUIDs; preserve original publication dates.
The initial feed is deliberately empty: an invitation/policy page is not a reported story,
and the existing curated Stories cards point to pckt.blog rather than this outlet's domain.
Do not manufacture articles or backdate an entry to populate a preview.

Before adding an entry: publish the complete, approved original article on made-sick.org;
record title, same-domain path, actual publication timestamp with timezone, concise description
and category in the manifest. Check canonical URL, social title/description/image, byline,
sources, corrections route, consent and rights. Regenerate the feed in the same change.
Do not add a directory record, private correspondence, third-party story body or retrieved
Standard.site result without separate publication authority. RSS distribution is public;
deletion cannot recall copies. Corrections retain the GUID and original publication date;
record the correction visibly on the article and notify distributors for material errors.

Eurosky's rules read December 15, 2026 require human approval, domain-locked links,
no back-catalogue posting, rate limits and separate third-party Mastodon bridging.
The existing @made-sick.org account is not proof of Publisher outlet registration.
Request manual outlet review from support@eurosky.tech, identify the existing handle,
and ask whether an empty initial feed is acceptable. Never claim approval before it arrives.
Provider-side authorization and acceptance of current terms remain separate from website work.

The contributor program links CNN Academy's public ethics syllabus as independent learning
context. The full course was not reviewed; there is no CNN partnership, accreditation,
credential, curriculum reproduction or booked mentoring program. Existing governance,
privacy and disclosure standards remain in force.
