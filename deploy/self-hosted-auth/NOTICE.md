# Rehearsal service provenance and dependency vetting

This optional, local-only profile uses the coherent Supabase self-hosted Docker snapshot recorded at upstream commit `d95ff5bda979f910698edf0741a9ccbe92fbbbfb` (snapshot recorded in `docker/versions.md`, 2026-09-09). The official guide says the snapshot's images are tested together and warns that changing service images independently may not be compatible.

Pinned images:

- `supabase/postgres:17.6.1.136`, PostgreSQL License, from the official Supabase Docker snapshot.
- `supabase/gotrue:v2.196.0`, MIT, from the same snapshot. The latest standalone Auth tag inspected was `v2.197.0`; the tested stack pin is retained for compatibility.
- `postgrest/postgrest:v14.17`, MIT, from the same snapshot. The latest standalone release inspected was `v16.4`; do not mix it into this profile without a compatibility rehearsal.
- `supabase/realtime:v2.134.10`, Apache-2.0, from the same snapshot. A newer standalone release exists; the stack pin is retained to keep the snapshot coherent.

The three small SQL init scripts in this directory are adapted from `supabase/supabase` at the same immutable commit: `docker/volumes/db/roles.sql`, `realtime.sql`, and `jwt.sql`. Upstream repository license: Apache-2.0, [LICENSE at the pinned commit](https://github.com/supabase/supabase/blob/d95ff5bda979f910698edf0741a9ccbe92fbbbfb/LICENSE). Service source and licenses: [Auth](https://github.com/supabase/auth/tree/v2.196.0), [PostgREST](https://github.com/PostgREST/postgrest/tree/v14.17), and [Realtime](https://github.com/supabase/realtime/tree/v2.134.10).

No npm or Python runtime package was added. These containers run on owned hardware and make no paid API calls. Image pulls need network access, but no container starts unless the `auth-rehearsal` Compose profile is explicitly enabled. No SMTP, social login, API gateway, public host binding, frontend auth change, data import, live migration, or production connection is configured. Image size and RTX/CPU use were not measured here because the profile was not started.
