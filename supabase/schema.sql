-- Student Notes Hub — run this once in the Supabase SQL editor.

create extension if not exists "pgcrypto";

-- ---------- tables ----------
create table if not exists public.notes (
    note_id      uuid primary key default gen_random_uuid(),
    title        text not null check (char_length(title) between 3 and 120),
    course       text not null check (char_length(course) between 2 and 80),
    topic        text not null check (char_length(topic) between 2 and 80),
    description  text not null default '' check (char_length(description) <= 500),
    uploader     text not null check (char_length(uploader) between 2 and 60),
    file_name    text not null,             -- original name shown to users
    storage_path text not null unique,      -- object key inside the bucket
    file_type    text not null,
    file_size    integer not null,
    downloads    integer not null default 0,
    created_at   timestamptz not null default now()
);

create table if not exists public.ratings (
    rating_id  uuid primary key default gen_random_uuid(),
    note_id    uuid not null references public.notes(note_id) on delete cascade,
    score      smallint not null check (score between 1 and 5),
    rater_id   text not null,               -- anonymous id kept in the browser
    created_at timestamptz not null default now(),
    unique (note_id, rater_id)              -- one rating per visitor per note
);

create index if not exists notes_course_idx    on public.notes (lower(course));
create index if not exists notes_created_idx   on public.notes (created_at desc);
create index if not exists notes_downloads_idx on public.notes (downloads desc);
create index if not exists ratings_note_idx    on public.ratings (note_id);

-- ---------- views ----------
create or replace view public.notes_with_stats as
select n.*,
       coalesce(round(avg(r.score)::numeric, 2), 0)::float as avg_rating,
       count(r.rating_id)::int                              as rating_count
from public.notes n
left join public.ratings r on r.note_id = n.note_id
group by n.note_id;

create or replace view public.course_stats as
select course,
       count(*)::int              as note_count,
       coalesce(sum(downloads),0)::int as downloads
from public.notes
group by course
order by course;

create or replace view public.platform_stats as
select (select count(*) from public.notes)::int                        as notes,
       (select count(distinct lower(course)) from public.notes)::int   as courses,
       (select coalesce(sum(downloads),0) from public.notes)::int      as downloads,
       (select count(*) from public.ratings)::int                      as ratings;

-- ---------- functions ----------
-- atomic download counter (avoids read-modify-write races)
create or replace function public.increment_downloads(p_note_id uuid)
returns integer language sql as $$
    update public.notes set downloads = downloads + 1
    where note_id = p_note_id
    returning downloads;
$$;

-- ---------- security ----------
-- The FastAPI backend uses the service-role key, which bypasses RLS.
-- RLS is enabled with no policies so the public anon key cannot touch the tables directly.
alter table public.notes   enable row level security;
alter table public.ratings enable row level security;
revoke all on public.notes_with_stats, public.course_stats, public.platform_stats from anon, authenticated;
revoke execute on function public.increment_downloads(uuid) from public, anon, authenticated;

-- ---------- storage ----------
-- Private bucket: files are only reachable through short-lived signed URLs from the backend.
insert into storage.buckets (id, name, public, file_size_limit)
values ('notes', 'notes', false, 10485760)
on conflict (id) do nothing;
