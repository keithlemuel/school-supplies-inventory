-- People sign in with a username instead of an email address.
--
-- Supabase still needs an email behind every sign-in, so the app builds one
-- from the username (see src/features/auth/username.ts). The username itself
-- is kept on the profile, where it is shown in the app.

alter table public.profiles add column username text;

-- Accounts that already exist get the part of their email before the @.
update public.profiles
set username = left(regexp_replace(lower(split_part(email, '@', 1)), '[^a-z0-9._-]', '', 'g'), 30);

update public.profiles
set username = 'user-' || left(id::text, 6)
where length(username) < 3 or username !~ '^[a-z0-9]';

update public.profiles p
set username = left(p.username, 25) || '-' || left(p.id::text, 4)
where exists (select 1 from public.profiles o where o.username = p.username and o.id < p.id);

alter table public.profiles
  alter column username set not null,
  add constraint profiles_username_format check (username ~ '^[a-z0-9][a-z0-9._-]{2,29}$');

create unique index profiles_username_key on public.profiles (username);

-- New accounts take the username they were created with. An account made
-- without one (from the Supabase dashboard, say) gets the start of its email,
-- adjusted if that is too short or already taken, so creating it never fails.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_username text := lower(trim(coalesce(new.raw_user_meta_data ->> 'username', '')));
begin
  if v_username = '' then
    v_username := left(regexp_replace(lower(split_part(new.email, '@', 1)), '[^a-z0-9._-]', '', 'g'), 30);
    if length(v_username) < 3 or v_username !~ '^[a-z0-9]' then
      v_username := 'user-' || left(new.id::text, 6);
    end if;
    if exists (select 1 from public.profiles where username = v_username) then
      v_username := left(v_username, 25) || '-' || left(new.id::text, 4);
    end if;
  end if;

  insert into public.profiles (id, email, username, full_name)
  values (
    new.id,
    lower(new.email),
    v_username,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), v_username)
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
