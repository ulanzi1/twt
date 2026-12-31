-- Story 14.13 (DL3) — run once by the check's database when it is made, as the cluster's superuser. The login a deployment has: Google
-- gives a user the role `cloudsqlsuperuser`, CREATEROLE, CREATEDB and LOGIN; ⛔ no superuser and no BYPASSRLS
-- (docs.cloud.google.com/sql/docs/postgres/users). ⛔ Our shape of it, not Cloud SQL itself: that the databases there belong to
-- `cloudsqlsuperuser` is assumed. ⛔ No role `twt_dev_app`: only the development database has one.
CREATE ROLE cloudsqlsuperuser NOLOGIN CREATEROLE CREATEDB;
CREATE ROLE twt_check_app LOGIN PASSWORD 'devpass' CREATEROLE CREATEDB IN ROLE cloudsqlsuperuser;
CREATE DATABASE twt_check OWNER cloudsqlsuperuser;
