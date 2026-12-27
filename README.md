# Crimson Client website

Static GitHub Pages site for Crimson Client 4.6.3.

Built by RandomCoderMC

## Files

- `index.html` — page content
- `styles.css` — dark crimson glassy styling
- `script.js` — mobile nav and download-counter client
- `downloads/` — actual Crimson 4.6.3 deliverables linked by the page
  - `crimson-injector-2.2.82.exe`
  - `crimson-client-4.6.3+26.4.jar`
  - `crimson-client-4.6.3+26.3.jar`
  - `crimson-client-4.6.3+26.2.jar`
- `counter-worker/` — optional Cloudflare Worker + KV download counter

The Discord button is a placeholder (`href="#"`) until a real invite link is provided.

## Publish on GitHub Pages

1. Create a public GitHub repository, for example `crimson-client`.
2. Upload the contents of this folder to the repository root. `index.html` must be at the root, with `styles.css`, `script.js`, and `downloads/` beside it.
3. Open the repository on GitHub.
4. Go to **Settings → Pages**.
5. Under **Build and deployment**, choose **Deploy from a branch**.
6. Choose the `main` branch and `/ (root)` folder, then save.
7. Wait for GitHub Pages to publish, then open the Pages URL shown in Settings.

If the repository is named `YOUR-USERNAME.github.io`, the site publishes at `https://YOUR-USERNAME.github.io/`. Any other public repository name publishes under `https://YOUR-USERNAME.github.io/REPO-NAME/`.

## Download counting: lifetime and past 30 days

GitHub Pages is static hosting, so it cannot count downloads by itself. This site includes a small counter backend design using a Cloudflare Worker and KV:

- `POST /download?file=injector` records one download-button click for a file.
- `GET /counts` returns lifetime and past-30-days totals for every file.
- The page displays those totals beside each download.
- If the counter API is not configured, the page shows `—` instead of invented numbers.
- Download buttons still download the actual file if the counter API fails. Counting is best-effort only.

Privacy: the counter stores only aggregate click counts by file and UTC day. It does not store names, emails, IP addresses, user agents, or account information.

Caveat: this counts download-button clicks, not verified completed downloads. Repeat clicks and bots can inflate the numbers. For stronger numbers, host release files on GitHub Releases and use GitHub’s asset download counts, or put downloads behind a server/CDN whose logs you control.

### Deploy the counter

1. Install Wrangler or use `npx wrangler`.
2. Create a KV namespace:

   ```sh
   cd counter-worker
   npx wrangler kv namespace create COUNTERS
   ```

3. Copy `wrangler.toml.example` to `wrangler.toml` and paste the KV namespace ID.
4. Optionally set `ALLOWED_ORIGIN` to your GitHub Pages origin, for example `https://YOUR-USERNAME.github.io`.
5. Deploy:

   ```sh
   npx wrangler deploy
   ```

6. Copy the deployed Worker URL.
7. In `script.js`, set:

   ```js
   const COUNTER_API_BASE = "https://crimson-download-counter.YOUR-SUBDOMAIN.workers.dev";
   ```

8. Commit and push the updated `script.js` to GitHub Pages.

## File-size and browser-warning notes

- GitHub blocks files larger than 100 MB in normal Git repositories, and GitHub Pages sites have published-site size and bandwidth limits. The current injector is about 7.0 MiB and each jar is about 2.4 MiB, so the current files fit comfortably.
- Chrome and Windows may warn about `crimson-injector-2.2.82.exe` because it is an unsigned executable. Code signing and download reputation are the real fixes; zipping the file may change the browser prompt but does not remove SmartScreen or Defender checks after extraction.
- The page lists SHA-256 hashes so downloaders can verify the exact files.

## Local preview

From this folder:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/`. Download buttons link to relative files in `downloads/`, so they work locally and on GitHub Pages.
