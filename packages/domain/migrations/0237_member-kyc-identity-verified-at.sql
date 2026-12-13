-- Migration 0237 — the moment a member's identity was FIRST verified (Story 3.19, Task 1.4; AC2; decisions `2026-12-12-585` item 1
-- (author-commit — the membership year starts on the later of the lock-in start and this date; Panel-confirmed by `2026-12-13-588`
-- Q1 A) and `2026-12-13-587` item 1 (author-commit, DL1 (C'))). Hand-authored — ⛔ never regenerate (`db:generate` diffs against the
-- 0020 snapshot; the migrator skips by the journal `when`). ONE column on `member_kyc_profiles`, nothing else:
--
--   (a) `identity_verified_at timestamptz NULL` — the moment the profile FIRST became verified under THE definition
--       (`packages/domain/src/kyc/identity-verified.ts` `isKycIdentityVerified`: `verification_strength = 'aadhaar_kyc'` OR
--       `trustee_verified`). Read by `packages/domain/src/member/membership-year.ts` as `V`; ⛔ `updated_at` (both writers bump it).
--   (b) FILL — production holds no member (`-585` item 6), but a local / seeded DB already holds verified rows, and the CHECK in (d)
--       would refuse them: each verified row takes its `updated_at`, the best instant it carries. ⛔ Adding the CHECK first.
--   (c) The trigger — `BEFORE INSERT OR UPDATE`, so EVERY write path is covered and the two writers (`upsertMemberKycProfile`,
--       `markKycTrusteeVerified` — `kyc/profile-write.ts`) stay UNCHANGED:
--         verified(NEW)  ⇒ INSERT: an explicit value is honoured, else `now()`;
--                          UPDATE: WRITE-ONCE — `COALESCE(OLD, NEW, now())`: the first value stands;
--         ¬verified(NEW) ⇒ NULL (an undo of a wrong confirmation — 3.13 DL10, not built — clears it; its history is then gone).
--   (d) The CHECK — the backstop: the column is non-null EXACTLY when the profile is verified. `session_replication_role = 'replica'`
--       disables triggers, ⛔ CHECKs, so a disagreement cannot be stored even with the trigger off.
--
-- ⚠ LOCKSTEP: the trigger and the CHECK carry `isKycIdentityVerified` in SQL. A change to that predicate MUST change both in the same
-- story (the predicate's header says so); the live spec `packages/domain/tests/integration/member/identity-verified-at.spec.ts` pins
-- their agreement over every verification route. Non-PII (a timestamp) — erasure (`member/anonymize.ts`) leaves it, like
-- `verification_strength`; the data export maps the profile's columns explicitly and does not carry it. Table grants (0024) cover it.
-- Statement order: ADD COLUMN → FILL → FUNCTION → TRIGGER → CHECK.

ALTER TABLE "member_kyc_profiles" ADD COLUMN IF NOT EXISTS "identity_verified_at" timestamp with time zone;--> statement-breakpoint
UPDATE "member_kyc_profiles"
   SET "identity_verified_at" = "updated_at"
 WHERE ("verification_strength" = 'aadhaar_kyc' OR "trustee_verified")
   AND "identity_verified_at" IS NULL;--> statement-breakpoint
CREATE OR REPLACE FUNCTION member_kyc_profiles_keep_identity_verified_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  -- ⚠ LOCKSTEP with `isKycIdentityVerified` (kyc/identity-verified.ts) and the CHECK below.
  IF NEW.verification_strength = 'aadhaar_kyc' OR NEW.trustee_verified THEN
    IF TG_OP = 'UPDATE' THEN
      NEW.identity_verified_at := COALESCE(OLD.identity_verified_at, NEW.identity_verified_at, now());
    ELSE
      NEW.identity_verified_at := COALESCE(NEW.identity_verified_at, now());
    END IF;
  ELSE
    NEW.identity_verified_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS member_kyc_profiles_identity_verified_at ON "member_kyc_profiles";--> statement-breakpoint
CREATE TRIGGER member_kyc_profiles_identity_verified_at
  BEFORE INSERT OR UPDATE ON "member_kyc_profiles"
  FOR EACH ROW EXECUTE FUNCTION member_kyc_profiles_keep_identity_verified_at();
--> statement-breakpoint
ALTER TABLE "member_kyc_profiles" DROP CONSTRAINT IF EXISTS "member_kyc_profiles_identity_verified_at_check";--> statement-breakpoint
ALTER TABLE "member_kyc_profiles" ADD CONSTRAINT "member_kyc_profiles_identity_verified_at_check" CHECK ((identity_verified_at IS NOT NULL) = (verification_strength = 'aadhaar_kyc' OR trustee_verified));
