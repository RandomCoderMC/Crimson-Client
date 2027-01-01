/* Crimson accounts: username/password sign-up + inactivity cleanup.
 *
 * Shared by the header sign-in (assets/js/auth.js) and the reviews
 * sign-in panel (assets/js/reviews.js). Uses the SAME Firebase app,
 * the SAME compat SDK version and the SAME config
 * (window.CRIMSON_FIREBASE_CONFIG) as those scripts — no second app,
 * no second SDK.
 *
 * Username/password accounts use Firebase Authentication's
 * Email/Password provider with the username mapped to a synthetic
 * email: <username>@users.crimsonclient.local. The password is only
 * ever handed to Firebase Auth over HTTPS; it is never stored in
 * Firestore, localStorage, logs or URLs, and the synthetic address is
 * never shown in the UI. The chosen username is reserved in the
 * Firestore "usernames" collection (one doc per lowercase username,
 * holding only the owner's uid) and mirrored on the account profile
 * at "profiles/<uid>".
 *
 * Inactivity rule (username/password accounts ONLY): an account
 * with no download for 3 months is removed. GitHub accounts are
 * permanently exempt and are never deleted for inactivity
 * (ethan's decision, 2026-12-31). "Download" means clicking
 * a download link on this site while signed in — downloads that
 * happen on github.com itself cannot be seen from here. The profile
 * doc carries lastDownloadAt, stamped at account creation and on
 * every tracked download click (GitHub profiles are stamped too,
 * but for them the stamp drives nothing). On every sign-in and on
 * page load with a live session this script checks the stamp; a
 * stale username account is deleted on the spot (profile + username
 * reservation + the Firebase Auth user). The reviews collection is
 * NEVER touched by deletion: a review keeps its own display name
 * and stays live under its original uid even after the account is
 * gone.
 *
 * Fail-soft, like the rest of the site's Firebase code: with no
 * config, a blocked SDK, or any Firebase error, this layer simply
 * stays off and the site behaves as before.
 */
