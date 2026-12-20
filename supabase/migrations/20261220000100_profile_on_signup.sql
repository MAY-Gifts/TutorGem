-- Create a student profile automatically for every new Auth user.
-- User metadata is used only for the display name, never for authorization.
create or replace function public.handle_new_tutorgem_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.email, ''),
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_tutorgem_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_tutorgem on auth.users;
create trigger on_auth_user_created_tutorgem
after insert on auth.users
for each row execute function public.handle_new_tutorgem_user();
