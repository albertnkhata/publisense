import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { registerServiceWorker } from '../lib/pwa';
import { PwaWatcher, PWA_COPY } from '../shell/PwaWatcher';
import { ToastProvider, useToast } from '../ui';

describe('PwaWatcher', () => {
  it('shows an offline pill while offline', () => {
    render(
      <ToastProvider>
        <PwaWatcher register={false} />
      </ToastProvider>,
    );
    expect(screen.queryByText(PWA_COPY.offline)).toBeNull();
    act(() => void window.dispatchEvent(new Event('offline')));
    expect(screen.getByText(PWA_COPY.offline)).toBeTruthy();
    act(() => void window.dispatchEvent(new Event('online')));
    expect(screen.queryByText(PWA_COPY.offline)).toBeNull();
  });

  it('does not show a false offline pill on boot when navigator.onLine reports false', () => {
    const spy = vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
    try {
      render(
        <ToastProvider>
          <PwaWatcher register={false} />
        </ToastProvider>,
      );
      expect(screen.queryByText(PWA_COPY.offline)).toBeNull();
    } finally {
      spy.mockRestore();
    }
  });

  it('clears the offline pill as soon as a query or mutation succeeds', async () => {
    const client = new QueryClient();
    render(
      <QueryClientProvider client={client}>
        <ToastProvider>
          <PwaWatcher register={false} />
        </ToastProvider>
      </QueryClientProvider>,
    );
    act(() => void window.dispatchEvent(new Event('offline')));
    expect(screen.getByText(PWA_COPY.offline)).toBeTruthy();

    await act(async () => {
      await client.fetchQuery({ queryKey: ['probe'], queryFn: async () => 'ok', networkMode: 'always' });
    });
    expect(screen.queryByText(PWA_COPY.offline)).toBeNull();
  });
});

describe('sticky toast', () => {
  it('stays until its action is taken', () => {
    vi.useFakeTimers();
    const apply = vi.fn();
    function Fire() {
      const { toast } = useToast();
      return <button onClick={() => toast({ message: PWA_COPY.update, onUndo: apply, undoLabel: PWA_COPY.refresh, sticky: true })}>go</button>;
    }
    render(
      <ToastProvider>
        <Fire />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('go'));
    act(() => void vi.advanceTimersByTime(60_000));
    fireEvent.click(screen.getByRole('button', { name: PWA_COPY.refresh }));
    expect(apply).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(PWA_COPY.update)).toBeNull();
    vi.useRealTimers();
  });

  it('can be dismissed manually and is replaced when another toast arrives', () => {
    function Fire() {
      const { toast } = useToast();
      return (
        <>
          <button onClick={() => toast({ message: PWA_COPY.update, onUndo: () => {}, undoLabel: PWA_COPY.refresh, sticky: true })}>sticky</button>
          <button onClick={() => toast('Link copied')}>normal</button>
        </>
      );
    }
    render(
      <ToastProvider>
        <Fire />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('sticky'));
    expect(screen.getByText(PWA_COPY.update)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText(PWA_COPY.update)).toBeNull();

    fireEvent.click(screen.getByText('sticky'));
    expect(screen.getByText(PWA_COPY.update)).toBeTruthy();
    fireEvent.click(screen.getByText('normal'));
    expect(screen.queryByText(PWA_COPY.update)).toBeNull();
    expect(screen.getByText('Link copied')).toBeTruthy();
  });
});

describe('registerServiceWorker version check', () => {
  function setupSwMock(workerVersion: string) {
    const messages: unknown[] = [];
    const waiting = {
      state: 'installed',
      postMessage: vi.fn((data: unknown, transfer?: MessagePort[]) => {
        messages.push(data);
        if (data === 'GET_VERSION' && transfer?.[0]) {
          transfer[0].postMessage(workerVersion);
        }
      }),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as ServiceWorker;

    const reg = {
      waiting,
      installing: null,
      update: vi.fn(() => Promise.resolve()),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    const swContainer = {
      controller: {} as ServiceWorker,
      register: vi.fn(() => Promise.resolve(reg)),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    const origSw = Object.getOwnPropertyDescriptor(window.navigator, 'serviceWorker');
    Object.defineProperty(window.navigator, 'serviceWorker', { configurable: true, value: swContainer });
    return {
      waiting,
      messages,
      reg,
      restore: () => {
        if (origSw) Object.defineProperty(window.navigator, 'serviceWorker', origSw);
        else delete (window.navigator as unknown as Record<string, unknown>).serviceWorker;
      },
    };
  }

  function setAppVersion(version: string | null) {
    document.querySelector('meta[name="app-version"]')?.remove();
    if (version) {
      const m = document.createElement('meta');
      m.setAttribute('name', 'app-version');
      m.setAttribute('content', version);
      document.head.appendChild(m);
    }
  }

  it('silently activates a waiting worker that already matches the running app-version without prompting', async () => {
    setAppVersion('v1-abcd1234');
    const mock = setupSwMock('v1-abcd1234');
    const onUpdate = vi.fn();
    const stop = registerServiceWorker(onUpdate);
    try {
      await vi.waitFor(() => expect(mock.messages).toContain('SKIP_WAITING'));
      expect(onUpdate).not.toHaveBeenCalled();
    } finally {
      stop();
      mock.restore();
      setAppVersion(null);
    }
  });

  it('prompts once when the waiting worker is a newer version than the running page', async () => {
    setAppVersion('v1-old11111');
    const mock = setupSwMock('v1-new22222');
    const onUpdate = vi.fn();
    const stop = registerServiceWorker(onUpdate);
    try {
      await vi.waitFor(() => expect(onUpdate).toHaveBeenCalledTimes(1));
      expect(mock.messages).toEqual(['GET_VERSION']);
      const apply = onUpdate.mock.calls[0]![0] as () => void;
      apply();
      expect(mock.messages).toContain('SKIP_WAITING');
    } finally {
      stop();
      mock.restore();
      setAppVersion(null);
    }
  });
});

describe('manifest and worker', () => {
  const pub = (f: string) => readFileSync(resolve(__dirname, '../../public', f), 'utf8');
  it('manifest is installable', () => {
    const m = JSON.parse(pub('manifest.webmanifest'));
    expect(m.display).toBe('standalone');
    expect(m.start_url).toBe('/');
    expect(m.icons.map((i: { sizes: string; purpose: string }) => `${i.sizes}:${i.purpose}`)).toEqual(['192x192:any', '512x512:any', '512x512:maskable']);
  });
  it('worker never handles API, badge, feed, sitemap or auth paths', () => {
    const src = pub('sw.js');
    const m = src.match(/const BYPASS = (\/.*\/);/);
    expect(m).toBeTruthy();
    const re = new Function(`return ${m![1]}`)() as RegExp;
    for (const p of ['/api/share', '/badge/cursor.svg', '/b/cursor/feed.xml', '/b/cursor/changelog.xml', '/sitemap.xml', '/auth/reset']) expect(re.test(p)).toBe(true);
    for (const p of ['/', '/b/cursor', '/apiary', '/badges']) expect(re.test(p)).toBe(false);
  });
  it('worker replies to GET_VERSION with its VERSION constant', () => {
    const src = pub('sw.js');
    expect(src).toContain("event.data === 'GET_VERSION'");
    expect(src).toContain('event.ports[0].postMessage(VERSION)');
  });
});
