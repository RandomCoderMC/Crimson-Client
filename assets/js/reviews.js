/* Crimson reviews backends.
 *
 * 1) GitHub Issues in RandomCoderMC/Crimson-Client (always available).
 *
 * Submit: the form opens a prefilled GitHub issue (issue form template
 * .github/ISSUE_TEMPLATE/review.yml, which auto-applies the
 * "review-pending" label; the labels= URL parameter is also sent as a
 * fallback for accounts with write access). Nothing is published by
 * submitting alone.
 *
 * Publish: only OPEN issues carrying the "review-approved" label are
 * fetched from the public GitHub API and displayed. Removing that label
 * or closing the issue hides the review again.
 *
 * 2) Firebase / Firestore (only when window.CRIMSON_FIREBASE_CONFIG is
 * set in assets/js/firebase-config.js — see FIREBASE-SETUP.md).
 *
 * A sign-in panel (Firebase Auth: the GitHub provider, or a
 * username/password account handled by assets/js/accounts.js) lets
 * reviewers submit straight from this page. One review per person: the
 * review is stored in the Firestore "reviews" collection in a document
 * whose ID is the reviewer's Firebase uid, with status "pending", and
 * only appears here after it is flipped to "approved" in the console.
 * Signing in loads that document (if it exists) and prefills the form,
 * so submitting again edits the same review instead of adding a
 * second one; every save sets status back to "pending" (edits need
 * re-approval) and keeps the original createdAt. An optional username
 * can be stored on the review as "username" and is then used as the
 * displayed name in place of "name". The Firestore security rules that
 * enforce all of this (owner-only read/write of the uid document,
 * status must stay "pending" on create and update, field validation,
 * public read only where status == "approved") are written out in
 * FIREBASE-SETUP.md, step 5.
 * Approved Firestore reviews are merged with the approved GitHub-issue
 * reviews above. If the config is missing, the SDK fails to load, or
 * Firebase errors, everything silently stays on the GitHub flow.
 *
 * No fake reviews: when there are none (or a backend is unreachable /
 * rate-limited) the section falls back to "No reviews yet".
 *
 * All reviewer-supplied text is rendered with textContent, never
 * innerHTML, so review text cannot inject markup into the page.
 */
