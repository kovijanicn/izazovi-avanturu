-- B1: kupovina samo sa emailom. Server traži postojećeg korisnika po emailu u `profiles`
-- (service role) pre nego što tiho napravi nalog.
create index if not exists profiles_email_idx on public.profiles (email);

-- Supabase čuva email u auth.users malim slovima; profil prati isto.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, lower(coalesce(new.email, '')), new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end $$;
