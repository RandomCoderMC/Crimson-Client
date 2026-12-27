# Crimson Client website

Static GitHub Pages site for Crimson Client, created by RandomCoderMC.
Live site: https://randomcodermc.github.io/Crimson-Client/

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

## Download counter backend

Download counts are **not** faked: until a counter backend is deployed
and connected, the site shows `—`.

- Current state: `counter-worker/worker.js` is a Cloudflare Worker + KV
  counter (lifetime + past 30 days, per file and total). It still needs
  deployment (`counter-worker/wrangler.toml.example` has the setup),
  then `COUNTER_API_BASE` in `assets/js/counters.js` must be set to the
  deployed Worker URL.
- GitHub-based alternative: GitHub only counts downloads for
  **Release assets** (`download_count` in the Releases API), and only
  as a lifetime total — there is no past-30-days breakdown. The current
  downloads are plain files in this repository's `downloads/` folder,
  which GitHub does not count. Moving the downloads to GitHub Releases
  could provide a real lifetime number, but past-30-days still needs
  the Worker (or daily snapshots of the release counts), so the Worker
  remains the planned backend for both numbers.

## Updating for a new Crimson build

Update the version, injector, module count, download files, file
sizes, and real SHA-256 checksums on the site, and replace the files in
`downloads/` (including the source zip) so the buttons, sizes, and
checksums always match the shipped build.
