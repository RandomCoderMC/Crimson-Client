/* Crimson reviews backend: GitHub Issues in RandomCoderMC/Crimson-Client.
 *
 * Submit: the form opens a prefilled GitHub issue (issue form template
 * .github/ISSUE_TEMPLATE/review.yml, which auto-applies the
 * "review-pending" label; the labels= URL parameter is also sent as a
 * fallback for accounts with write access). Nothing is published by
 * submitting alone.
 *
 * Publish: only OPEN issues carrying the "review-approved" label are
 * fetched from the public GitHub API and displayed. Removing that label
 * or closing the issue hides the review again. No fake reviews: when
 * there are none (or the API is unreachable / rate-limited) the section
 * falls back to "No reviews yet".
 *
 * All reviewer-supplied text is rendered with textContent, never
 * innerHTML, so issue bodies cannot inject markup into the page.
 */
(function () {
  "use strict";

  var REPO = "RandomCoderMC/Crimson-Client";
  var PENDING_LABEL = "review-pending";
  var APPROVED_LABEL = "review-approved";
  var VERSION = "Crimson 4.7.0";
  var API_URL =
    "https://api.github.com/repos/" + REPO +
    "/issues?state=open&labels=" + encodeURIComponent(APPROVED_LABEL) +
    "&per_page=100&sort=created&direction=desc";
  var DRAFT_KEY = "crimson-review-draft";
  var CACHE_KEY = "crimson-approved-reviews-cache-v1";
  var CACHE_TTL_MS = 2 * 60 * 1000;
  var FOOTER_MARKER = "Submitted from the Crimson website review form.";

  function cleanLine(value, max) {
    return String(value == null ? "" : value)
      .replace(/[\r\n]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max || 80);
  }

  function cleanBody(value, max) {
    return String(value == null ? "" : value)
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\r\n?/g, "\n")
      .trim()
      .slice(0, max || 2000);
  }

  /* Structured body used for the plain (non-template) issue fallback. */
  function buildIssueBody(name, rating, review) {
    return [
      "<!-- crimson-review:v1 -->",
      "Name: " + cleanLine(name, 40),
      "Rating: " + rating + "/5",
      "Version: " + VERSION,
      "",
      "Review:",
      cleanBody(review, 600),
      "",
      "---",
      FOOTER_MARKER +
        " Add the \"" + APPROVED_LABEL + "\" label to publish it on the website;" +
        " remove the label or close this issue to hide it."
    ].join("\n");
  }

  function buildIssueUrl(name, rating, review) {
    var params = new URLSearchParams();
    /* Issue-form template: auto-applies review-pending on submit and
       prefills fields by their ids (name / rating / review / version). */
    params.set("template", "review.yml");
    params.set("title", "Review: " + cleanLine(name, 40) + " (" + rating + "/5)");
    params.set("labels", PENDING_LABEL);
    params.set("name", cleanLine(name, 40));
    params.set("rating", String(rating));
    params.set("review", cleanBody(review, 600));
    params.set("version", VERSION);
    /* Plain-issue fallback if the template is unavailable. */
    params.set("body", buildIssueBody(name, rating, review));
    return "https://github.com/" + REPO + "/issues/new?" + params.toString();
  }

  function sectionAfter(body, headingPattern) {
    var match = body.match(headingPattern);
    if (!match) return "";
    var rest = body.slice(match.index + match[0].length);
    var next = rest.search(/\n#{1,6}\s/);
    if (next !== -1) rest = rest.slice(0, next);
    return rest.trim();
  }

  /* Parse one GitHub issue into a review, or null if it is not a
     well-formed approved review. Supports both the issue-form body
     (### Your name / ### Rating / ### Review) and the structured
     Name:/Rating:/Review: fallback body. */
  function parseIssue(issue) {
    if (!issue || issue.pull_request) return null;
    var labels = (issue.labels || []).map(function (label) {
      return typeof label === "string" ? label : label && label.name;
    });
    if (labels.indexOf(APPROVED_LABEL) === -1) return null;

    var body = String(issue.body || "").replace(/\r\n?/g, "\n");

    var name =
      sectionAfter(body, /^#{1,6}\s*Your name\s*$/m) ||
      (body.match(/^Name:\s*(.+)$/m) || [])[1] ||
      (String(issue.title || "").match(/^Review:\s*(.+?)(?:\s*\(\d\/5\))?$/) || [])[1] ||
      (issue.user && issue.user.login) ||
      "";
    name = cleanLine(name, 80);

    var ratingText =
      sectionAfter(body, /^#{1,6}\s*Rating(?:\s*\(1-5\))?\s*$/m) ||
      (body.match(/^Rating:\s*([1-5])\b/m) || [])[1] ||
      "";
    var rating = parseInt(String(ratingText).match(/[1-5]/) || "", 10);
    if (!name || !(rating >= 1 && rating <= 5)) return null;

    var review =
      sectionAfter(body, /^#{1,6}\s*Review\s*$/m) ||
      sectionAfter(body, /^Review:\s*$/m);
    review = cleanBody(review, 2000);
    var footerAt = review.indexOf(FOOTER_MARKER);
    if (footerAt !== -1) {
      review = review.slice(0, footerAt).replace(/\n-{3,}\s*$/, "").trim();
    }
    if (!review) return null;

    var url = String(issue.html_url || "");
    if (!/^https:\/\/github\.com\/RandomCoderMC\/Crimson-Client\/issues\/\d+$/.test(url)) {
      url = "";
    }

    return {
      name: name,
      rating: rating,
      review: review,
      date: issue.created_at || "",
      url: url
    };
  }

  function parseIssues(issues) {
    if (!Array.isArray(issues)) return [];
    return issues.map(parseIssue).filter(Boolean);
  }

  var api = {
    REPO: REPO,
    PENDING_LABEL: PENDING_LABEL,
    APPROVED_LABEL: APPROVED_LABEL,
    API_URL: API_URL,
    buildIssueBody: buildIssueBody,
    buildIssueUrl: buildIssueUrl,
    parseIssue: parseIssue,
    parseIssues: parseIssues
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document === "undefined") return;

  var form = document.getElementById("reviewForm");
  var list = document.getElementById("reviewsList");
  var empty = document.getElementById("reviewsEmpty");
  var status = document.getElementById("reviewsStatus");
  var submitStatus = document.getElementById("reviewSubmitStatus");
  var clearDraft = document.getElementById("reviewClearDraft");
  if (!list) return;

  function setStatus(text) {
    if (status) status.textContent = text || "";
  }

  function render(reviews) {
    list.textContent = "";
    reviews.forEach(function (review) {
      var card = document.createElement("article");
      card.className = "review-card";

      var head = document.createElement("div");
      head.className = "review-card-head";
      var title = document.createElement("h3");
      title.textContent = review.name;
      var stars = document.createElement("p");
      stars.className = "review-stars";
      stars.textContent =
        "★".repeat(review.rating) + "☆".repeat(5 - review.rating);
      stars.setAttribute("aria-label", review.rating + " out of 5 stars");
      head.append(title, stars);

      var body = document.createElement("p");
      body.className = "review-text";
      body.textContent = review.review;

      var meta = document.createElement("p");
      meta.className = "review-meta";
      var when = review.date ? new Date(review.date) : null;
      var dateText =
        when && !isNaN(when)
          ? when.toLocaleDateString(undefined, {
              year: "numeric",
              month: "short",
              day: "numeric"
            })
          : "";
      meta.textContent = dateText ? "Reviewed " + dateText : "Approved review";
      if (review.url) {
        meta.append(document.createTextNode(" · "));
        var link = document.createElement("a");
        link.href = review.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "View on GitHub";
        meta.append(link);
      }

      card.append(head, body, meta);
      list.append(card);
    });
    if (empty) empty.hidden = reviews.length > 0;
  }

  function readCache() {
    try {
      var cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (cached && Array.isArray(cached.reviews)) return cached;
    } catch (e) { /* ignore */ }
    return null;
  }

  function writeCache(reviews) {
    try {
      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({ savedAt: Date.now(), reviews: reviews })
      );
    } catch (e) { /* ignore */ }
  }

  async function loadReviews() {
    var cached = readCache();
    if (cached && Date.now() - cached.savedAt < CACHE_TTL_MS) {
      render(cached.reviews);
      setStatus("");
      return;
    }
    setStatus("Loading approved reviews…");
    try {
      var response = await fetch(API_URL, {
        headers: {
          accept: "application/vnd.github+json",
          "x-github-api-version": "2022-11-28"
        }
      });
      if (!response.ok) {
        var rateLimited =
          response.status === 429 ||
          (response.status === 403 &&
            response.headers.get("x-ratelimit-remaining") === "0");
        throw new Error(rateLimited ? "rate-limited" : "http-" + response.status);
      }
      var reviews = parseIssues(await response.json());
      writeCache(reviews);
      render(reviews);
      setStatus("");
    } catch (error) {
      if (cached) {
        render(cached.reviews);
        setStatus("Showing the last loaded approved reviews; GitHub could not be reached just now.");
      } else {
        render([]);
        setStatus(
          error && error.message === "rate-limited"
            ? "GitHub is rate-limiting review requests right now, so approved reviews could not be loaded. Please try again later."
            : "Approved reviews could not be loaded from GitHub right now. Please try again later."
        );
      }
    }
  }

  /* Draft only: the form is kept in this browser until the reviewer
     finishes submitting the prefilled issue on GitHub. */
  function saveDraft() {
    if (!form) return;
    try {
      var data = new FormData(form);
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          name: String(data.get("name") || ""),
          rating: String(data.get("rating") || ""),
          review: String(data.get("review") || "")
        })
      );
    } catch (e) { /* ignore */ }
  }

  function restoreDraft() {
    if (!form) return;
    try {
      var draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (!draft) return;
      if (draft.name) form.elements.name.value = draft.name;
      if (draft.rating) form.elements.rating.value = draft.rating;
      if (draft.review) form.elements.review.value = draft.review;
    } catch (e) { /* ignore */ }
  }

  if (form) {
    restoreDraft();
    form.addEventListener("input", saveDraft);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(form);
      var name = cleanLine(data.get("name"), 40);
      var rating = parseInt(data.get("rating"), 10);
      var review = cleanBody(data.get("review"), 600);
      if (!name || !(rating >= 1 && rating <= 5) || !review) return;
      saveDraft();
      var url = buildIssueUrl(name, rating, review);
      var opened = window.open(url, "_blank", "noopener");
      if (submitStatus) {
        submitStatus.textContent = "";
        submitStatus.append(
          document.createTextNode(
            opened
              ? "GitHub opened in a new tab. Submit the prefilled issue there to send your review for approval. It appears here after the \"" +
                  APPROVED_LABEL + "\" label is added. "
              : "Your browser blocked the GitHub tab. "
          )
        );
        var link = document.createElement("a");
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Open the prefilled GitHub review issue";
        submitStatus.append(link, document.createTextNode("."));
      }
    });
  }

  if (clearDraft && form) {
    clearDraft.addEventListener("click", function () {
      try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ }
      form.reset();
      if (submitStatus) submitStatus.textContent = "Draft cleared.";
    });
  }

  loadReviews();
})();
