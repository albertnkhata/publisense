-- Rollback for 0078 (email send outcomes). Stops the schedule, drops the recorder,
-- puts email_delivery back as 0015 made it (a live join to net._http_response, only
-- where pg_net exists) and drops the four columns. What they recorded (send times,
-- status codes, Resend ids, errors) is lost; take a copy first if it is wanted.
begin;
do $$
declare v_found boolean := false;
begin
  if to_regclass('cron.job') is not null then
    execute 'select exists (select 1 from cron.job where jobname = $1)' into v_found using 'v2-email-record-outcomes';
    if v_found then
      execute 'select cron.unschedule($1)' using 'v2-email-record-outcomes';
    end if;
  end if;
end $$;

drop function if exists public.v2_email_record_outcomes();
drop view if exists public.email_delivery;

do $view$
begin
  if to_regclass('net._http_response') is not null then
    execute $v$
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
          when r.status_code is null then 'in flight'
          when r.status_code between 200 and 299 then 'sent'
          else 'failed'
        end as outcome,
        r.status_code,
        nullif(r.content, '') as provider_response,
        l.detail
      from public.email_log l
      left join net._http_response r on r.id = l.request_id;
    $v$;
    execute 'revoke all on table public.email_delivery from anon, authenticated';
    execute 'grant select on table public.email_delivery to authenticated';
  end if;
end $view$;

alter table public.email_log
  drop column if exists responded_at,
  drop column if exists status_code,
  drop column if exists provider_id,
  drop column if exists send_error;
commit;
notify pgrst, 'reload schema';
