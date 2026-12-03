-- Story 12.4b review: persist what assembly actually observed, with its encrypted artifact.
-- NULL deliberately means unknown for pre-migration artifacts; never backfill an invented verdict.
-- Existing tenant RLS and table grants cover this boolean; no new disclosure or role is introduced.
ALTER TABLE "data_exports" ADD COLUMN "offer_sections_withheld" boolean;
