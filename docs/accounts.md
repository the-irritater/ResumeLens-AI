# Optional score accounts

The default build remains guest-only. Keep the live site on the guest release until the following checks pass.

1. Use a dedicated free Supabase project. Apply database/scores.sql once as owner. Verify the grants and RLS with separate test identities. Run npm ci, npm test and node tests/isolation.mjs locally. The isolation test emulates Supabase roles in PostgreSQL and does not test the hosted project.
2. Configure Google OAuth with the exact callback URL displayed by Supabase. Store the Google client secret only in the provider settings. Disable unrelated sign-in providers and anonymous accounts. Set the site URL and redirect allowlist to https://resumelens-ai-gj03.onrender.com/ without wildcards.
3. Set RL_SUPABASE_URL to the HTTPS project origin, RL_PUBLISHABLE_KEY to its sb_publishable_ key and RL_ACCOUNTS to enabled at build time. Run npm run build and serve dist. These values are public in the build. Never use a service-role key or a database password.
4. Test sign-in, sign-out, deletion, idle clearing and cross-account isolation with test data. Verify only matched and total are posted to resume_scores. Check the network log for unintended data and review provider settings before rollout.

Google and Supabase process account identity and connection metadata. The score table stores an owner ID, row ID, counts and timestamp. Users can delete individual records. Only the newest 50 are displayed. Older records remain until deleted. Clearing the review does not delete cloud history. Refresh drops the local session. Use Sign out to request server-side session revocation. Browser downloads and clipboard contents are outside the app.

## Profile and sign-out checks

Open **Profile** in the header. Guests can reach the dashboard and, when available, Google sign-in. Signed-in users can open **My Profile**, **My Dashboard** or **Sign out**. The initials and name use the current account's display fields. Only the profile dialog shows the email address. These fields do not determine access or get copied into the score table.

Check both a narrow and a wide window. Use Tab and the arrow keys, Escape and an outside click to check dismissal. Cancel sign-out with an unsaved example loaded and verify the review is intact. Confirm sign-out from the menu, profile or dashboard. Check that the review, identity and scores disappear from this tab, that another session stays signed in, and that previously saved scores return on the next login. A failed or timed-out server response should clear this tab and display a warning.
