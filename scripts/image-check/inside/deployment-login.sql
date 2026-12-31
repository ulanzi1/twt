-- Story 14.13 (DL3) — run once by the check's database when it is made, as the cluster's superuser. The login a deployment has: Google
-- gives a user the role `cloudsqlsuperuser`, CREATEROLE, CREATEDB and LOGIN, and ⛔ no superuser
-- (docs.cloud.google.com/sql/docs/postgres/users). ⛔ Our shape of it, not Cloud SQL itself: the page does not name BYPASSRLS, and we
-- take it that such a login has none (F11); that the databases there belong to `cloudsqlsuperuser` is assumed too. ⛔ No role
-- `twt_dev_app`: local Docker and CI have one, a superuser.
CREATE ROLE cloudsqlsuperuser NOLOGIN CREATEROLE CREATEDB;
CREATE ROLE twt_check_app LOGIN PASSWORD 'devpass' CREATEROLE CREATEDB IN ROLE cloudsqlsuperuser;
CREATE DATABASE twt_check OWNER cloudsqlsuperuser;
