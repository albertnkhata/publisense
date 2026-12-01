import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminRemoveBoard } from '../api/products';

const rpc = vi.hoisted(() => vi.fn());
vi.mock('../api/supabase', () => ({ getSupabase: () => ({ rpc }) }));

describe('adminRemoveBoard (0076)', () => {
  beforeEach(() => rpc.mockReset());

  it('sends the trimmed reason to admin_remove_board', async () => {
    rpc.mockResolvedValue({ data: { ok: true }, error: null });
    await expect(adminRemoveBoard('b1', '  Deprecated ')).resolves.toBeUndefined();
    expect(rpc).toHaveBeenCalledWith('admin_remove_board', { p_board: 'b1', p_reason: 'Deprecated' });
  });

  it('turns server refusals into readable errors', async () => {
    rpc.mockResolvedValue({ data: { ok: false, error: 'not_allowed' }, error: null });
    await expect(adminRemoveBoard('b1', 'x')).rejects.toThrow('You don’t have permission to do that.');
    rpc.mockResolvedValue({ data: { ok: false, error: 'not_live' }, error: null });
    await expect(adminRemoveBoard('b1', 'x')).rejects.toThrow('This product isn’t live anymore.');
  });
});
