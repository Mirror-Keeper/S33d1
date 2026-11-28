# Supabase RLS checklist

Preserve the existing anonymous public SELECT/INSERT model for `public.fragments`.

```sql
alter table public.fragments enable row level security;

create policy "Fragments are publicly readable"
on public.fragments
for select
to anon
using (true);

create policy "Fragments are anonymously insertable"
on public.fragments
for insert
to anon
with check (
  char_length(body) between 1 and 2000
);
```

Do not add UPDATE or DELETE policies for anonymous users.

The static app does not publish credentials: configure its `<html>` data attributes
with the project's public URL and anon/publishable key.
