-- Daily reservations are server-owned; only numeric usage is stored.
create schema zerkalo_private;
revoke all on schema zerkalo_private from public, anon, authenticated;
grant usage on schema zerkalo_private to authenticated;

create table zerkalo_private.daily_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day_utc date not null,
  kind text not null check (kind in ('chat','patterns','photo','voice')),
  used integer not null check (used >= 0),
  primary key (user_id, day_utc, kind)
);
alter table zerkalo_private.daily_usage enable row level security;
revoke all on table zerkalo_private.daily_usage from public, anon, authenticated;

-- Definer only in a non-exposed schema. The invoker wrapper exposes the narrow
-- operation: increment the calling user's own usage, never read/edit another row.
create function zerkalo_private.reserve_daily(p_kind text,p_units integer)
returns table (allowed boolean, remaining integer, max_units integer, reset_at timestamptz)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  d date := (statement_timestamp() at time zone 'UTC')::date;
  cap integer;
  consumed integer;
  accepted boolean;
begin
  if uid is null then raise insufficient_privilege using message='Authentication required'; end if;
  if not exists(select 1 from public.zerkalo_entitlements e where e.user_id=uid
    and (e.trial_started_at+interval '120 hours'>statement_timestamp() or e.subscription_until>statement_timestamp()))
    then raise insufficient_privilege using message='No active entitlement';
  end if;
  cap := case p_kind when 'chat' then 30 when 'patterns' then 3 when 'photo' then 3 when 'voice' then 600 else null end;
  if cap is null or p_units is null or p_units<1 or p_units>cap or (p_kind<>'voice' and p_units<>1)
    then raise invalid_parameter_value using message='Invalid quota request';
  end if;

  -- The primary key and conditional ON CONFLICT update provide atomic
  -- admission under concurrency; a rejected request never increments usage.
  insert into zerkalo_private.daily_usage as u (user_id,day_utc,kind,used)
    values(uid,d,p_kind,p_units)
    on conflict(user_id,day_utc,kind) do update set used=u.used+excluded.used
    where u.used+excluded.used<=cap
    returning u.used into consumed;
  accepted := found;
  if not accepted then
    select u.used into consumed from zerkalo_private.daily_usage u
      where u.user_id=uid and u.day_utc=d and u.kind=p_kind;
  end if;
  return query select accepted, greatest(0,cap-coalesce(consumed,cap)),cap,
    ((d+1)::timestamp at time zone 'UTC');
end;
$$;
revoke all on function zerkalo_private.reserve_daily(text,integer) from public, anon, authenticated;
grant execute on function zerkalo_private.reserve_daily(text,integer) to authenticated;

create function public.zerkalo_reserve_daily(p_kind text,p_units integer)
returns table (allowed boolean, remaining integer, max_units integer, reset_at timestamptz)
language sql volatile security invoker set search_path = ''
as $$ select * from zerkalo_private.reserve_daily(p_kind,p_units) $$;
revoke all on function public.zerkalo_reserve_daily(text,integer) from public, anon, authenticated;
grant execute on function public.zerkalo_reserve_daily(text,integer) to authenticated;
