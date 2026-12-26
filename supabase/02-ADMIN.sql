-- First create the email/password user in Supabase Authentication > Users > Add user.
-- Replace EMAIL_ADMIN with that exact email before clicking Run. Never paste your password here.
do $$
declare admin_id uuid;
begin
 select id into admin_id from auth.users where lower(email)=lower('EMAIL_ADMIN');
 if admin_id is null then raise exception 'Email admin belum ada. Buat user di Authentication terlebih dahulu.'; end if;
 insert into public.ov_admins(user_id) values(admin_id) on conflict do nothing;
end $$;
-- Sign in from https://your-site.vercel.app/admin with that account.
