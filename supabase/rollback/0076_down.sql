-- Rollback for 0076_v2_admin_remove_board.sql.

drop function if exists public.admin_remove_board(uuid, text);

update public.board_decision set decision = 'rejected' where decision = 'removed';
alter table public.board_decision drop constraint if exists board_decision_decision_check;
alter table public.board_decision
  add constraint board_decision_decision_check check (decision in ('approved', 'rejected'));
