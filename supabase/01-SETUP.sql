-- ONEVIT STUDIO. Run once in Supabase Dashboard > SQL Editor > New query.
-- Safe to rerun: it preserves your existing content.
begin;
create table if not exists public.ov_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.ov_admins enable row level security;
revoke all on public.ov_admins from anon, authenticated;

create or replace function public.ov_is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.ov_admins where user_id = (select auth.uid())) $$;
revoke all on function public.ov_is_admin() from public;
grant execute on function public.ov_is_admin() to anon, authenticated;

create table if not exists public.ov_categories (
  name text primary key check(char_length(trim(name)) between 1 and 70),
  created_at timestamptz not null default now()
);
create unique index if not exists ov_categories_lower on public.ov_categories(lower(name));
create table if not exists public.ov_projects (
  id text primary key default gen_random_uuid()::text,
  title text not null check(char_length(trim(title)) between 1 and 120),
  category text not null references public.ov_categories(name) on update cascade on delete restrict,
  description text not null default '' check(char_length(description)<=8000),
  status text not null default 'draft' check(status in ('draft','published')),
  featured boolean not null default false,
  images text[] not null default '{}' check(cardinality(images)<=12 and (status='draft' or cardinality(images)>0)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.ov_settings (
  id integer primary key check(id=1),
  data jsonb not null check(jsonb_typeof(data)='object')
);

alter table public.ov_categories enable row level security;
alter table public.ov_projects enable row level security;
alter table public.ov_settings enable row level security;

grant select on public.ov_categories, public.ov_projects, public.ov_settings to anon, authenticated;
grant insert, update, delete on public.ov_categories, public.ov_projects, public.ov_settings to authenticated;
revoke insert, update, delete on public.ov_categories, public.ov_projects, public.ov_settings from anon;

drop policy if exists ov_category_read on public.ov_categories;
create policy ov_category_read on public.ov_categories for select to anon,authenticated using(true);
drop policy if exists ov_category_write on public.ov_categories;
create policy ov_category_write on public.ov_categories for all to authenticated using((select public.ov_is_admin())) with check((select public.ov_is_admin()));

drop policy if exists ov_projects_read on public.ov_projects;
create policy ov_projects_read on public.ov_projects for select to anon,authenticated using(status='published' or (select public.ov_is_admin()));
drop policy if exists ov_projects_write on public.ov_projects;
create policy ov_projects_write on public.ov_projects for all to authenticated using((select public.ov_is_admin())) with check((select public.ov_is_admin()));

drop policy if exists ov_settings_read on public.ov_settings;
create policy ov_settings_read on public.ov_settings for select to anon,authenticated using(id=1);
drop policy if exists ov_settings_write on public.ov_settings;
create policy ov_settings_write on public.ov_settings for all to authenticated using((select public.ov_is_admin())) with check((select public.ov_is_admin()) and id=1);

-- Private bucket: only published work and active studio logo may be signed/read by visitors.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('onevit-media','onevit-media',false,8388608,array['image/webp','image/jpeg','image/png'])
on conflict (id) do update set public=false,file_size_limit=8388608,allowed_mime_types=excluded.allowed_mime_types;

create or replace function public.ov_media_visible(object_name text) returns boolean
language sql stable security definer set search_path = ''
as $$
select exists(select 1 from public.ov_projects where status='published' and object_name=any(images))
or exists(select 1 from public.ov_settings where id=1 and data->>'logo'=object_name);
$$;
revoke all on function public.ov_media_visible(text) from public;
grant execute on function public.ov_media_visible(text) to anon,authenticated;

drop policy if exists ov_storage_read on storage.objects;
create policy ov_storage_read on storage.objects for select to anon,authenticated using (
  bucket_id='onevit-media' and ((select public.ov_is_admin()) or public.ov_media_visible(name))
);
drop policy if exists ov_storage_insert on storage.objects;
create policy ov_storage_insert on storage.objects for insert to authenticated with check (
  bucket_id='onevit-media' and (select public.ov_is_admin()) and name ~ '^uploads/[0-9a-f-]{36}\.(webp|jpg|png)$'
);
drop policy if exists ov_storage_delete on storage.objects;
create policy ov_storage_delete on storage.objects for delete to authenticated using (
  bucket_id='onevit-media' and (select public.ov_is_admin())
);

-- Seed demo content only if settings row hasn't existed yet.
do $$
begin
if not exists(select 1 from public.ov_settings where id=1) then
insert into public.ov_categories(name) values ('Jersey Design'),('Logo Design'),('Apparel Design'),('Poster Design'),('Branding'),('Graphic Design') on conflict do nothing;
insert into public.ov_settings(id,data) values (1, jsonb_build_object(
'brand','ONEVIT STUDIO','headline','Desain yang punya karakter.',
'tagline','Studio desain kreatif untuk jersey, branding, apparel dan desain grafis.',
'about','Kami mengembangkan ide visual menjadi desain yang siap tampil, mulai dari identitas brand hingga desain apparel dan kebutuhan promosi.',
'services',E'Desain jersey & sportswear\nBrand identity & logo\nApparel & streetwear\nPoster, brosur & media promosi',
'whatsapp','','wa_message','Halo ONEVIT STUDIO, saya ingin berkonsultasi tentang proyek desain.','instagram','','behance','','logo','',
'show_whatsapp',true,'show_instagram',true,'show_behance',true
));
insert into public.ov_projects(id,title,category,description,status,featured,images) values
('sample-1','VOLT — Sportswear Concept','Jersey Design','Eksplorasi jersey dengan garis dinamis dan kontras hitam-hijau. Contoh konsep, bukan pekerjaan klien.','published',true,array['demo:0']),
('sample-2','FORM — Visual Identity','Logo Design','Eksplorasi logo geometris dan warna oranye. Contoh konsep.','published',false,array['demo:1']),
('sample-3','PACE — Campaign Poster','Poster Design','Konsep poster olahraga dan tipografi tegas. Contoh konsep.','published',false,array['demo:2']),
('sample-4','AFTERHOURS — Streetwear','Apparel Design','Konsep apparel dengan karakter monokrom. Contoh konsep.','published',false,array['demo:3']),
('sample-5','OUTSIDE — Event Design','Graphic Design','Eksplorasi acara olahraga dan race kit. Contoh konsep.','published',false,array['demo:4']),
('sample-6','MONO — Brand System','Branding','Eksplorasi kemasan dan stationery monokrom. Contoh konsep.','published',false,array['demo:5'])
on conflict(id) do nothing;
end if;
end $$;
commit;
