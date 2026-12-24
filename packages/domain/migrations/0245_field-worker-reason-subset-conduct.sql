-- Migration 0245 — `field_workers_state_reason_subset` admits `conduct` and `fraud_confirmed` on a TERMINATED row (Story 13.6,
-- Task 1.1; AC5; decision `2026-12-24-628` QE7 A). The constraint is DROPPED and re-ADDED under the SAME name (the policy-regression
-- spec lists the CHECK names), copied from 0204's body: the suspended arm is unchanged (⛔ a suspend reason is added); the terminated
-- arm gains the two values and compares `state_reason_code::text` — 0244's values cannot be named as enum literals in the
-- migrator's one transaction (TR1). Every existing row holds one of the old values, so the re-added CHECK validates.
-- Hand-authored — ⛔ never regenerate.

ALTER TABLE "field_workers" DROP CONSTRAINT "field_workers_state_reason_subset";--> statement-breakpoint
ALTER TABLE "field_workers" ADD CONSTRAINT "field_workers_state_reason_subset" CHECK (("current_state" <> 'suspended' OR "state_reason_code" IN ('under_review', 'at_worker_request')) AND ("current_state" <> 'terminated' OR "state_reason_code"::text IN ('left_voluntarily', 'inactive', 'registered_in_error', 'died', 'conduct', 'fraud_confirmed')));
