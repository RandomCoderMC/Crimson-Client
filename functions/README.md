# Inactive-account cleanup function

`index.js` exports one scheduled Cloud Function,
`cleanupInactiveAccounts`, which runs daily and removes website
accounts that have had no download for 3 months (Auth user +
`profiles/<uid>` + the `usernames/<name>` reservation). It never
touches the `reviews` collection, so reviews outlive their accounts.

**It is not live just because this code is in the repo.** Deploying
it requires the Firebase project to be on the **Blaze**
(pay-as-you-go) plan — scheduled functions do not exist on the free
Spark plan — plus the Firebase CLI:

```
npm --prefix functions install
firebase deploy --only functions
```

Until that is done, only the client-side enforcement in
`assets/js/accounts.js` runs (a stale account is removed the next
time it signs in or loads a page with a live session). See
`ACCOUNTS.md` in the repo root for the full picture.
