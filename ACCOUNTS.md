# Website accounts: username/password, activity, inactivity cleanup

How accounts on the Crimson website work since this change. The
GitHub sign-in from `FIREBASE-SETUP.md` is unchanged and still works
exactly as before; this document covers what was added on top.

## What visitors get

- **Two ways to sign in**, sharing one session between the header
  and the reviews panel: GitHub, or a **username + password**.
- **Username rules:** 3–20 characters, letters / numbers /
  underscores. Passwords need at least 8 characters.
- **Passwords are protected by construction:** a username is mapped
  to a synthetic email (`<username>@users.crimsonclient.local`) and
  the password is only ever sent to **Firebase Authentication** over
  HTTPS, which stores it hashed. The site's code and Firestore never
  store, log or transmit a password anywhere else, and the synthetic
  email is never shown in the UI.
- **Username/password accounts auto-delete after 3 months without
  a download.** "Download" means clicking a download link on this
  site while signed in (client jars, injector, AutoBuilder, source
  zip — they all point at GitHub release assets, and the click is
  what the site can see). Downloads done directly on github.com
  cannot be observed, and the site copy does not claim otherwise.
- **GitHub accounts are exempt — they are never deleted for
  inactivity** (ethan's decision, 2026-12-31). GitHub profiles still
  get a `lastDownloadAt` stamp, but it drives nothing for them.
- **Reviews survive deletion.** A review document carries its own
  display name and provider, and is keyed to the author's original
  uid. Neither deletion layer ever touches the `reviews`
  collection, so an approved review stays live after its author's
  account is removed. A deleted-then-recreated account is a *new*
  uid: it cannot edit or reclaim the old review (it can leave a new
  one, which goes through approval as usual).

## Data model (Firestore)

| Collection | Doc ID | Fields | Who can touch it |
|---|---|---|---|
| `profiles` | uid | `username` (string, or null for GitHub accounts), `provider` (`"password"` / `"github.com"`), `createdAt`, `lastDownloadAt` | Owner only — not publicly readable |
| `usernames` | lowercase username | `uid`, `createdAt` | Single-doc read is public (name-availability checks); create is create-only and must name your own uid; delete only by the owning uid |
| `reviews` | uid | unchanged — see `FIREBASE-SETUP.md` | unchanged |

`lastDownloadAt` is stamped when the profile is created and refreshed
(throttled to one write per hour per browser) whenever a signed-in
visitor clicks a download link on the site. It only ever drives
deletion for `provider == "password"` profiles; GitHub profiles are
stamped too but are exempt.

## The two deletion layers

1. **Client-side (live as soon as the site is published).**
   `assets/js/accounts.js` runs on every page. On every sign-in and
   on page load with a live session it checks the profile's
   `lastDownloadAt`; for a **username/password account** whose stamp
   is older than 3 months, the account is removed before anything
   else happens: the profile and username reservation are deleted,
   then Firebase Auth `user.delete()` is called on the visitor's
   own account. If Firebase demands a recent login, the flow
   re-authenticates in place — the visitor re-enters their password
   in a small dialog — and then completes the deletion. The visitor
   is signed out with a plain message, and their review is
   untouched. If they decline the re-auth, they are signed out and
   the check simply runs again at the next sign-in. **GitHub
   accounts skip the deletion check entirely** and are never
   removed (see the exemption above).
2. **Server-side (only if deployed — see below).**
   `functions/index.js` is a daily scheduled Cloud Function using
   the Admin SDK that does the same removal for accounts that never
   come back. Its query filters to `provider == "password"` and
   the loop re-checks the provider before deleting, so GitHub
   accounts are never removed there either. **It is not deployed
   by publishing this website**, and scheduled functions require
   the project to be on the **Blaze** plan. Until someone deploys
   it, layer 1 is the only active one.

## Manual steps that code cannot do

Do these in the Firebase console / CLI. Until step 1 and 2 are done,
username sign-up will fail with an error (GitHub sign-in keeps
working, and the site fails soft).

### 1. Enable the Email/Password provider

Firebase console → **Authentication** → **Sign-in method** →
**Email/Password** → **Enable** → Save. (Do *not* enable
"Email link (passwordless)" — it is not used.)

Optional but recommended: **Authentication** → **Settings** →
**Password policy** → set the minimum length to **8** so the rule is
also enforced server-side (the site already checks it client-side).

The GitHub provider and the `randomcodermc.github.io` authorized
domain from `FIREBASE-SETUP.md` stay as they are — nothing new is
needed there.

### 2. Publish the updated Firestore rules

Firebase console → **Firestore Database** → **Rules** → replace
everything with the rules below → **Publish**. They keep the review
rules from `FIREBASE-SETUP.md` step 5 word-for-word in effect and
add `profiles` + `usernames`:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // A review document is valid only as a fresh submission:
    // status "pending" (so a client can never approve anything —
    // approval happens only from the console, which bypasses these
    // rules), owned by the signed-in user, and within field limits.
    function validReview(data, uid) {
      return data.keys().hasOnly(['name', 'username', 'rating',
               'review', 'version', 'status', 'uid', 'provider',
               'createdAt', 'updatedAt'])
        && data.status == 'pending'
        && data.uid == uid
        && data.name is string
        && data.name.size() >= 1
        && data.name.size() <= 80
        && data.username is string
        && data.username.size() <= 40
        && data.rating is int
        && data.rating >= 1
        && data.rating <= 5
        && data.review is string
        && data.review.size() >= 1
        && data.review.size() <= 2000
        && data.version is string
        && data.version.size() <= 40
        && data.provider is string
        && data.provider.size() <= 40
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    match /reviews/{reviewId} {
      // Anyone may read APPROVED reviews only. A signed-in user may
      // also read their OWN document (any status) — its ID is their
      // uid — so the site can load it back for editing. Nobody can
      // read anyone else's pending or rejected review. This read
      // path never looks up the author, so reviews keep rendering
      // after the author's account has been deleted.
      allow read: if resource.data.status == 'approved'
        || (request.auth != null && request.auth.uid == reviewId);

      // One review per person: the document ID must be the
      // signed-in user's own uid, and the document must be a valid
      // pending review owned by them.
      allow create: if request.auth != null
        && request.auth.uid == reviewId
        && validReview(request.resource.data, request.auth.uid);

      // The owner may edit their own review, but the result must
      // still be a valid pending review (an edit always goes back
      // for approval) and createdAt must not change. Deletes from
      // clients are denied entirely.
      allow update: if request.auth != null
        && request.auth.uid == reviewId
        && validReview(request.resource.data, request.auth.uid)
        && request.resource.data.createdAt == resource.data.createdAt;

      allow delete: if false;
    }

    // An account profile: the activity clock for the 3-month
    // inactivity rule. Owner-only — profiles are NOT publicly
    // readable. After creation, only lastDownloadAt may change.
    function validProfile(data) {
      return data.keys().hasOnly(['username', 'provider',
               'createdAt', 'lastDownloadAt'])
        && (data.username == null
            || (data.username is string
                && data.username.size() >= 3
                && data.username.size() <= 20))
        && data.provider in ['password', 'github.com']
        && data.createdAt is timestamp
        && data.lastDownloadAt is timestamp;
    }

    match /profiles/{uid} {
      allow read: if request.auth != null && request.auth.uid == uid;

      allow create: if request.auth != null
        && request.auth.uid == uid
        && validProfile(request.resource.data);

      allow update: if request.auth != null
        && request.auth.uid == uid
        && request.resource.data.diff(resource.data)
             .affectedKeys().hasOnly(['lastDownloadAt'])
        && request.resource.data.lastDownloadAt is timestamp;

      allow delete: if request.auth != null && request.auth.uid == uid;
    }

    // Username reservations. A document holds nothing but the
    // owner's uid. Single-document reads are public so the sign-up
    // form and the deletion flow can find a reservation; listing the
    // collection is denied. Create is create-only in effect (update
    // is denied), so a taken name cannot be overwritten.
    match /usernames/{name} {
      allow get: if true;
      allow list: if false;

      allow create: if request.auth != null
        && request.resource.data.keys().hasOnly(['uid', 'createdAt'])
        && request.resource.data.uid == request.auth.uid
        && request.resource.data.createdAt is timestamp;

      allow update: if false;

      allow delete: if request.auth != null
        && resource.data.uid == request.auth.uid;
    }

    // Everything else in the database is closed.
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

### 3. (Optional) Deploy the scheduled cleanup

Only needed for accounts that never return to the site; the
client-side layer already covers everyone who signs in again.

1. Firebase console → project settings → **Usage and billing** →
   upgrade the project to **Blaze** (pay as you go). This is the
   step that costs money in principle; one tiny daily function sits
   comfortably inside the free monthly allowances, but the plan
   itself has to be Blaze for scheduled functions to exist.
2. On a machine with Node 20:
   ```
   npm --prefix functions install
   firebase deploy --only functions
   ```
3. Firebase console → **Functions** should list
   `cleanupInactiveAccounts` with a daily schedule.

## Testing after the console steps

1. Hard-refresh the live site, open the header **Sign in** menu →
   **Create an account** with a test username/password → you should
   be signed in, with the username in the header.
2. Firebase console → **Authentication** → **Users**: the account is
   there with the synthetic `@users.crimsonclient.local` email.
   **Firestore** → `usernames/<name>` and `profiles/<uid>` exist,
   and `lastDownloadAt` is set.
3. Leave a review from the test account → it lands as `pending`,
   exactly like a GitHub review.
4. Sign out, sign back in with a wrong password → a plain
   "Wrong username or password." error, nothing else.
5. To see the inactivity flow without waiting 3 months: in
   Firestore, set the test profile's `lastDownloadAt` to 4 months
   ago, reload the site signed in (or sign in again) → the account
   is removed with a message, `profiles` + `usernames` docs are
   gone, the Auth user is gone — and the test review is still in
   `reviews`, still rendering once approved.
