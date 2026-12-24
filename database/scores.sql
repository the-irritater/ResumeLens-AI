-- Run once as the project owner on a fresh Supabase project.
begin;
create table public.resume_scores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  matched smallint not null,
  total smallint not null check(total between 1 and 500),
  saved_at timestamptz not null default now(),
  constraint valid_counts check(matched between 0 and total)
);
create index resume_scores_owner_time on public.resume_scores(owner_id, saved_at desc);
alter table public.resume_scores enable row level security;
alter table public.resume_scores force row level security;
revoke all on public.resume_scores from public, anon, authenticated;
grant select(id, matched, total, saved_at), insert(matched, total), delete on public.resume_scores to authenticated;
create policy read_own on public.resume_scores for select to authenticated
 using (owner_id = (select auth.uid()));
create policy save_own on public.resume_scores for insert to authenticated
 with check (owner_id = (select auth.uid()));
create policy delete_own on public.resume_scores for delete to authenticated
 using (owner_id = (select auth.uid()));
commit;
