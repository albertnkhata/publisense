-- Rollback for 0077_v2_admin_board_tools.sql.

drop function if exists public.admin_merge_board(uuid, uuid, text);

drop policy if exists "v2 board update" on public.board;
create policy "v2 board update" on public.board for update to authenticated
  using (private.is_board_admin(id, auth.uid())) with check (private.is_board_admin(id, auth.uid()));

do $storage$
begin
  if not exists (select 1 from pg_namespace where nspname = 'storage') then
    return;
  end if;

  execute 'drop policy if exists "v2 board-logos insert" on storage.objects';
  execute $p$
    create policy "v2 board-logos insert" on storage.objects for insert to authenticated
      with check (bucket_id = 'board-logos'
                  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|webp)$'
                  and private.is_board_admin(public.v2_path_board(name), auth.uid()))
  $p$;

  execute 'drop policy if exists "v2 board-logos update" on storage.objects';
  execute $p$
    create policy "v2 board-logos update" on storage.objects for update to authenticated
      using (bucket_id = 'board-logos' and private.is_board_admin(public.v2_path_board(name), auth.uid()))
      with check (bucket_id = 'board-logos'
                  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|webp)$'
                  and private.is_board_admin(public.v2_path_board(name), auth.uid()))
  $p$;

  execute 'drop policy if exists "v2 board-logos delete" on storage.objects';
  execute $p$
    create policy "v2 board-logos delete" on storage.objects for delete to authenticated
      using (bucket_id = 'board-logos' and private.is_board_admin(public.v2_path_board(name), auth.uid()))
  $p$;
end
$storage$;
