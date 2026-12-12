-- Email send outcomes (0078, #310 follow-up): Resend's answer is copied from pg_net's
-- response table onto email_log before pg_net purges it, and email_delivery reads it.
-- Stubs net._http_response inside a transaction that ROLLS BACK. Own fixtures.
--
--   psql ... -v ON_ERROR_STOP=1 -qtA -f supabase/tests/v2_email_send_outcome_test.sql

\set ON_ERROR_STOP 1
begin;
set local statement_timeout = '60s';

create function pg_temp.expect(label text, ok boolean) returns void language plpgsql as $$
begin
  if ok is distinct from true then raise exception 'FAIL %', label; end if;
  raise notice 'ok   %', label;
end $$;

-- ------------------------------------------------------------ without pg_net

do $stub$
begin
  if to_regnamespace('net') is not null then
    raise exception 'this test stubs pg_net; run it only on the CI database';
  end if;
end
$stub$;

select pg_temp.expect('no pg_net: the recorder does nothing and does not fail',
  public.v2_email_record_outcomes() = 0);

select pg_temp.expect('anon cannot run the recorder',
  not has_function_privilege('anon', 'public.v2_email_record_outcomes()', 'execute'));
select pg_temp.expect('authenticated cannot run the recorder',
  not has_function_privilege('authenticated', 'public.v2_email_record_outcomes()', 'execute'));
select pg_temp.expect('anon cannot read email_delivery',
  not has_table_privilege('anon', 'public.email_delivery', 'select'));

-- ------------------------------------------------------------ pg_net stub (shape of pg_net 0.20)

create schema net;
create table net._http_response (
  id bigint, status_code integer, content_type text, headers jsonb, content text,
  timed_out boolean, error_msg text, created timestamptz not null default now()
);

-- Fixtures: one email_log row per case, request ids out of the way of anything real.
create temp table c (name text primary key, log_id uuid);
create function pg_temp.log(p_name text, p_req bigint, p_status text, p_created timestamptz) returns void language sql as $$
  with i as (
    insert into public.email_log (kind, recipient, status, request_id, created_at)
    values ('v2_domain_code', p_name || '@mail.publisense-ci.net', p_status, p_req, p_created)
    returning id)
  insert into c select p_name, id from i;
$$;
create function pg_temp.row(p_name text) returns public.email_delivery language sql as $$
  select d.* from public.email_delivery d join c on c.log_id = d.id where c.name = p_name;
$$;

select pg_temp.log('sent',     9000001, 'queued',  now() - interval '10 minutes');
select pg_temp.log('rejected', 9000002, 'queued',  now() - interval '10 minutes');
select pg_temp.log('timeout',  9000003, 'queued',  now() - interval '10 minutes');
select pg_temp.log('pending',  9000004, 'queued',  now() - interval '1 minute');
select pg_temp.log('purged',   9000005, 'queued',  now() - interval '3 days');
select pg_temp.log('reused',   9000006, 'queued',  now() - interval '1 hour');
select pg_temp.log('held',     null,    'held',    now() - interval '1 minute');

insert into net._http_response (id, status_code, content, timed_out, error_msg, created) values
  (9000001, 200, '{"id":"01a22b40-dcae-761a-8ff0-77be33edac2d"}', false, null, now() - interval '10 minutes' + interval '2 seconds'),
  (9000002, 422, '{"statusCode":422,"name":"validation_error","message":"Invalid `to` field."}', false, null, now() - interval '10 minutes' + interval '1 second'),
  (9000003, null, null, true, 'Timeout of 8000 ms reached', now() - interval '10 minutes' + interval '8 seconds'),
  -- a response far older than its log row: an id pg_net handed out before, not this send's answer
  (9000006, 200, '{"id":"stale"}', false, null, now() - interval '2 hours');

select pg_temp.expect('before recording: an answered send still reads in flight',
  (pg_temp.row('sent')).outcome = 'in flight');

select pg_temp.expect('the recorder copies the three answers it can match',
  public.v2_email_record_outcomes() = 3);
select pg_temp.expect('a second run finds nothing new',
  public.v2_email_record_outcomes() = 0);

-- 2xx: sent, Resend id, latency
select pg_temp.expect('2xx: outcome sent, status 200',
  (select outcome = 'sent' and status_code = 200 from pg_temp.row('sent')));
select pg_temp.expect('2xx: Resend id kept, no error',
  (select provider_id = '01a22b40-dcae-761a-8ff0-77be33edac2d' and send_error is null from pg_temp.row('sent')));
select pg_temp.expect('2xx: queued -> sent latency is the time Resend took',
  (select send_latency = interval '2 seconds' from pg_temp.row('sent')));
select pg_temp.expect('2xx: email_log.status stays queued (the daily cap and hold count it)',
  (select status = 'queued' from public.email_log where id = (select log_id from c where name = 'sent')));

-- non-2xx: failed with Resend's body
select pg_temp.expect('422: outcome failed with Resend''s message and no id',
  (select outcome = 'failed' and status_code = 422 and provider_id is null
          and send_error like '%Invalid `to` field.%' from pg_temp.row('rejected')));

-- transport failure: failed with pg_net's error
select pg_temp.expect('timeout: outcome failed with pg_net''s error',
  (select outcome = 'failed' and status_code is null and send_error = 'Timeout of 8000 ms reached'
          and responded_at is not null from pg_temp.row('timeout')));

-- no answer yet / answer purged / not a send
select pg_temp.expect('no answer yet and recent: in flight',
  (select outcome = 'in flight' and responded_at is null from pg_temp.row('pending')));
select pg_temp.expect('no answer and past pg_net''s ttl: unknown, not in flight forever',
  (select outcome = 'unknown' from pg_temp.row('purged')));
select pg_temp.expect('a response older than the send is not taken as its answer',
  (select outcome = 'in flight' and provider_id is null from pg_temp.row('reused')));
select pg_temp.expect('a held row keeps its own status as the outcome',
  (select outcome = 'held' from pg_temp.row('held')));

-- the answer arrives later and the next run picks it up
insert into net._http_response (id, status_code, content, timed_out, created)
  values (9000004, 202, '{"id":"later-id"}', false, now());
select pg_temp.expect('a later answer is recorded on the next run',
  public.v2_email_record_outcomes() = 1
  and (select outcome = 'sent' and provider_id = 'later-id' from pg_temp.row('pending')));

-- once recorded, purging pg_net's copy changes nothing
delete from net._http_response;
select pg_temp.expect('after pg_net purges its responses the outcome survives',
  (select outcome = 'sent' and status_code = 200 from pg_temp.row('sent'))
  and (select outcome = 'failed' from pg_temp.row('rejected')));

rollback;
