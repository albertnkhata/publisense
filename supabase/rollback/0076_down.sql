-- Rollback for 0076_v2_admin_remove_board.sql.

drop function if exists public.admin_remove_board(uuid, text);
