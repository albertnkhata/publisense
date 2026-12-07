-- 0077: Platform-admin board merge & logo management tools.
--
-- 1. Allows platform admins (via private.is_platform_admin(auth.uid())) to update
--    board metadata/logos and write to the `board-logos` Storage bucket even on
--    unclaimed boards.
-- 2. Adds public.admin_merge_board(p_from uuid, p_into uuid, p_reason text) so
--    platform admins can consolidate a rebranded or duplicate live board into
--    another live board without losing its posts or followers.
--
-- Rollback: supabase/rollback/0077_down.sql.

-- Allow platform admins alongside board admins to update boards (e.g. logo_path).
drop policy if exists "v2 board update" on public.board;
create policy "v2 board update" on public.board for update to authenticated
  using (private.is_board_admin(id, auth.uid()) or private.is_platform_admin(auth.uid()))
  with check (private.is_board_admin(id, auth.uid()) or private.is_platform_admin(auth.uid()));

-- Allow platform admins alongside board admins to upload/replace/delete board logos.
do $storage$
begin
  if not exists (select 1 from pg_namespace where nspname = 'storage') then
    raise notice '0077: no storage schema here; board-logos policies skipped';
    return;
  end if;

  execute 'drop policy if exists "v2 board-logos insert" on storage.objects';
  execute $p$
    create policy "v2 board-logos insert" on storage.objects for insert to authenticated
      with check (bucket_id = 'board-logos'
                  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|webp)$'
                  and (private.is_board_admin(public.v2_path_board(name), auth.uid())
                       or private.is_platform_admin(auth.uid())))
  $p$;

  execute 'drop policy if exists "v2 board-logos update" on storage.objects';
  execute $p$
    create policy "v2 board-logos update" on storage.objects for update to authenticated
      using (bucket_id = 'board-logos'
             and (private.is_board_admin(public.v2_path_board(name), auth.uid())
                  or private.is_platform_admin(auth.uid())))
      with check (bucket_id = 'board-logos'
                  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|webp)$'
                  and (private.is_board_admin(public.v2_path_board(name), auth.uid())
                       or private.is_platform_admin(auth.uid())))
  $p$;

  execute 'drop policy if exists "v2 board-logos delete" on storage.objects';
  execute $p$
    create policy "v2 board-logos delete" on storage.objects for delete to authenticated
      using (bucket_id = 'board-logos'
             and (private.is_board_admin(public.v2_path_board(name), auth.uid())
                  or private.is_platform_admin(auth.uid())))
  $p$;
end
$storage$;

-- Platform-admin board merge RPC: moves posts & followers from p_from -> p_into,
-- recalculates counters, retires orphaned hub, and marks p_from as rejected.
create or replace function public.admin_merge_board(p_from uuid, p_into uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
declare
  v_uid   uuid := auth.uid();
  b_from  public.board;
  b_into  public.board;
  v_why   text := nullif(btrim(coalesce(p_reason, '')), '');
  v_moved integer := 0;
begin
  if v_uid is null then return public.v2_err('sign_in'); end if;
  if not private.is_platform_admin(v_uid) then return public.v2_err('not_allowed'); end if;
  if p_from is null or p_into is null or p_from = p_into then return public.v2_err('same_board'); end if;
  if v_why is null then return public.v2_err('reason_required'); end if;
  if char_length(v_why) > 500 then return public.v2_err('reason_length'); end if;

  -- Lock in deterministic UUID order to prevent deadlocks.
  if p_from < p_into then
    select * into b_from from public.board where id = p_from for update;
    select * into b_into from public.board where id = p_into for update;
  else
    select * into b_into from public.board where id = p_into for update;
    select * into b_from from public.board where id = p_from for update;
  end if;

  if b_from.id is null or b_into.id is null then return public.v2_err('not_found'); end if;
  if b_from.status <> 'live' or b_into.status <> 'live' then return public.v2_err('not_live'); end if;

  -- Move all posts from source board into destination board.
  update public.post
     set board_id = b_into.id
   where board_id = b_from.id;
  get diagnostics v_moved = row_count;

  -- Move board followers without duplicating existing follows on target.
  insert into public.follow (user_id, target, target_id, created_at)
  select user_id, 'board'::public.v2_follow_target, b_into.id, created_at
    from public.follow
   where target = 'board' and target_id = b_from.id
  on conflict (user_id, target, target_id) do nothing;

  delete from public.follow
   where target = 'board' and target_id = b_from.id;

  -- Recalculate post_count and follower_count accurately on both boards.
  update public.board
     set post_count = (
           select count(*) from public.post
            where board_id = b_into.id and hidden_at is null and status <> 'merged'
         ),
         follower_count = (
           select count(*) from public.follow
            where target = 'board' and target_id = b_into.id
         )
   where id = b_into.id;

  update public.board
     set status = 'rejected',
         reviewed_by = v_uid,
         reviewed_at = now(),
         review_note = v_why,
         post_count = 0,
         follower_count = 0
   where id = b_from.id
   returning * into b_from;

  perform public.v2_hub_retire_if_orphan(b_from.hub_id, v_uid);

  insert into public.board_decision (board_id, decision, note, decided_by, submitter)
  values (b_from.id, 'rejected', v_why, v_uid, b_from.created_by);

  return jsonb_build_object(
    'ok', true,
    'moved_posts', v_moved,
    'from_slug', b_from.slug,
    'into_slug', b_into.slug
  );
end
$$;

revoke execute on function public.admin_merge_board(uuid, uuid, text) from public, anon;
grant execute on function public.admin_merge_board(uuid, uuid, text) to authenticated;
