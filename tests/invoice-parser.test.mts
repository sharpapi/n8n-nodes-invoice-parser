import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';

import { SharpApiInvoiceParser } from '../nodes/SharpApiInvoiceParser/SharpApiInvoiceParser.node';

import {
	createMockExecuteFunctions,
	dispatched,
	jobStatus,
	runWithTimers,
} from './helpers/mock-execute';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const TWO_INVOICES = JSON.stringify([
	{ document: { number: 'INV-1' }, financials: { total: 100 } },
	{ document: { number: 'INV-2' }, financials: { total: 250 } },
]);

describe('item shape', () => {
	it('emits one item per invoice found in the file', async () => {
		const context = createMockExecuteFunctions({
			params: { binaryPropertyName: 'data', options: {} },
			responses: [dispatched(), jobStatus('success', { result: TWO_INVOICES })],
		});

		const [items] = await runWithTimers(new SharpApiInvoiceParser().execute.call(context as never));

		expect(items).toHaveLength(2);
		expect(items[0].json).toMatchObject({ document: { number: 'INV-1' } });
		expect(items[1].json).toMatchObject({ document: { number: 'INV-2' } });
		expect(items[0].pairedItem).toEqual({ item: 0 });
	});

	it('still emits one item when the file holds a single invoice', async () => {
		const context = createMockExecuteFunctions({
			params: { binaryPropertyName: 'data', options: {} },
			responses: [
				dispatched(),
				jobStatus('success', { result: JSON.stringify([{ document: { number: 'INV-9' } }]) }),
			],
		});

		const [items] = await runWithTimers(new SharpApiInvoiceParser().execute.call(context as never));

		expect(items).toHaveLength(1);
		expect(items[0].json).toMatchObject({ document: { number: 'INV-9' } });
	});

	it('decodes the result even inside the full envelope', async () => {
		const context = createMockExecuteFunctions({
			params: { binaryPropertyName: 'data', options: { simplify: false } },
			responses: [dispatched(), jobStatus('success', { result: TWO_INVOICES })],
		});

		const [items] = await runWithTimers(new SharpApiInvoiceParser().execute.call(context as never));

		expect(Array.isArray((items[0].json as { result: unknown }).result)).toBe(true);
	});
});

describe('invoice submission', () => {
	it('never sends a language field, because the endpoint ignores it', async () => {
		// The backend's ParseInvoiceStoreRequest validates `file` only, and
		// buildInvoicePrompt() never reads a language. Offering the option would
		// be a control that silently does nothing.
		const context = createMockExecuteFunctions({
			params: { binaryPropertyName: 'data', options: { language: 'Polish' } },
			responses: [dispatched(), jobStatus('success', { result: '[]' })],
		});

		await runWithTimers(new SharpApiInvoiceParser().execute.call(context as never));

		expect((context.calls[0].body as FormData).get('language')).toBeNull();
	});

	it('does not offer an Output Language option in the node UI', () => {
		const node = new SharpApiInvoiceParser();
		const optionNames = node.description.properties
			.filter((property) => property.name === 'options')
			.flatMap((property) => (property.options ?? []) as Array<{ name?: string }>)
			.map((option) => option.name);

		expect(optionNames).not.toContain('language');
	});
});