(function () {
  "use strict";

  var REPO = "RandomCoderMC/Crimson-Client";
  var PENDING_LABEL = "review-pending";
  var APPROVED_LABEL = "review-approved";
  var VERSION = "Crimson 5.0.1";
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
  var submitBtn = document.getElementById("reviewSubmitBtn");
  var viaGithubBtn = document.getElementById("reviewViaGithub");
  var noteGithub = document.getElementById("reviewNoteGithub");
  var noteFirebase = document.getElementById("reviewNoteFirebase");
  var authPanel = document.getElementById("reviewAuth");
  var authSignedOut = document.getElementById("reviewAuthSignedOut");
  var authSignedIn = document.getElementById("reviewAuthSignedIn");
  var authStatus = document.getElementById("reviewAuthStatus");
  var authName = document.getElementById("reviewAuthName");
  var authAvatar = document.getElementById("reviewAuthAvatar");
  var signInGithubBtn = document.getElementById("signInGithub");
  var signOutBtn = document.getElementById("reviewSignOut");
  var acctForm = document.getElementById("acctUserForm");
  var acctUsername = document.getElementById("acctUsername");
  var acctPassword = document.getElementById("acctPassword");
  var acctSubmitBtn = document.getElementById("acctSubmitBtn");
  var acctModeToggle = document.getElementById("acctModeToggle");
  var acctDeleteWarning = document.getElementById("acctDeleteWarning");
  var usernameInput = document.getElementById("reviewUsername");
  var existingStatus = document.getElementById("reviewExistingStatus");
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
      if (review.providerLabel) {
        meta.append(document.createTextNode(" · " + review.providerLabel));
      }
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

  /* Approved reviews from both backends, merged newest-first. The
     GitHub list and the Firestore list load independently; whichever
     arrives (or is cached) is rendered through renderMerged(). */
  var githubReviews = [];
  var firestoreReviews = null; // null = Firestore not loaded / disabled

  function mergedReviews() {
    var all = githubReviews.slice();
    if (Array.isArray(firestoreReviews)) all = all.concat(firestoreReviews);
    all.sort(function (a, b) {
      var ta = a.date ? new Date(a.date).getTime() : 0;
      var tb = b.date ? new Date(b.date).getTime() : 0;
      return (isNaN(tb) ? 0 : tb) - (isNaN(ta) ? 0 : ta);
    });
    return all;
  }

  function renderMerged() {
    render(mergedReviews());
  }

  async function loadReviews() {
    var cached = readCache();
    if (cached && Date.now() - cached.savedAt < CACHE_TTL_MS) {
      githubReviews = cached.reviews;
      renderMerged();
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
      githubReviews = reviews;
      renderMerged();
      setStatus("");
    } catch (error) {
      if (cached) {
        githubReviews = cached.reviews;
        renderMerged();
        setStatus("Showing the last loaded approved reviews; GitHub could not be reached just now.");
      } else if (Array.isArray(firestoreReviews) && firestoreReviews.length) {
        renderMerged();
        setStatus("");
      } else {
        renderMerged();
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

  function readForm() {
    if (!form) return null;
    var data = new FormData(form);
    var name = cleanLine(data.get("name"), 40);
    var rating = parseInt(data.get("rating"), 10);
    var review = cleanBody(data.get("review"), 600);
    if (!name || !(rating >= 1 && rating <= 5) || !review) return null;
    return { name: name, rating: rating, review: review };
  }

  /* The original submit path: open a prefilled GitHub issue. Used as
     the only path when Firebase is not configured, and kept as the
     "via GitHub" secondary path when it is. */
  function submitViaGithub(name, rating, review) {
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
  }

  if (form) {
    restoreDraft();
    form.addEventListener("input", saveDraft);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var values = readForm();
      if (!values) return;
      if (firebaseState.mode === "ready" && firebaseState.user) {
        submitToFirestore(values.name, values.rating, values.review);
        return;
      }
      if (firebaseState.mode === "ready") {
        /* Firebase is on but the visitor is signed out: point them at
           the sign-in panel instead of silently using the issue flow. */
        if (submitStatus) {
          submitStatus.textContent =
            "Sign in above to submit your review — or use “Submit via a GitHub issue instead”.";
        }
        if (authPanel) {
          authPanel.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        return;
      }
      submitViaGithub(values.name, values.rating, values.review);
    });
  }

  if (viaGithubBtn && form) {
    viaGithubBtn.addEventListener("click", function () {
      var values = readForm();
      if (!values) {
        if (submitStatus) {
          submitStatus.textContent =
            "Fill in your name, a rating, and your review first — then this opens the prefilled GitHub issue.";
        }
        return;
      }
      submitViaGithub(values.name, values.rating, values.review);
    });
  }

  if (clearDraft && form) {
    clearDraft.addEventListener("click", function () {
      try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ }
      form.reset();
      if (submitStatus) submitStatus.textContent = "Draft cleared.";
    });
  }

  /* ------------------------------------------------------------------ */
  /* Firebase backend: GitHub sign-in + Firestore reviews.              */
  /*                                                                    */
  /* Active only when window.CRIMSON_FIREBASE_CONFIG is set (see        */
  /* assets/js/firebase-config.js and FIREBASE-SETUP.md). Any failure   */
  /* — no config, SDK blocked, bad config — leaves the GitHub-issue     */
  /* flow exactly as it was; the sign-in panel simply never appears.    */
  /* ------------------------------------------------------------------ */
  var FIREBASE_SDK_BASE = "https://www.gstatic.com/firebasejs/10.12.5/";
  var firebaseState = { mode: "off", user: null, auth: null, db: null, existing: null };

  function setAuthStatus(text) {
    if (authStatus) authStatus.textContent = text || "";
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = function () { resolve(); };
      script.onerror = function () { reject(new Error("sdk-load-failed")); };
      document.head.appendChild(script);
    });
  }

  /* Firestore document -> the same review shape parseIssue returns. */
  function parseFirestoreReview(doc) {
    var d = (doc && doc.data && doc.data()) || {};
    /* The optional username, when set, is the displayed name. */
    var name = cleanLine(d.username, 80) || cleanLine(d.name, 80);
    var rating = parseInt(d.rating, 10);
    var review = cleanBody(d.review, 2000);
    if (!name || !(rating >= 1 && rating <= 5) || !review) return null;
    var date = "";
    if (d.createdAt && typeof d.createdAt.toDate === "function") {
      var when = d.createdAt.toDate();
      if (when && !isNaN(when)) date = when.toISOString();
    }
    return {
      name: name,
      rating: rating,
      review: review,
      date: date,
      url: "",
      /* The label comes from the review document's own stored
         provider, so a review keeps rendering correctly even after
         its author's account no longer exists. */
      providerLabel: d.provider === "password"
        ? "via username sign-in"
        : "via GitHub sign-in"
    };
  }

  function loadFirestoreReviews() {
    if (!firebaseState.db) return;
    firebaseState.db
      .collection("reviews")
      .where("status", "==", "approved")
      .limit(100)
      .get()
      .then(function (snapshot) {
        var out = [];
        snapshot.forEach(function (doc) {
          var parsed = parseFirestoreReview(doc);
          if (parsed) out.push(parsed);
        });
        firestoreReviews = out;
        renderMerged();
        setStatus("");
      })
      .catch(function () {
        /* Rules not published yet, project unreachable, etc. — the
           GitHub-issue reviews still render on their own. */
        if (firestoreReviews === null) firestoreReviews = [];
        renderMerged();
      });
  }

  /* Note shown in the signed-in panel when the visitor already has a
     review: its current status, and that editing sends it back for
     approval. Rendered with textContent only. */
  function showExistingNote() {
    if (!existingStatus) return;
    var existing = firebaseState.existing;
    if (!existing) {
      existingStatus.hidden = true;
      existingStatus.textContent = "";
      return;
    }
    var state =
      existing.status === "approved"
        ? "approved and shown on this page"
        : existing.status === "pending"
          ? "pending approval"
          : "currently \"" + cleanLine(existing.status, 20) + "\"";
    existingStatus.textContent =
      "You already have a review — it is " + state +
      ". You can edit it below; saving sends it back for approval before it shows again.";
    existingStatus.hidden = false;
  }

  /* Load the signed-in user's own review document (ID = their uid),
     if any, and prefill the form with it so the form edits that one
     review instead of creating another. */
  function loadOwnReview(user) {
    if (!user || !firebaseState.db) return;
    firebaseState.db
      .collection("reviews")
      .doc(user.uid)
      .get()
      .then(function (snap) {
        if (firebaseState.user !== user) return; // signed out meanwhile
        if (!snap.exists) {
          firebaseState.existing = null;
          showExistingNote();
          return;
        }
        var d = snap.data() || {};
        firebaseState.existing = d;
        if (usernameInput) {
          usernameInput.value = cleanLine(d.username, 40);
        }
        if (form) {
          if (form.elements.name && d.name) {
            form.elements.name.value = cleanLine(d.name, 40);
          }
          if (form.elements.rating && d.rating) {
            form.elements.rating.value = String(parseInt(d.rating, 10) || "");
          }
          if (form.elements.review && d.review) {
            form.elements.review.value = cleanBody(d.review, 600);
          }
        }
        if (submitBtn) submitBtn.textContent = "Update review";
        showExistingNote();
      })
      .catch(function () {
        /* Rules not published yet, project unreachable, etc. — leave
           the form as a fresh submit; saving still targets the same
           uid document, so no duplicate can be created. */
      });
  }

  /* One review per person: the review always lives in the document
     whose ID is the user's uid, so submitting again updates that same
     document. Every save resets status to "pending" (edits need
     re-approval), stamps updatedAt, and keeps the original createdAt. */
  function submitToFirestore(name, rating, review) {
    var user = firebaseState.user;
    if (!user || !firebaseState.db) return;
    var existing = firebaseState.existing;
    var isUpdate = !!existing;
    var username = usernameInput ? cleanLine(usernameInput.value, 40) : "";
    if (submitBtn) submitBtn.disabled = true;
    if (submitStatus) {
      submitStatus.textContent = isUpdate
        ? "Saving your updated review…"
        : "Sending your review…";
    }
    firebaseState.db
      .collection("reviews")
      .doc(user.uid)
      .set({
        name: name,
        username: username,
        rating: rating,
        review: review,
        version: VERSION,
        status: "pending",
        uid: user.uid,
        provider: reviewProviderId(user),
        createdAt:
          isUpdate && existing.createdAt
            ? existing.createdAt
            : firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      })
      .then(function () {
        if (submitStatus) {
          submitStatus.textContent = isUpdate
            ? "Thanks — your review was updated and is pending approval again. It will appear here once it is approved."
            : "Thanks — your review was sent and is pending approval. It will appear here once it is approved.";
        }
        try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ }
        /* Refresh the local copy from the server so createdAt and the
           status note are exact for the next edit. The form keeps the
           saved values, ready to edit again. */
        loadOwnReview(user);
      })
      .catch(function () {
        if (submitStatus) {
          submitStatus.textContent =
            "Your review could not be sent just now. Please try again, or use “Submit via a GitHub issue instead”.";
        }
      })
      .then(function () {
        if (submitBtn) submitBtn.disabled = false;
      });
  }

  /* Which sign-in method the review is credited to: "password" for
     username accounts, "github.com" for GitHub accounts. Stored on
     the review document itself. */
  function reviewProviderId(user) {
    var providers = (user && user.providerData) || [];
    for (var i = 0; i < providers.length; i++) {
      if (providers[i] && providers[i].providerId) {
        return providers[i].providerId;
      }
    }
    return "github.com";
  }

  /* Display name for the signed-in panel. Username accounts carry
     their username as the Auth displayName; never show the synthetic
     email accounts.js maps usernames to. */
  function accountDisplayName(user) {
    if (window.CrimsonAccounts && window.CrimsonAccounts.displayNameFor) {
      return window.CrimsonAccounts.displayNameFor(user);
    }
    return user.displayName || user.email || "Signed in";
  }

  function signInWithGithub() {
    if (!firebaseState.auth) return;
    setAuthStatus("");
    var provider = new firebase.auth.GithubAuthProvider();
    firebaseState.auth.signInWithPopup(provider).catch(function (error) {
      var code = (error && error.code) || "";
      if (code === "auth/popup-blocked") {
        /* Popups are commonly blocked on mobile; the redirect flow
           returns to this page and onAuthStateChanged picks it up. */
        firebaseState.auth.signInWithRedirect(provider);
      } else if (code === "auth/popup-closed-by-user" ||
                 code === "auth/cancelled-popup-request") {
        setAuthStatus("Sign-in was cancelled.");
      } else if (code === "auth/account-exists-with-different-credential") {
        setAuthStatus("That GitHub account is already connected to this site in a different way. Try the GitHub issue option below the form instead.");
      } else if (code === "auth/unauthorized-domain") {
        setAuthStatus("This domain is not authorized for sign-in yet, so GitHub sign-in cannot run here.");
      } else {
        setAuthStatus("Sign-in failed just now. Please try again.");
      }
    });
  }

  function onAuthChanged(user) {
    firebaseState.user = user || null;
    if (!authPanel) return;
    if (user) {
      if (authSignedOut) authSignedOut.hidden = true;
      if (authSignedIn) authSignedIn.hidden = false;
      if (authName) {
        authName.textContent = accountDisplayName(user);
      }
      if (authAvatar) {
        if (user.photoURL) {
          authAvatar.src = user.photoURL;
          authAvatar.hidden = false;
        } else {
          authAvatar.hidden = true;
          authAvatar.removeAttribute("src");
        }
      }
      /* Prefill the name from the account, but never overwrite text
         the visitor (or a restored draft) already put there. */
      if (form && form.elements.name && !form.elements.name.value && user.displayName) {
        form.elements.name.value = cleanLine(user.displayName, 40);
      }
      if (submitBtn) submitBtn.textContent = "Submit review";
      setAuthStatus("");
      /* One review per person: load theirs (if any) and prefill the
         form, switching the button to "Update review". */
      loadOwnReview(user);
    } else {
      firebaseState.existing = null;
      if (usernameInput) usernameInput.value = "";
      showExistingNote();
      if (authSignedOut) authSignedOut.hidden = false;
      if (authSignedIn) authSignedIn.hidden = true;
      if (submitBtn) submitBtn.textContent = "Sign in to submit a review";
    }
  }

  /* Username/password sign-in + sign-up in this panel, handled by
     assets/js/accounts.js (passwords go only to Firebase Auth). On
     success the shared auth session changes and onAuthChanged above
     swaps this panel to its signed-in state. */
  var acctMode = "signin"; // "signin" | "signup"

  function setAcctMode(mode) {
    acctMode = mode;
    if (acctSubmitBtn) {
      acctSubmitBtn.textContent = mode === "signup" ? "Create account" : "Sign in";
    }
    if (acctModeToggle) {
      acctModeToggle.textContent = mode === "signup"
        ? "Already have an account? Sign in"
        : "New here? Create an account";
    }
    if (acctPassword) {
      acctPassword.autocomplete = mode === "signup"
        ? "new-password"
        : "current-password";
    }
    if (acctDeleteWarning) {
      acctDeleteWarning.hidden = mode !== "signup";
    }
  }

  function setupAccountForm() {
    if (!acctForm) return;
    if (acctModeToggle) {
      acctModeToggle.addEventListener("click", function () {
        setAcctMode(acctMode === "signup" ? "signin" : "signup");
        setAuthStatus("");
        if (acctUsername) acctUsername.focus();
      });
    }
    acctForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!window.CrimsonAccounts) {
        setAuthStatus("Accounts are not available right now.");
        return;
      }
      var username = acctUsername ? acctUsername.value : "";
      var password = acctPassword ? acctPassword.value : "";
      if (acctSubmitBtn) acctSubmitBtn.disabled = true;
      setAuthStatus(acctMode === "signup" ? "Creating your account…" : "Signing in…");
      var action = acctMode === "signup"
        ? window.CrimsonAccounts.signUp(username, password)
        : window.CrimsonAccounts.signIn(username, password);
      action.then(function () {
        if (acctPassword) acctPassword.value = "";
        setAuthStatus("");
      }).catch(function (error) {
        setAuthStatus(
          (error && error.message) || "That did not work. Please try again."
        );
      }).then(function () {
        if (acctSubmitBtn) acctSubmitBtn.disabled = false;
      });
    });
  }

  function setupFirebaseUi() {
    if (authPanel) authPanel.hidden = false;
    if (noteGithub) noteGithub.hidden = true;
    if (noteFirebase) noteFirebase.hidden = false;
    if (viaGithubBtn) viaGithubBtn.hidden = false;
    if (signInGithubBtn) {
      signInGithubBtn.addEventListener("click", signInWithGithub);
    }
    if (signOutBtn) {
      signOutBtn.addEventListener("click", function () {
        if (firebaseState.auth) firebaseState.auth.signOut();
      });
    }
    setupAccountForm();
    /* Account-layer notices (e.g. an inactivity removal) belong in
       this panel's status line too. */
    window.addEventListener("crimson-account-notice", function (event) {
      if (event.detail && event.detail.text) setAuthStatus(event.detail.text);
    });
    /* Surface a redirect sign-in error (if any) without blocking. */
    firebaseState.auth.getRedirectResult().catch(function () { /* ignore */ });
    firebaseState.auth.onAuthStateChanged(onAuthChanged);
  }

  function initFirebase() {
    var cfg = window.CRIMSON_FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey || !cfg.projectId || !cfg.authDomain) return;
    firebaseState.mode = "loading";
    Promise.all([
      loadScript(FIREBASE_SDK_BASE + "firebase-app-compat.js"),
      loadScript(FIREBASE_SDK_BASE + "firebase-auth-compat.js"),
      loadScript(FIREBASE_SDK_BASE + "firebase-firestore-compat.js")
    ])
      .then(function () {
        if (typeof firebase === "undefined") throw new Error("sdk-missing");
        if (!firebase.apps || !firebase.apps.length) {
          firebase.initializeApp(cfg);
        }
        firebaseState.auth = firebase.auth();
        firebaseState.db = firebase.firestore();
        firebaseState.mode = "ready";
        setupFirebaseUi();
        loadFirestoreReviews();
      })
      .catch(function () {
        /* Stay on the GitHub-issue flow; the panel was never shown. */
        firebaseState.mode = "off";
        firebaseState.auth = null;
        firebaseState.db = null;
      });
  }

  loadReviews();
  initFirebase();
})();
