# Firebase setup for review sign-in (GitHub only)

> **Update — username/password accounts:** the site now also offers
> username/password accounts, per-account download activity, and a
> 3-month inactivity auto-delete that preserves reviews. That needs
> one more console step (enable the Email/Password provider) and a
> **newer ruleset** than step 5 below. See **ACCOUNTS.md** — publish
> the rules from there, not the ones in step 5 (ACCOUNTS.md's rules
> include everything below, plus `profiles` and `usernames`).

The website code for this is **already written**. Reviews can be submitted
two ways:

1. **GitHub issue flow (always on, no setup beyond the labels in
   README.md):** the form opens a prefilled GitHub issue; approved issues
   are displayed. This keeps working no matter what happens below.
2. **Firebase sign-in flow (optional, this document):** a "Sign in with
   GitHub" button on the reviews section. Signed-in visitors submit
   directly on the page; the review lands in Firestore as `pending` and
   only appears on the site after you flip it to `approved`.

Sign-in is **GitHub only** — no Google, no Microsoft, no Discord
providers. Until step 2 below is done, `window.CRIMSON_FIREBASE_CONFIG`
is `null`, the sign-in panel stays hidden, and the site behaves exactly
as it does today.

---

## What you need to supply

Four values from the Firebase console, pasted into
`assets/js/firebase-config.js`:

| Value | Where it comes from |
|---|---|
| `apiKey` | Project settings → Your apps → Web app → SDK setup and configuration |
| `authDomain` | Same screen (looks like `<project-id>.firebaseapp.com`) |
| `projectId` | Same screen |
| `appId` | Same screen |

`storageBucket` and `messagingSenderId` on that screen are optional —
the reviews code does not use them.

> The web `apiKey` is a public project identifier, not a secret. It is
> safe to commit in this repo; access is controlled by the Firestore
> security rules in step 5. Never commit a service-account JSON or any
> private key.

---

## Step 1 — Create the Firebase project

1. Go to <https://console.firebase.google.com> and sign in.
2. **Add project** → name it (e.g. `crimson-client`) → create.
   Google Analytics is not needed; you can turn it off.

## Step 2 — Register the web app and paste the config

1. In the project overview, click the web icon (`</>`) to add an app.
2. Nickname: `crimson-website`. You do **not** need Firebase Hosting —
   the site stays on GitHub Pages. Register the app.
3. Copy the `firebaseConfig` object it shows and paste the four values
   listed above into `assets/js/firebase-config.js`, replacing `null`:

   ```js
   window.CRIMSON_FIREBASE_CONFIG = {
     apiKey: "AIza...",
     authDomain: "crimson-client-xxxx.firebaseapp.com",
     projectId: "crimson-client-xxxx",
     appId: "1:1234567890:web:abcdef..."
   };
   ```

4. Commit and push that file. The sign-in panel appears on the live
   site as soon as the config is real (and steps 3–5 are done).

## Step 3 — Enable the GitHub sign-in provider

Firebase does not have its own GitHub accounts; it brokers a GitHub
OAuth app that you create once.

1. Firebase console → **Authentication** → **Get started** →
   **Sign-in method** → **GitHub** → **Enable**.
2. The form asks for a **Client ID** and **Client secret** from GitHub,
   and shows an **authorization callback URL** that looks like:

   ```
   https://<project-id>.firebaseapp.com/__/auth/handler
   ```

   Copy it — you need it in the next step.
3. In a new tab: GitHub → your avatar → **Settings** → **Developer
   settings** → **OAuth Apps** → **New OAuth App**:
   - **Application name:** `Crimson Client website`
   - **Homepage URL:** `https://randomcodermc.github.io/Crimson-Client/`
   - **Authorization callback URL:** paste the Firebase callback URL
     from step 2 exactly.
   - Register, then copy the **Client ID** and generate/copy a
     **Client secret**.
4. Back in Firebase, paste the Client ID and Client secret into the
   GitHub provider form and **Save**.

## Step 4 — Authorize the site's domain

Firebase console → **Authentication** → **Settings** →
**Authorized domains** → **Add domain**:

```
randomcodermc.github.io
```

(`localhost` is already there for testing. Without this step, sign-in
fails with `auth/unauthorized-domain`.)

## Step 5 — Create Firestore and publish the security rules

1. Firebase console → **Firestore Database** → **Create database** →
   start in **production mode** → create.
2. Open the **Rules** tab, replace everything with the rules below,
   and **Publish**:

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
         // read anyone else's pending or rejected review.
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

       // Everything else in the database is closed.
       match /{document=**} {
         allow read, write: if false;
       }
     }
   }
   ```

   These rules match exactly what the website sends and reads. It
   writes one document per reviewer at `reviews/<their Firebase uid>`
   with fields `name`, `username` (optional display name, may be an
   empty string), `rating`, `review`, `version`, `status: "pending"`,
   `uid`, `provider`, `createdAt` and `updatedAt` (both server
   timestamps; `createdAt` is preserved across edits). It reads
   `reviews` where `status == "approved"` (newest first) for the
   public list, plus the signed-in user's own document for editing.

## Step 6 — Test it

1. Open <https://randomcodermc.github.io/Crimson-Client/#reviews>
   (hard-refresh once so the new JS loads).
2. The sign-in panel is visible → **Sign in with GitHub** → popup →
   authorize the OAuth app.
3. Your name/avatar show in the panel, the name field is prefilled,
   and the submit button now says **Submit review**.
4. Submit a test review → the page says it is pending approval.
5. Firebase console → **Firestore Database** → `reviews` collection:
   your test document is there with `status: "pending"`. Its document
   ID is your Firebase uid (Authentication → Users shows it) — one
   document per reviewer.
6. Sign out and back in: your review loads into the form, the button
   says **Update review**, and saving an edit keeps the same document,
   sets `updatedAt`, and puts `status` back to `pending`.

---

## Moderating reviews

- Reviews live at `reviews/<reviewer's Firebase uid>` — one document
  per person. Reviewers can edit their own review from the site, but
  every edit resets its `status` to `pending`, so an edited review
  disappears from the site until you approve it again.
- **Approve / publish:** Firestore console → `reviews` → open the
  document → change `status` from `pending` to `approved`. It appears
  on the website on next page load.
- **Reject / hide:** change `status` to anything else (e.g.
  `rejected`), or delete the document. To hide an already-approved
  review, set its `status` back to `pending` or delete it.
- **Edit:** you can edit `name` / `username` / `rating` / `review` in
  the console; the site displays the edited values (`username` is
  shown when it is set, otherwise `name`).
- GitHub-issue reviews are moderated the old way (the
  `review-approved` label) and are displayed merged with Firestore
  reviews, newest first. Issue reviews carry a "View on GitHub" link;
  sign-in reviews are marked "via GitHub sign-in".

## Turning it off again

Set `window.CRIMSON_FIREBASE_CONFIG = null;` in
`assets/js/firebase-config.js` and push. The sign-in panel disappears
and reviews go back to the GitHub-issue flow only. (Approved Firestore
reviews will also stop loading, since reads go through the same
config — unapprove nothing, they are just not fetched.)
