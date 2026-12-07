-- 0077: platform admins can merge live boards and upload logos on unclaimed boards.
\set ON_ERROR_STOP 1
begin;

do $$
declare
  v_admin  uuid := gen_random_uuid();
  v_user   uuid := gen_random_uuid();
  v_hub1   uuid;
  v_hub2   uuid;
  v_from   uuid;
  v_into   uuid;
  v_res    jsonb;
begin
  insert into auth.users (id, email) values
    (v_admin, 'admin-merge@example.com'),
    (v_user,  'user-merge@example.com');
  insert into public.profile (id, handle, name) values
    (v_admin, 'admin_merge', 'Admin Merge'),
    (v_user,  'user_merge',  'User Merge')
    on conflict (id) do nothing;
  insert into public.platform_admin (user_id) values (v_admin);

  insert into public.hub (slug, name, status) values ('old-co', 'Old Co', 'live') returning id into v_hub1;
  insert into public.hub (slug, name, status) values ('new-co', 'New Co', 'live') returning id into v_hub2;

  insert into public.board (slug, name, tagline, site, canonical, color, category, hub_id, status, created_by, reviewed_by, reviewed_at)
    values ('old-board', 'Old Board', 'Legacy', 'old.example', 'old.example', '#0047AB', 'code', v_hub1, 'live', v_user, v_admin, now())
    returning id into v_from;
  insert into public.board (slug, name, tagline, site, canonical, color, category, hub_id, status, created_by, reviewed_by, reviewed_at)
    values ('new-board', 'New Board', 'Current', 'new.example', 'new.example', '#0047AB', 'code', v_hub2, 'live', v_user, v_admin, now())
    returning id into v_into;

  insert into public.post (board_id, author_id, type, title, body) values
    (v_from, v_user, 'bug', 'Bug 1 on old board', 'details'),
    (v_from, v_user, 'feature', 'Feature 2 on old board', 'details'),
    (v_into, v_user, 'bug', 'Existing bug on new board', 'details');

  insert into public.follow (user_id, target, target_id) values
    (v_user, 'board', v_from),
    (v_admin, 'board', v_from),
    (v_admin, 'board', v_into);

  -- Non-admin is refused.
  perform set_config('request.jwt.claim.sub', v_user::text, true);
  v_res := public.admin_merge_board(v_from, v_into, 'Rebrand');
  if (v_res ->> 'error') <> 'not_allowed' then
    raise exception 'FAIL non-admin got %', v_res;
  end if;

  -- Admin cannot merge a board into itself.
  perform set_config('request.jwt.claim.sub', v_admin::text, true);
  v_res := public.admin_merge_board(v_from, v_from, 'Self');
  if (v_res ->> 'error') <> 'same_board' then
    raise exception 'FAIL same-board got %', v_res;
  end if;

  -- Admin merges v_from into v_into cleanly.
  v_res := public.admin_merge_board(v_from, v_into, 'Rebranded to New Board');
  if coalesce((v_res ->> 'ok')::boolean, false) is not true then
    raise exception 'FAIL admin merge got %', v_res;
  end if;
  if (v_res ->> 'moved_posts')::int <> 2 then
    raise exception 'FAIL expected 2 moved posts, got %', v_res;
  end if;
  if (select status from public.board where id = v_from) <> 'rejected' then
    raise exception 'FAIL source board not marked rejected';
  end if;
  if (select post_count from public.board where id = v_into) <> 3 then
    raise exception 'FAIL destination post_count expected 3, got %', (select post_count from public.board where id = v_into);
  end if;
  if (select follower_count from public.board where id = v_into) <> 2 then
    raise exception 'FAIL destination follower_count expected 2, got %', (select follower_count from public.board where id = v_into);
  end if;
  if not exists (
    select 1 from public.board_decision
     where board_id = v_from and decision = 'rejected' and note = 'Rebranded to New Board'
  ) then
    raise exception 'FAIL board_decision audit row missing';
  end if;

  raise notice 'ok   admin_merge_board moves posts/followers, recalculates counts, and audits cleanly';
end $$;

rollback;
