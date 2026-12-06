import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '$lib/constants/storage-keys';

describe('API health across launches', () => {
	let storage: Map<string, string>;

	beforeEach(() => {
		vi.resetModules();
		vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
		storage = new Map();
		vi.stubGlobal('localStorage', {
			getItem: (key: string) => storage.get(key) ?? null,
			setItem: (key: string, value: string) => storage.set(key, value)
		});
	});

	afterEach(() => {
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
	});

	it('probes and loads saved work on the first request after reopening the app', async () => {
		vi.stubGlobal('location', { protocol: 'tauri:', hostname: 'localhost' });
		const network = vi
			.fn()
			.mockRejectedValue(new TypeError('The bundled Tivity server is unavailable'));
		vi.stubGlobal('fetch', network);

		const { listWorkOrders } = await import('./workOrders');
		await expect(listWorkOrders()).rejects.toMatchObject({ body: { reason: 'offline_probe' } });
		expect(JSON.parse(storage.get(STORAGE_KEYS.API_HEALTH_STATE) ?? '{}')).toMatchObject({
			status: 'offline',
			consecutiveFailures: 1
		});
		await expect(listWorkOrders()).rejects.toMatchObject({ body: { reason: 'offline_cooldown' } });
		expect(network).toHaveBeenCalledTimes(1);

		vi.resetModules();
		const saved = [{ work_order_id: 'saved-order' }];
		network.mockResolvedValueOnce(Response.json([])).mockResolvedValueOnce(Response.json(saved));
		const { apiHealth, API_BASE_URL } = await import('./client');
		const reopened = await import('./workOrders');
		expect(get(apiHealth).status).toBe('unknown');
		await expect(reopened.listWorkOrders()).resolves.toEqual(saved);
		expect(network.mock.calls.slice(1).map(([url]) => url)).toEqual([
			API_BASE_URL + '/api/v1/nodes?limit=1',
			API_BASE_URL + '/api/v1/work-orders'
		]);
		expect(get(apiHealth).status).toBe('healthy');
	});

	it('preserves the offline cooldown across web page reloads', async () => {
		vi.stubGlobal('location', { protocol: 'https:', hostname: 'example.test' });
		const network = vi.fn();
		vi.stubGlobal('fetch', network);
		storage.set(
			STORAGE_KEYS.API_HEALTH_STATE,
			JSON.stringify({ status: 'offline', consecutiveFailures: 6, lastFailureAt: Date.now() })
		);

		const { fetchJson } = await import('./client');
		await expect(fetchJson('/api/v1/work-orders')).rejects.toMatchObject({
			body: { reason: 'offline_cooldown' }
		});
		expect(network).not.toHaveBeenCalled();
	});
});