(function () {
  "use strict";

  var FIREBASE_SDK_BASE = "https://www.gstatic.com/firebasejs/10.12.5/";
  var EMAIL_DOMAIN = "users.crimsonclient.local";
  var USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;
  var MIN_PASSWORD_LENGTH = 8;
  var STAMP_THROTTLE_MS = 60 * 60 * 1000; // at most one stamp write per hour
  var STAMP_KEY = "crimson-last-download-stamp";

  var state = {
    mode: "off", // "off" | "loading" | "ready"
    auth: null,
    db: null,
    user: null,
    profile: null, // last known profiles/<uid> data, or null
    guardBusy: false,
    lastStampMs: 0
  };
  var readyPromise = null;
  /* Uids whose profile docs are being written by the sign-up flow
     right now; the session guard must not race them. */
  var setupInProgress = {};

  /* ---------------------------------------------------------------- */
  /* Small helpers                                                     */
  /* ---------------------------------------------------------------- */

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

  function notice(text) {
    try {
      window.dispatchEvent(
        new CustomEvent("crimson-account-notice", { detail: { text: text } })
      );
    } catch (e) { /* ignore */ }
  }

  function accountError(message) {
    var err = new Error(message);
    err.friendly = true;
    return err;
  }

  function friendlyAuthError(error, context) {
    var code = (error && error.code) || "";
    if (code === "auth/email-already-in-use") {
      return "That username is taken. Try another one.";
    }
    if (code === "auth/weak-password") {
      return "That password is too weak. Use at least " +
        MIN_PASSWORD_LENGTH + " characters.";
    }
    if (code === "auth/invalid-email") {
      return "That username cannot be used. Try a different one.";
    }
    if (code === "auth/invalid-credential" ||
        code === "auth/wrong-password" ||
        code === "auth/user-not-found") {
      return "Wrong username or password.";
    }
    if (code === "auth/too-many-requests") {
      return "Too many attempts just now. Wait a bit and try again.";
    }
    if (code === "auth/network-request-failed") {
      return "Network problem — check your connection and try again.";
    }
    if (code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request") {
      return "That was cancelled before it finished.";
    }
    return context === "signup"
      ? "Sign-up failed just now. Please try again."
      : "Sign-in failed just now. Please try again.";
  }

  function validateUsername(username) {
    if (!username) return "Enter a username.";
    if (!USERNAME_PATTERN.test(username)) {
      return "Usernames are 3–20 characters: letters, numbers and underscores only.";
    }
    return null;
  }

  function usernameToEmail(username) {
    return String(username).toLowerCase() + "@" + EMAIL_DOMAIN;
  }

  function isSyntheticEmail(email) {
    return typeof email === "string" &&
      email.slice(-EMAIL_DOMAIN.length - 1) === "@" + EMAIL_DOMAIN;
  }

  /* The name to show for a signed-in user. For username accounts the
     displayName is the username; if it has not landed yet, fall back
     to the synthetic email's local part — never the full synthetic
     address, which must not leak into the UI. */
  function displayNameFor(user) {
    if (!user) return "";
    if (user.displayName) return user.displayName;
    if (isSyntheticEmail(user.email)) {
      return user.email.split("@")[0];
    }
    return user.email || "Signed in";
  }

  function providerIdFor(user) {
    var providers = (user && user.providerData) || [];
    for (var i = 0; i < providers.length; i++) {
      if (providers[i] && providers[i].providerId) {
        return providers[i].providerId;
      }
    }
    return isSyntheticEmail(user && user.email) ? "password" : "github.com";
  }

  function threeMonthsAgo() {
    var d = new Date();
    d.setMonth(d.getMonth() - 3);
    return d;
  }

  function serverTimestamp() {
    return firebase.firestore.FieldValue.serverTimestamp();
  }

  /* ---------------------------------------------------------------- */
  /* Minimal dialog (re-auth prompt + removal notice)                  */
  /*                                                                   */
  /* Built with textContent only. The password field's value is read   */
  /* locally, handed straight to Firebase Auth, and never stored.      */
  /* ---------------------------------------------------------------- */

  function showDialog(options) {
    return new Promise(function (resolve) {
      var backdrop = document.createElement("div");
      backdrop.className = "acct-dialog-backdrop";
      var dialog = document.createElement("div");
      dialog.className = "acct-dialog";
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");

      var title = document.createElement("h3");
      title.className = "acct-dialog-title";
      title.textContent = options.title || "";
      var text = document.createElement("p");
      text.className = "acct-dialog-text";
      text.textContent = options.text || "";
      dialog.append(title, text);

      var passwordInput = null;
      if (options.password) {
        var label = document.createElement("label");
        label.className = "acct-dialog-field";
        label.append(document.createTextNode("Password"));
        passwordInput = document.createElement("input");
        passwordInput.type = "password";
        passwordInput.autocomplete = "current-password";
        passwordInput.maxLength = 128;
        label.append(passwordInput);
        dialog.append(label);
      }

      var error = document.createElement("p");
      error.className = "acct-dialog-error";
      error.setAttribute("role", "status");
      error.setAttribute("aria-live", "polite");
      dialog.append(error);

      var actions = document.createElement("div");
      actions.className = "acct-dialog-actions";
      var confirmBtn = document.createElement("button");
      confirmBtn.type = "button";
      confirmBtn.className = "btn btn-primary btn-sm";
      confirmBtn.textContent = options.confirmText || "OK";
      actions.append(confirmBtn);
      var cancelBtn = null;
      if (options.cancelText) {
        cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "btn btn-ghost btn-sm";
        cancelBtn.textContent = options.cancelText;
        actions.append(cancelBtn);
      }
      dialog.append(actions);
      backdrop.append(dialog);
      document.body.append(backdrop);

      var done = false;
      function close(result) {
        if (done) return;
        done = true;
        document.removeEventListener("keydown", onKey, true);
        backdrop.remove();
        resolve(result);
      }
      function onKey(event) {
        if (event.key === "Escape") close({ confirmed: false });
        if (event.key === "Enter" && passwordInput &&
            document.activeElement === passwordInput) {
          event.preventDefault();
          confirmBtn.click();
        }
      }
      document.addEventListener("keydown", onKey, true);
      backdrop.addEventListener("mousedown", function (event) {
        if (event.target === backdrop) close({ confirmed: false });
      });
      if (cancelBtn) {
        cancelBtn.addEventListener("click", function () {
          close({ confirmed: false });
        });
      }
      confirmBtn.addEventListener("click", function () {
        if (options.onConfirm) {
          /* Async confirm (re-authentication): keep the dialog open
             on failure so a mistyped password can be corrected. */
          confirmBtn.disabled = true;
          error.textContent = "";
          options.onConfirm(passwordInput ? passwordInput.value : "")
            .then(function () {
              if (passwordInput) passwordInput.value = "";
              close({ confirmed: true });
            })
            .catch(function (err) {
              confirmBtn.disabled = false;
              error.textContent = friendlyAuthError(err, "signin");
            });
        } else {
          close({ confirmed: true });
        }
      });
      if (passwordInput) passwordInput.focus();
      else confirmBtn.focus();
    });
  }

  /* ---------------------------------------------------------------- */
  /* Profiles and activity                                             */
  /* ---------------------------------------------------------------- */

  function profileRef(uid) {
    return state.db.collection("profiles").doc(uid);
  }

  function buildProfileData(user) {
    var provider = providerIdFor(user);
    var username = null;
    if (provider === "password" && isSyntheticEmail(user.email)) {
      username = user.email.split("@")[0];
    }
    return {
      username: username,
      provider: provider,
      createdAt: serverTimestamp(),
      lastDownloadAt: serverTimestamp()
    };
  }

  /* Make sure profiles/<uid> exists (GitHub accounts get theirs here
     on first sign-in; username accounts normally get theirs from the
     sign-up flow). Returns the profile data, or null on failure. The
     profile is stamped with lastDownloadAt at creation; for username
     accounts that stamp starts the 3-month inactivity clock, while
     for GitHub accounts (exempt from deletion) it is inert. */
  function ensureProfile(user) {
    return profileRef(user.uid).get()
      .then(function (snap) {
        if (snap.exists) {
          state.profile = snap.data() || null;
          return state.profile;
        }
        var data = buildProfileData(user);
        return profileRef(user.uid).set(data).then(function () {
          state.profile = data;
          return state.profile;
        });
      })
      .catch(function () {
        return null;
      });
  }

  /* Refresh lastDownloadAt on the signed-in user's profile. Called
     when a download link on this site is clicked. Throttled so a
     burst of clicks costs at most one write per hour per browser. */
  function recordDownload() {
    var user = state.user;
    if (!user || !state.db || state.mode !== "ready") return;
    var now = Date.now();
    var last = state.lastStampMs;
    if (!last) {
      try {
        last = parseInt(sessionStorage.getItem(STAMP_KEY) || "0", 10) || 0;
      } catch (e) { last = 0; }
    }
    if (now - last < STAMP_THROTTLE_MS) return;
    state.lastStampMs = now;
    try { sessionStorage.setItem(STAMP_KEY, String(now)); } catch (e) { /* ignore */ }

    var ref = profileRef(user.uid);
    ref.update({ lastDownloadAt: serverTimestamp() })
      .catch(function () {
        /* Profile missing (e.g. its creation failed earlier): check,
           then either retry the stamp on the existing doc or create
           the whole profile. A blind merge-set could carry stale
           field values the activity-only update rule would reject. */
        return ref.get().then(function (snap) {
          if (snap.exists) {
            state.profile = snap.data() || null;
            return ref.update({ lastDownloadAt: serverTimestamp() });
          }
          var data = buildProfileData(user);
          return ref.set(data).then(function () {
            state.profile = data;
          });
        });
      })
      .catch(function () { /* best effort only */ });
  }

  /* Any anchor to a GitHub release asset counts: the client jars,
     the injector, the AutoBuilder builds and the source zip all live
     behind /releases/download/ links on this site. */
  document.addEventListener("click", function (event) {
    var target = event.target;
    var anchor = target && target.closest
      ? target.closest('a[href*="/releases/download/"]')
      : null;
    if (anchor) recordDownload();
  });

  /* ---------------------------------------------------------------- */
  /* Inactivity enforcement (client-side layer)                        */
  /*                                                                   */
  /* The reviews collection is deliberately never read or written      */
  /* here: a deleted account's review keeps its own stored name and    */
  /* stays live under its original uid.                                */
  /* ---------------------------------------------------------------- */

  function deleteAccountDocs(user, profile) {
    var jobs = [];
    jobs.push(profileRef(user.uid).delete().catch(function () { /* gone */ }));
    var lower = null;
    if (profile && profile.username) {
      lower = String(profile.username).toLowerCase();
    } else if (isSyntheticEmail(user.email)) {
      lower = user.email.split("@")[0];
    }
    if (lower) {
      jobs.push(
        state.db.collection("usernames").doc(lower).delete()
          .catch(function () { /* gone or not ours */ })
      );
    }
    return Promise.all(jobs);
  }

  function promptReauth(user) {
    /* Only username/password accounts ever reach this flow: GitHub
       accounts are permanently exempt from inactivity deletion
       (ethan's decision, 2026-12-31) and runSessionGuard never
       sends them here. This provider check is a backstop — a
       non-password account is never prompted and never deleted. */
    if (providerIdFor(user) !== "password") {
      return Promise.resolve(false);
    }
    return showDialog({
      title: "Account inactive",
      text: "This account has had no downloads for 3 months, so it " +
        "is being removed. Enter your password to confirm. Any " +
        "review you left stays on the site.",
      password: true,
      confirmText: "Remove account",
      cancelText: "Not now",
      onConfirm: function (password) {
        if (!password) {
          return Promise.reject(accountError("Enter your password."));
        }
        var credential = firebase.auth.EmailAuthProvider.credential(
          user.email, password
        );
        return user.reauthenticateWithCredential(credential);
      }
    }).then(function (result) { return result.confirmed; });
  }

  function announceRemoval() {
    var message = "This account was removed after 3 months without a " +
      "download. Any review you left stays on the site, and you can " +
      "create a new account whenever you like.";
    notice(message);
    showDialog({
      title: "Account removed",
      text: message,
      confirmText: "OK"
    });
  }

  function deleteStaleAccount(user, profile) {
    /* Docs go first, while the session can still write: after
       user.delete() the client is signed out and could no longer
       remove the profile or free the username. If user.delete()
       still fails afterwards, the next sign-in simply recreates a
       fresh profile and the 3-month clock restarts. */
    return deleteAccountDocs(user, profile)
      .then(function () { return user.delete(); })
      .catch(function (error) {
        if (!error || error.code !== "auth/requires-recent-login") {
          throw error;
        }
        return promptReauth(user).then(function (confirmed) {
          if (!confirmed) throw accountError("reauth-declined");
          return deleteAccountDocs(user, profile)
            .then(function () { return user.delete(); });
        });
      })
      .then(function () {
        state.profile = null;
        announceRemoval();
      })
      .catch(function (error) {
        if (error && error.message === "reauth-declined") {
          notice("That account is past the 3-month inactivity limit. " +
            "Sign in again to confirm its removal — your review " +
            "stays on the site either way.");
        } else {
          notice("That account is past the 3-month inactivity limit " +
            "and could not be fully removed just now. It will be " +
            "checked again next sign-in.");
        }
        if (state.auth) state.auth.signOut().catch(function () { /* ignore */ });
      });
  }

  function runSessionGuard(user) {
    if (setupInProgress[user.uid] || state.guardBusy) return;
    state.guardBusy = true;
    ensureProfile(user)
      .then(function (profile) {
        state.guardBusy = false;
        if (!profile || !profile.lastDownloadAt) return;
        /* GitHub accounts are permanently exempt from inactivity
           deletion (ethan's decision, 2026-12-31): only
           username/password accounts are ever removed. A GitHub
           profile and its download stamp still exist — they just
           never trigger anything. */
        if (providerIdFor(user) !== "password") return;
        var last = typeof profile.lastDownloadAt.toDate === "function"
          ? profile.lastDownloadAt.toDate()
          : null;
        if (last && !isNaN(last) && last < threeMonthsAgo()) {
          return deleteStaleAccount(user, profile);
        }
      })
      .catch(function () {
        state.guardBusy = false;
      });
  }

  /* ---------------------------------------------------------------- */
  /* Username sign-up / sign-in                                        */
  /* ---------------------------------------------------------------- */

  function signUp(usernameRaw, password) {
    var username = String(usernameRaw || "").trim();
    var invalid = validateUsername(username);
    if (invalid) return Promise.reject(accountError(invalid));
    if (!password || password.length < MIN_PASSWORD_LENGTH) {
      return Promise.reject(accountError(
        "Use a password of at least " + MIN_PASSWORD_LENGTH + " characters."
      ));
    }
    return whenReady().then(function (ready) {
      if (!ready) throw accountError("Accounts are not available right now.");
      var lower = username.toLowerCase();
      return state.auth
        .createUserWithEmailAndPassword(usernameToEmail(username), password)
        .catch(function (error) {
          throw accountError(friendlyAuthError(error, "signup"));
        })
        .then(function (cred) {
          var user = cred.user;
          setupInProgress[user.uid] = true;
          /* Reserve the name. The rules make this create-only, so a
             taken name fails here even if two sign-ups race; the
             just-created Auth user is then removed again so no
             orphan account keeps the synthetic email. */
          return state.db.collection("usernames").doc(lower)
            .set({
              uid: user.uid,
              createdAt: serverTimestamp()
            })
            .catch(function () {
              return user.delete().catch(function () { /* ignore */ })
                .then(function () {
                  throw accountError("That username is taken. Try another one.");
                });
            })
            .then(function () {
              var profileWrite = profileRef(user.uid).set({
                username: username,
                provider: "password",
                createdAt: serverTimestamp(),
                lastDownloadAt: serverTimestamp()
              }).then(function () {
                state.profile = {
                  username: username,
                  provider: "password"
                };
              }).catch(function () {
                /* The session guard recreates the profile on the
                   next auth event; sign-up itself still succeeds. */
              });
              var nameWrite = user.updateProfile({ displayName: username })
                .catch(function () { /* label falls back to the name */ });
              return Promise.all([profileWrite, nameWrite]);
            })
            .then(function () {
              delete setupInProgress[user.uid];
              return user;
            }, function (error) {
              delete setupInProgress[user.uid];
              throw error;
            });
        });
    });
  }

  function signIn(usernameRaw, password) {
    var username = String(usernameRaw || "").trim();
    if (!username || !password) {
      return Promise.reject(accountError("Enter your username and password."));
    }
    return whenReady().then(function (ready) {
      if (!ready) throw accountError("Accounts are not available right now.");
      return state.auth
        .signInWithEmailAndPassword(usernameToEmail(username), password)
        .then(function (cred) { return cred.user; })
        .catch(function (error) {
          throw accountError(friendlyAuthError(error, "signin"));
        });
    });
  }

  /* ---------------------------------------------------------------- */
  /* Boot                                                              */
  /* ---------------------------------------------------------------- */

  function whenReady() {
    if (state.mode === "ready") return Promise.resolve(true);
    if (state.mode === "off") return Promise.resolve(false);
    return readyPromise || Promise.resolve(false);
  }

  function init() {
    var cfg = window.CRIMSON_FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey || !cfg.projectId || !cfg.authDomain) {
      state.mode = "off";
      return;
    }
    state.mode = "loading";
    readyPromise = Promise.all([
      loadScript(FIREBASE_SDK_BASE + "firebase-app-compat.js"),
      loadScript(FIREBASE_SDK_BASE + "firebase-auth-compat.js"),
      loadScript(FIREBASE_SDK_BASE + "firebase-firestore-compat.js")
    ])
      .then(function () {
        if (typeof firebase === "undefined") throw new Error("sdk-missing");
        if (!firebase.apps || !firebase.apps.length) {
          firebase.initializeApp(cfg);
        }
        state.auth = firebase.auth();
        state.db = firebase.firestore();
        state.mode = "ready";
        state.auth.onAuthStateChanged(function (user) {
          state.user = user || null;
          if (!user) {
            state.profile = null;
            return;
          }
          runSessionGuard(user);
        });
        return true;
      })
      .catch(function () {
        state.mode = "off";
        state.auth = null;
        state.db = null;
        return false;
      });
  }

  window.CrimsonAccounts = {
    whenReady: whenReady,
    signUp: signUp,
    signIn: signIn,
    recordDownload: recordDownload,
    validateUsername: validateUsername,
    displayNameFor: displayNameFor,
    isSyntheticEmail: isSyntheticEmail,
    getUser: function () { return state.user; }
  };

  init();
})();
