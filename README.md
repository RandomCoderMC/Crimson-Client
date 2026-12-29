# Crimson Client website

Static GitHub Pages site for Crimson Client, created by RandomCoderMC.
Live site: https://randomcodermc.github.io/Crimson-Client/

## Reviews sign-in (Firebase, GitHub sign-in — optional)

Reviewers can also sign in with GitHub (Firebase Auth) and submit
reviews directly on the page into Firestore, where they stay `pending`
until approved in the console. This is **off** until a Firebase web
config is pasted into `assets/js/firebase-config.js`. Full setup:
**[FIREBASE-SETUP.md](FIREBASE-SETUP.md)**. The GitHub Issues flow
below always works and stays as the fallback.

## Reviews backend (GitHub Issues)

Reviews are real GitHub issues in this repository — there is no separate
review server and no fake testimonials.

How it works:

1. The website review form (`assets/js/reviews.js`) opens a prefilled
   GitHub issue using `.github/ISSUE_TEMPLATE/review.yml`, with the
   reviewer's name, rating (1–5), review text, and Crimson version.
   A GitHub account is required to submit. The form text is also kept
   as a draft in the reviewer's own browser only.
2. The issue form automatically applies the **`review-pending`** label.
   (The website also sends a `labels=review-pending` URL parameter as a
   fallback, but GitHub only honors that parameter for accounts with
   write access — the issue template is what labels public submissions.)
3. The website fetches open issues labeled **`review-approved`** from
   the public GitHub API, parses name / rating / review / date, and
   displays them. Reviewer text is rendered as plain text, never HTML.
   If there are no approved reviews, or GitHub is unreachable or
   rate-limiting, the section shows "No reviews yet".

### One-time GitHub setup

Create these two labels in the repository
(GitHub → Issues → Labels → New label):

- `review-pending` — suggested color `#d29922` (yellow)
- `review-approved` — suggested color `#238636` (green)

The labels must exist before the issue template can apply
`review-pending` and before moderation can apply `review-approved`.
Issues must also be enabled for the repository.

### Moderating reviews

- **Publish a review:** open the pending review issue and add the
  `review-approved` label. Optionally remove `review-pending`.
  Keep the issue **open** — only open, approved issues are displayed.
- **Hide a review:** remove the `review-approved` label, or close the
  issue. Either one removes it from the website.
- **Reject spam/abuse:** close the issue without approving it.
- Approved reviews may be cached in a visitor's browser for up to
  2 minutes, so publishing/hiding can take that long to show for
  someone who just loaded the page.

Keep the issue body in the template's format
(`### Your name`, `### Rating`, `### Review`) or the structured
fallback format (`Name:`, `Rating: n/5`, `Review:`) so the website
can parse it. Editing the name/rating/review in the issue body edits
what the website displays.

## Download counting (GitHub only)

Download counts are **not** faked: if the GitHub API can't be reached,
the site shows `—`.

- Downloads are hosted as **GitHub Release assets** (release tag
  `v5.0.0` on `RandomCoderMC/Crimson-Client`); every download button
  links straight to the release asset.
- `assets/js/counters.js` fetches the public Releases API
  (`api.github.com/repos/RandomCoderMC/Crimson-Client/releases`, no key,
  no backend) and sums every asset's `download_count` across all
  releases into the lifetime total. The result is cached in
  sessionStorage for 10 minutes to stay under the unauthenticated
  rate limit.
- GitHub only provides a **lifetime** total — there is no
  past-30-days breakdown, and the site makes no 30-day claim.
- The old Cloudflare Worker counter in `counter-worker/` is retired
  and unused; nothing points at it anymore.

## Updating for a new Crimson build

Update the version, injector, module count, download files, file
sizes, and real SHA-256 checksums on the site, and publish the files
(including the source zip) as assets on a new GitHub Release, updating
the release tag in the download links so the buttons, sizes, and
checksums always match the shipped build.
