/* Crimson website — inactive account cleanup (server-side layer).
 *
 * Runs daily. Any USERNAME/PASSWORD account profile whose
 * lastDownloadAt is more than 3 months old is removed completely:
 *   - the Firebase Auth user,
 *   - the profiles/<uid> document,
 *   - the usernames/<name> reservation.
 *
 * GitHub accounts are permanently exempt from inactivity deletion
 * (ethan's decision, 2026-12-31): the query below filters to
 * provider == "password" and the loop re-checks the provider
 * before deleting, so a GitHub profile is never removed here.
 *
 * The reviews collection is NEVER touched: a review document carries
 * its own display name and stays live under its original uid after
 * the author's account is gone.
 *
 * This is the backstop for the client-side enforcement in
 * assets/js/accounts.js (which removes a stale account the next time
 * it signs in or loads a page). This function only runs if it is
 * deployed, and scheduled functions require the Firebase project to
 * be on the Blaze (pay-as-you-go) plan — see ACCOUNTS.md. If it is
 * not deployed, only the client-side layer is active.
 */
"use strict";

const { onSchedule } = require("firebase-functions/v2/scheduler");
const { logger } = require("firebase-functions");
const admin = require("firebase-admin");

admin.initializeApp();

const INACTIVITY_MONTHS = 3;
const BATCH_LIMIT = 400;

function threeMonthsAgo() {
  const d = new Date();
  d.setMonth(d.getMonth() - INACTIVITY_MONTHS);
  return admin.firestore.Timestamp.fromDate(d);
}

exports.cleanupInactiveAccounts = onSchedule(
  {
    schedule: "every day 03:17",
    timeZone: "America/Los_Angeles",
    retryCount: 1
  },
  async () => {
    const db = admin.firestore();
    const cutoff = threeMonthsAgo();

    const stale = await db
      .collection("profiles")
      .where("provider", "==", "password")
      .where("lastDownloadAt", "<", cutoff)
      .limit(BATCH_LIMIT)
      .get();

    if (stale.empty) {
      logger.info("cleanupInactiveAccounts: no inactive accounts.");
      return;
    }

    let removed = 0;
    let skipped = 0;

    for (const doc of stale.docs) {
      const uid = doc.id;
      const profile = doc.data() || {};

      /* Defensive: only delete on a real, parseable timestamp that
         is actually past the cutoff (a "<" query can also match
         documents whose field is null, which sorts lowest). */
      const last = profile.lastDownloadAt;
      if (!last || typeof last.toDate !== "function" ||
          last.toDate() >= cutoff.toDate()) {
        skipped++;
        continue;
      }

      /* Defense in depth: GitHub accounts are exempt from
         inactivity deletion (ethan's decision, 2026-12-31). The
         query already filters to password accounts; re-check here
         so a profile with a missing or legacy provider field is
         never deleted either. */
      if (profile.provider !== "password") {
        skipped++;
        continue;
      }

      /* Free the username first (its reservation doc names the uid,
         so only delete it if it still belongs to this account). */
      if (profile.username) {
        const nameRef = db
          .collection("usernames")
          .doc(String(profile.username).toLowerCase());
        const nameSnap = await nameRef.get();
        if (nameSnap.exists && nameSnap.data().uid === uid) {
          await nameRef.delete();
        }
      }

      await doc.ref.delete();

      try {
        await admin.auth().deleteUser(uid);
      } catch (error) {
        if (error && error.code === "auth/user-not-found") {
          /* Already gone — the profile cleanup above was the point. */
        } else {
          throw error;
        }
      }
      removed++;
    }

    logger.info(
      "cleanupInactiveAccounts: removed " + removed +
      " inactive account(s), skipped " + skipped + "."
    );
  }
);
