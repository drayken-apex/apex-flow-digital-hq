-- Adapted from the official Supabase self-hosted Realtime database setup.
\set pguser `echo "$POSTGRES_USER"`

create schema if not exists _realtime;
alter schema _realtime owner to :pguser;
