import { describe, expect, it, vi } from 'vitest';

describe('application bootstrap', () => {
  it('starts the app with its configuration', async () => {
    const bootstrap = vi.fn().mockResolvedValue({});
    vi.doMock('@angular/platform-browser', () => ({ bootstrapApplication: bootstrap }));
    await import('../main');
    expect(bootstrap).toHaveBeenCalledOnce();
    expect(bootstrap.mock.calls[0][1].providers.length).toBeGreaterThan(0);
    vi.doUnmock('@angular/platform-browser');
  });
});
