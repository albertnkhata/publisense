-- 0076: platform admins can remove (unpublish) an already-live board with a reason.
\set ON_ERROR_STOP 1
begin;

do $$
declare
  v_admin uuid := gen_random_uuid();
  v_user  uuid := gen_random_uuid();
  v_hub   uuid;
  v_board uuid;
  v_res   jsonb;
begin
  insert into auth.users (id, email) values
    (v_admin, 'admin-rm@example.com'),
    (v_user,  'user-rm@example.com');
  insert into public.profile (id, handle, name) values
    (v_admin, 'admin_rm', 'Admin RM'),
    (v_user,  'user_rm',  'User RM')
    on conflict (id) do nothing;
  insert into public.platform_admin (user_id) values (v_admin);

  insert into public.hub (slug, name, status)
    values ('deprecated-co', 'Deprecated Co', 'live')
    returning id into v_hub;
  insert into public.board (slug, name, tagline, site, canonical, color, category, hub_id, status, created_by, reviewed_by, reviewed_at)
    values ('deprecated-tool', 'Deprecated Tool', 'Old tool', 'deprecated.example', 'deprecated.example', '#0047AB', 'code', v_hub, 'live', v_user, v_admin, now())
    returning id into v_board;

  -- Non-admin is refused.
  perform set_config('request.jwt.claim.sub', v_user::text, true);
  v_res := public.admin_remove_board(v_board, 'Deprecated');
  if (v_res ->> 'error') <> 'not_allowed' then
    raise exception 'FAIL non-admin got %', v_res;
  end if;

  -- Admin without reason is refused.
  perform set_config('request.jwt.claim.sub', v_admin::text, true);
  v_res := public.admin_remove_board(v_board, '   ');
  if (v_res ->> 'error') <> 'reason_required' then
    raise exception 'FAIL empty reason got %', v_res;
  end if;

  -- Admin removes live board cleanly.
  v_res := public.admin_remove_board(v_board, 'Product deprecated');
  if coalesce((v_res ->> 'ok')::boolean, false) is not true then
    raise exception 'FAIL admin remove got %', v_res;
  end if;
  if (select status from public.board where id = v_board) <> 'rejected' then
    raise exception 'FAIL board status was not flipped to rejected';
  end if;
  if not exists (
    select 1 from public.board_decision
     where board_id = v_board and decision = 'removed' and note = 'Product deprecated' and submitter = v_user and decided_by = v_admin
  ) then
    raise exception 'FAIL board_decision audit row missing';
  end if;

  -- Removing an already-rejected board is refused with not_live.
  v_res := public.admin_remove_board(v_board, 'Again');
  if (v_res ->> 'error') <> 'not_live' then
    raise exception 'FAIL second remove got %', v_res;
  end if;

  raise notice 'ok   admin_remove_board enforces admin, reason, audit row, and live-only guard';
end $$;

rollback;
