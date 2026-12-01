-- 0076: Allow platform admins to remove (unpublish) an already-live board.
--
-- Previously decide_board only acted on `pending` boards; once approved (`live`),
-- platform admins had no UI or RPC way to retire a deprecated or unwanted board.
--
-- public.admin_remove_board(p_board uuid, p_reason text):
--   * Enforces private.is_platform_admin(auth.uid()) server-side.
--   * Requires a live board and a non-empty reason (<= 500 chars).
--   * Flips board.status to 'rejected' (immediately hiding the board and its posts
--     via v2_board_visible and freeing canonical uniqueness), retires any orphaned
--     company/singleton hub, and writes an audit row to public.board_decision.
--
-- Rollback: supabase/rollback/0076_down.sql.

-- A removal is not a review rejection: give it its own decision value so the audit
-- trail (and anything reading board_decision, e.g. the submitter's RLS view) can tell them apart.
alter table public.board_decision drop constraint if exists board_decision_decision_check;
alter table public.board_decision
  add constraint board_decision_decision_check check (decision in ('approved', 'rejected', 'removed'));

create or replace function public.admin_remove_board(p_board uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
declare
  v_uid uuid := auth.uid();
  b     public.board;
  v_why text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if v_uid is null then return public.v2_err('sign_in'); end if;
  if not private.is_platform_admin(v_uid) then return public.v2_err('not_allowed'); end if;

  select * into b from public.board where id = p_board for update;
  if not found then return public.v2_err('not_found'); end if;
  if b.status <> 'live' then return public.v2_err('not_live'); end if;
  if v_why is null then return public.v2_err('reason_required'); end if;
  if char_length(v_why) > 500 then return public.v2_err('reason_length'); end if;

  update public.board
     set status = 'rejected',
         reviewed_by = v_uid,
         reviewed_at = now(),
         review_note = v_why
   where id = b.id
   returning * into b;

  perform public.v2_hub_retire_if_orphan(b.hub_id, v_uid);

  insert into public.board_decision (board_id, decision, note, decided_by, submitter)
  values (b.id, 'removed', v_why, v_uid, b.created_by);

  return jsonb_build_object('ok', true, 'status', b.status, 'slug', b.slug);
end
$$;

revoke execute on function public.admin_remove_board(uuid, text) from public, anon;
grant execute on function public.admin_remove_board(uuid, text) to authenticated;
