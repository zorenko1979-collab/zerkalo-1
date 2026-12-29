-- Trial/subscription entitlement for the closed registration preview.
-- No personal journal or conversation data is stored.
create table public.zerkalo_entitlements (
  user_id uuid primary key references auth.users(id) on delete cascade,
  trial_started_at timestamptz not null default statement_timestamp(),
  subscription_until timestamptz
);
alter table public.zerkalo_entitlements enable row level security;
revoke all on table public.zerkalo_entitlements from public, anon, authenticated;
grant select on table public.zerkalo_entitlements to authenticated;
grant insert (user_id) on table public.zerkalo_entitlements to authenticated;
create policy zerkalo_own_entitlement_read on public.zerkalo_entitlements
  for select to authenticated using ((select auth.uid()) = user_id);
create policy zerkalo_own_entitlement_start on public.zerkalo_entitlements
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- Invoker rights intentionally preserve RLS and column-level grants.
-- A signed-in user can initialize only their own row, never edit dates.
create function public.zerkalo_access_status()
returns table (
  trial_started_at timestamptz,
  trial_ends_at timestamptz,
  subscription_until timestamptz,
  server_now timestamptz
)
language plpgsql volatile security invoker set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise insufficient_privilege using message = 'Authentication required';
  end if;
  insert into public.zerkalo_entitlements(user_id) values (auth.uid())
    on conflict (user_id) do nothing;
  return query select e.trial_started_at,
    e.trial_started_at + interval '120 hours', e.subscription_until,
    statement_timestamp()
  from public.zerkalo_entitlements e where e.user_id = auth.uid();
end;
$$;
revoke all on function public.zerkalo_access_status() from public, anon, authenticated;
grant execute on function public.zerkalo_access_status() to authenticated;
