import assert from 'node:assert/strict';
import test from 'node:test';
import { auditPdfWebFormReadiness } from './cli.mjs';

test('inventories AcroForm text, button, choice, signature, and required flags accurately', () => {
	const pdf = Buffer.from(
		`%PDF-1.7
1 0 obj << /Type /Catalog /AcroForm << /Fields [2 0 R 3 0 R 4 0 R 5 0 R] >> >> endobj
2 0 obj << /FT /Tx /T (email) /Ff 2 >> endobj
3 0 obj << /FT /Btn /T (agree) /Ff 2 >> endobj
4 0 obj << /FT /Ch /T (state) >> endobj
5 0 obj << /FT /Sig /T (signature) >> endobj
%%EOF
`,
		'latin1'
	);
	const res = auditPdfWebFormReadiness(pdf);
	assert.equal(res.readiness, 'acroform-ready');
	assert.equal(res.totalFields, 4);
	assert.equal(res.requiredCount, 2);
	assert.deepEqual(res.counts, { text: 1, button: 1, choice: 1, signature: 1 });
	assert.equal(res.findings.length, 0);
});

test('flags legacy XFA and flat zero-field PDFs cleanly', () => {
	const xfa = Buffer.from('%PDF-1.7\n1 0 obj << /AcroForm << /XFA 2 0 R >> >> endobj\n%%EOF\n', 'latin1');
	assert.equal(auditPdfWebFormReadiness(xfa).readiness, 'needs-xfa-conversion');

	const flat = Buffer.from('%PDF-1.7\n1 0 obj << /Type /Catalog >> endobj\n%%EOF\n', 'latin1');
	assert.equal(auditPdfWebFormReadiness(flat).readiness, 'flat-pdf-needs-mapping');
});

test('rejects invalid input', () => {
	assert.throws(() => auditPdfWebFormReadiness(Buffer.from('plain')), /%PDF-/);
});
