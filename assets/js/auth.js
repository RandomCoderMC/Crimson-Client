/* Crimson header sign-in.
 *
 * Uses the SAME Firebase app as the reviews sign-in
 * (assets/js/reviews.js): the config comes from
 * window.CRIMSON_FIREBASE_CONFIG (assets/js/firebase-config.js), and
 * the default Firebase app is initialized only when no app exists
 * yet, so this script, reviews.js and accounts.js share one app and
 * one auth session — signing in here signs the reviews form in too,
 * and vice versa.
 *
 * Two sign-in options live in the header menu:
 *   - "Sign in with GitHub" (Firebase Auth, GitHub provider), as
 *     before.
 *   - A username/password form, handled by assets/js/accounts.js:
 *     passwords go only to Firebase Auth (the username maps to a
 *     synthetic email there), and accounts.js also runs the
 *     3-month-inactivity cleanup and the download activity stamps.
 *
 * Fail-soft, exactly like reviews: with no config, a blocked SDK, or
 * any Firebase error, the header button simply never appears and
 * nothing else on the page changes.
 */
(function () {
  "use strict";

  var nav = document.getElementById("authNav");
  var btn = document.getElementById("authSignInBtn");
  var label = document.getElementById("authSignInLabel");
  var avatar = document.getElementById("authAvatar");
  var menu = document.getElementById("authMenu");
  var menuSignedOut = document.getElementById("authMenuSignedOut");
  var menuSignedIn = document.getElementById("authMenuSignedIn");
  var menuName = document.getElementById("authMenuName");
  var githubBtn = document.getElementById("authGithubBtn");
  var userForm = document.getElementById("authUserForm");
  var usernameInput = document.getElementById("authUsername");
  var passwordInput = document.getElementById("authPassword");
  var userSubmit = document.getElementById("authUserSubmit");
  var modeToggle = document.getElementById("authModeToggle");
  var formStatus = document.getElementById("authFormStatus");
  var deleteWarning = document.getElementById("authDeleteWarning");
  var signOutBtn = document.getElementById("authSignOutBtn");
  var status = document.getElementById("authStatus");
  if (!nav || !btn || !label) return;

  var FIREBASE_SDK_BASE = "https://www.gstatic.com/firebasejs/10.12.5/";
  var auth = null;
  var currentUser = null;
  var statusTimer = null;
  var formMode = "signin"; // "signin" | "signup"

  function setStatus(text) {
    if (!status) return;
    status.textContent = text || "";
    if (statusTimer) {
      clearTimeout(statusTimer);
      statusTimer = null;
    }
    if (text) {
      statusTimer = setTimeout(function () {
        status.textContent = "";
      }, 6000);
    }
  }

  function setFormStatus(text) {
    if (formStatus) formStatus.textContent = text || "";
  }

  /* Account-layer notices (inactivity removal, download-account
     messages) surface in the header status bubble. */
  window.addEventListener("crimson-account-notice", function (event) {
    if (event.detail && event.detail.text) setStatus(event.detail.text);
  });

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

  function closeMenu() {
    if (menu) menu.hidden = true;
    btn.setAttribute("aria-expanded", "false");
  }

  function toggleMenu() {
    if (!menu) return;
    var open = menu.hidden;
    menu.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open && !currentUser && usernameInput) usernameInput.focus();
  }

  /* Same popup-first flow and the same error wording style as the
     reviews sign-in in reviews.js. */
  function signInWithGithub() {
    if (!auth) return;
    setStatus("");
    var provider = new firebase.auth.GithubAuthProvider();
    auth.signInWithPopup(provider).then(function () {
      closeMenu();
    }).catch(function (error) {
      var code = (error && error.code) || "";
      if (code === "auth/popup-blocked") {
        /* Popups are commonly blocked on mobile; the redirect flow
           returns to this page and onAuthStateChanged picks it up. */
        closeMenu();
        auth.signInWithRedirect(provider);
      } else if (code === "auth/popup-closed-by-user" ||
                 code === "auth/cancelled-popup-request") {
        setStatus("Sign-in was cancelled.");
      } else if (code === "auth/account-exists-with-different-credential") {
        setStatus("That GitHub account is already connected to this site in a different way. Try the GitHub issue option in the reviews section instead.");
      } else if (code === "auth/unauthorized-domain") {
        setStatus("This domain is not authorized for sign-in yet, so GitHub sign-in cannot run here.");
      } else {
        setStatus("Sign-in failed just now. Please try again.");
      }
    });
  }

  function setFormMode(mode) {
    formMode = mode;
    if (userSubmit) {
      userSubmit.textContent = mode === "signup" ? "Create account" : "Sign in";
    }
    if (modeToggle) {
      modeToggle.textContent = mode === "signup"
        ? "Already have an account? Sign in"
        : "New here? Create an account";
    }
    if (passwordInput) {
      passwordInput.autocomplete = mode === "signup"
        ? "new-password"
        : "current-password";
    }
    if (deleteWarning) {
      deleteWarning.hidden = mode !== "signup";
    }
    setFormStatus("");
  }

  function submitUserForm(event) {
    event.preventDefault();
    if (!window.CrimsonAccounts) {
      setFormStatus("Accounts are not available right now.");
      return;
    }
    var username = usernameInput ? usernameInput.value : "";
    var password = passwordInput ? passwordInput.value : "";
    if (userSubmit) userSubmit.disabled = true;
    setFormStatus(formMode === "signup" ? "Creating your account…" : "Signing in…");
    var action = formMode === "signup"
      ? window.CrimsonAccounts.signUp(username, password)
      : window.CrimsonAccounts.signIn(username, password);
    action.then(function () {
      if (passwordInput) passwordInput.value = "";
      setFormStatus("");
      closeMenu();
      /* onAuthStateChanged updates the header label. */
    }).catch(function (error) {
      setFormStatus(
        (error && error.message) || "That did not work. Please try again."
      );
    }).then(function () {
      if (userSubmit) userSubmit.disabled = false;
    });
  }

  function displayName(user) {
    if (window.CrimsonAccounts && window.CrimsonAccounts.displayNameFor) {
      return window.CrimsonAccounts.displayNameFor(user);
    }
    return user.displayName || user.email || "Signed in";
  }

  function onAuthChanged(user) {
    currentUser = user || null;
    closeMenu();
    if (menuSignedOut) menuSignedOut.hidden = !!user;
    if (menuSignedIn) menuSignedIn.hidden = !user;
    if (user) {
      var name = displayName(user);
      label.textContent = name;
      btn.title = name;
      nav.classList.add("is-signed-in");
      if (menuName) menuName.textContent = name;
      if (avatar) {
        if (user.photoURL) {
          avatar.src = user.photoURL;
          avatar.hidden = false;
        } else {
          avatar.hidden = true;
          avatar.removeAttribute("src");
        }
      }
    } else {
      label.textContent = "Sign in";
      btn.removeAttribute("title");
      nav.classList.remove("is-signed-in");
      if (menuName) menuName.textContent = "";
      if (avatar) {
        avatar.hidden = true;
        avatar.removeAttribute("src");
      }
    }
    /* Only reveal the button once the auth state is known, so a
       signed-out visitor never sees a dead button flash. */
    nav.hidden = false;
  }

  btn.addEventListener("click", function () {
    toggleMenu();
  });
  if (githubBtn) {
    githubBtn.addEventListener("click", signInWithGithub);
  }
  if (userForm) {
    userForm.addEventListener("submit", submitUserForm);
  }
  if (modeToggle) {
    modeToggle.addEventListener("click", function () {
      setFormMode(formMode === "signup" ? "signin" : "signup");
      if (usernameInput) usernameInput.focus();
    });
  }
  if (signOutBtn) {
    signOutBtn.addEventListener("click", function () {
      closeMenu();
      if (auth) auth.signOut();
    });
  }
  document.addEventListener("click", function (event) {
    if (!nav.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeMenu();
  });

  function init() {
    var cfg = window.CRIMSON_FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey || !cfg.projectId || !cfg.authDomain) return;
    Promise.all([
      loadScript(FIREBASE_SDK_BASE + "firebase-app-compat.js"),
      loadScript(FIREBASE_SDK_BASE + "firebase-auth-compat.js")
    ])
      .then(function () {
        if (typeof firebase === "undefined") throw new Error("sdk-missing");
        if (!firebase.apps || !firebase.apps.length) {
          firebase.initializeApp(cfg);
        }
        auth = firebase.auth();
        /* Surface a redirect sign-in result (if any) without blocking. */
        auth.getRedirectResult().catch(function () { /* ignore */ });
        auth.onAuthStateChanged(onAuthChanged);
      })
      .catch(function () {
        /* Stay signed out; the button was never shown. */
        auth = null;
      });
  }

  init();
})();
