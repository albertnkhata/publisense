-- 0078: record each email's send outcome on email_log, durably. DRAFT: NOT APPLIED.
-- Needs Albert's approval before it runs on production (four nullable columns on
-- email_log, one function, one pg_cron job every minute, email_delivery recreated;
-- no RLS change, no change to any sender, no backfill beyond what pg_net still holds).
--
-- Why. Every sender (v2_send_code, the notification, DM and digest senders) hands the
-- Resend call to pg_net and logs status 'queued' with pg_net's request_id. Resend's
-- answer lands in net._http_response, which pg_net purges after pg_net.ttl (6 hours on
-- production). email_delivery joined that table live, so once the row was purged every
-- send read 'in flight' forever: we could not tell sent from failed, or how long a
-- send took (#310: the board-claim code email could not be timed).
--
-- What it records, copied from net._http_response while pg_net still holds it:
--   responded_at  when pg_net stored Resend's answer (r.created): queued -> sent latency
--                 is responded_at - created_at
--   status_code   Resend's HTTP status (null when the request itself failed or timed out)
--   provider_id   Resend's email id from a 2xx body ({"id":"..."}); the key a later
--                 Resend webhook (email.delivered / email.bounced) would match on
--   send_error    for a non-2xx or a transport failure: pg_net's error_msg, 'timed out',
--                 or Resend's response body (first 500 characters)
--
-- email_log.status is deliberately left alone. The 20-a-day cap, the 15-minute hold
-- and the weekly-digest unique index all read status = 'queued' as "an email we
-- handed over", so a send that came back 2xx stays 'queued' there and the outcome
-- lives in the new columns and in email_delivery.outcome.
--
-- How. public.v2_email_record_outcomes() copies results for rows from the last 14
-- days that have a request_id and no responded_at yet. pg_cron runs it every minute
-- (well inside the 6-hour ttl, so a cron outage shorter than that loses nothing).
-- A response is only matched to a log row created no more than 5 minutes after it,
-- so a reused pg_net id (if the extension were ever reinstalled) cannot be misread.
-- Where pg_cron or pg_net is absent (CI, plain Postgres) the schedule is skipped and
-- the function returns 0.
--
-- email_delivery now reads only email_log (no live join to net._http_response), so it
-- exists everywhere, CI included. outcome:
--   status other than 'queued'          -> that status (held, batched, skipped, error, ...)
--   recorded 2xx                        -> 'sent'
--   recorded anything else              -> 'failed'
--   no answer yet, under 6 hours old    -> 'in flight' (normally under a minute)
--   no answer and older than 6 hours    -> 'unknown' (pg_net purged it before this
--                                          migration existed; every row before 0078)
-- 'sent' means Resend accepted the email, not that it reached the inbox.
--
-- Rollback: supabase/rollback/0078_down.sql (drops the columns and what they recorded).

alter table public.email_log
  add column if not exists responded_at timestamptz,
  add column if not exists status_code  integer,
  add column if not exists provider_id  text,
  add column if not exists send_error   text;

comment on column public.email_log.responded_at is 'When pg_net stored the provider''s answer (0078). Latency = responded_at - created_at.';
comment on column public.email_log.status_code  is 'Provider HTTP status for this send, copied from net._http_response (0078).';
comment on column public.email_log.provider_id  is 'Resend email id from a 2xx response (0078).';
comment on column public.email_log.send_error   is 'Why the send failed: pg_net error, timeout, or the provider''s response body (0078).';

create or replace function public.v2_email_record_outcomes()
returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare v_n int := 0;
begin
  if to_regclass('net._http_response') is null then
    return 0;
  end if;

  update public.email_log l
     set responded_at = r.created,
         status_code  = r.status_code,
         provider_id  = case when r.status_code between 200 and 299
                             then substring(r.content from '"id"\s*:\s*"([^"]+)"') end,
         send_error   = case when r.status_code between 200 and 299 then null
                             else left(coalesce(nullif(r.error_msg, ''),
                                                case when r.timed_out then 'timed out' end,
                                                nullif(r.content, ''),
                                                'HTTP ' || r.status_code::text,
                                                'no response'), 500) end
    from net._http_response r
   where r.id = l.request_id
     and l.request_id is not null
     and l.responded_at is null
     and l.created_at > now() - interval '14 days'
     and r.created >= l.created_at - interval '5 minutes';
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- Only pg_cron (as postgres) calls it.
revoke execute on function public.v2_email_record_outcomes() from public, anon, authenticated;

drop view if exists public.email_delivery;
create view public.email_delivery with (security_invoker = true) as
select
  l.id,
  l.created_at,
  l.kind,
  l.recipient,
  l.status,
  l.request_id,
  case
    when l.status <> 'queued' then l.status
    when l.responded_at is not null and l.status_code between 200 and 299 then 'sent'
    when l.responded_at is not null then 'failed'
    when l.created_at > now() - interval '6 hours' then 'in flight'
    else 'unknown'
  end as outcome,
  l.status_code,
  l.provider_id,
  l.send_error,
  l.responded_at,
  l.responded_at - l.created_at as send_latency,
  l.detail
from public.email_log l;

-- As 0023: platform admins read it through email_log's RLS; anon never.
revoke all on table public.email_delivery from anon, authenticated;
grant select on table public.email_delivery to authenticated;

-- ---------------------------------------------------------------- schedule (pg_cron, when available)
do $cron$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    -- cron.schedule(name, ...) replaces a job of the same name, so re-running is safe.
    perform cron.schedule('v2-email-record-outcomes', '* * * * *', 'select public.v2_email_record_outcomes()');
  else
    raise notice '0078: pg_cron is not available here; send outcomes are not recorded on a schedule';
  end if;
end
$cron$;

notify pgrst, 'reload schema';
