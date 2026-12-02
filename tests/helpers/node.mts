/**
 * The node under test, and what the shared suites need to know about it.
 *
 * Every other file in tests/ except the node's own <package>.test.mts is
 * identical in the three SharpAPI node repositories, because they exercise
 * nodes/shared/, which is identical too. This file is what differs.
 */
export { SharpApiInvoiceParser as NodeUnderTest } from '../../nodes/SharpApiInvoiceParser/SharpApiInvoiceParser.node';

export const ENDPOINT_PATH = '/finance/parse_invoice';

/** The parameters every run needs, besides `options`. */
export const BASE_PARAMS = { binaryPropertyName: 'data' };
