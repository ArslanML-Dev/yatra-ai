#!/usr/bin/env bash
# Applies every migration to an empty Postgres and checks the account functions.
# Needs psql and a server you may create databases on (PGHOST, PGUSER...).
set -euo pipefail
cd "$(dirname "$0")/../.."
db=yatra_migrations_test
psql -q -d postgres -c "drop database if exists $db" -c "create database $db"
run() { psql -q -v ON_ERROR_STOP=1 -d "$db" "$@"; }
run -f tests/db/supabase-stub.sql
for f in supabase/migrations/*.sql; do sed "/^create extension.*pg_\(cron\|net\)/d" "$f" | run -f - > /dev/null; done
run -o /dev/null -f tests/db/accounts.sql
run -o /dev/null -f tests/db/picks.sql
run -o /dev/null -f tests/db/feedback.sql
run -o /dev/null -f tests/db/site.sql
echo "Database checks passed"
