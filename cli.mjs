#!/usr/bin/env node
/**
 * pdf-web-form-readiness-audit
 * Zero-dependency MIT CLI to audit PDF forms before converting them into shareable online web forms:
 * counts AcroForm text (/Tx), button/checkbox (/Btn), choice/dropdown (/Ch), and signature (/Sig)
 * fields, identifies required flags (/Ff bit 2), and detects legacy /XFA or /Encrypt blockers.
 *
 * Web companion (turn any PDF into a mobile-friendly shareable web form):
 * https://www.pdffields.com/pdf-to-web-form
 */

import fs from 'node:fs';
import path from 'node:path';

export const MAX_FILE_BYTES = 50 * 1024 * 1024;

export function auditPdfWebFormReadiness(buffer) {
	if (!Buffer.isBuffer(buffer) && !(buffer instanceof Uint8Array)) {
		throw new Error('Input must be a Buffer or Uint8Array.');
	}
	if (buffer.byteLength === 0) throw new Error('Input PDF is empty.');
	if (buffer.byteLength > MAX_FILE_BYTES) throw new Error('Input exceeds 50 MB limit.');
	const head = Buffer.from(buffer.subarray(0, 1024)).toString('latin1');
	if (!head.includes('%PDF-')) throw new Error('Invalid PDF: %PDF- header not found.');

	const raw = Buffer.from(buffer).toString('latin1');
	const hasAcroForm = /\/AcroForm\b/.test(raw);
	const hasXfa = /\/XFA\b/.test(raw);
	const isEncrypted = /\/Encrypt\b/.test(raw);
	const hasJavaScript = /\/(?:JavaScript|JS)\b/.test(raw);

	const counts = { text: 0, button: 0, choice: 0, signature: 0 };
	let requiredCount = 0;

	const objRe = /(\d+)\s+(\d+)\s+obj\b([\s\S]*?)endobj/g;
	let m;
	while ((m = objRe.exec(raw)) !== null) {
		const body = m[3];
		const ft = /\/FT\s*\/(Tx|Btn|Ch|Sig)\b/.exec(body);
		if (!ft) continue;
		if (ft[1] === 'Tx') counts.text++;
		else if (ft[1] === 'Btn') counts.button++;
		else if (ft[1] === 'Ch') counts.choice++;
		else if (ft[1] === 'Sig') counts.signature++;
		const ff = /\/Ff\s+(\d+)/.exec(body);
		if (ff && (Number(ff[1]) & 2)) requiredCount++;
	}

	const totalFields = counts.text + counts.button + counts.choice + counts.signature;
	const findings = [];
	if (isEncrypted) findings.push('PDF is encrypted (/Encrypt); unlock before publishing as a web form.');
	if (hasXfa) findings.push('Legacy dynamic /XFA packet detected; convert to standard AcroForm or visual web fields.');
	if (hasJavaScript) findings.push('Embedded PDF JavaScript (/JS) detected; custom Acrobat scripts do not run inside web browsers.');
	if (totalFields === 0) findings.push('Flat PDF with 0 AcroForm fields; visual field mapping required before sharing.');

	return {
		fileBytes: buffer.byteLength,
		hasAcroForm,
		hasXfa,
		isEncrypted,
		hasJavaScript,
		totalFields,
		requiredCount,
		counts,
		readiness: isEncrypted ? 'blocked-encrypted' : hasXfa ? 'needs-xfa-conversion' : totalFields > 0 ? 'acroform-ready' : 'flat-pdf-needs-mapping',
		findings
	};
}

function runCli(argv) {
	const args = argv.slice(2);
	if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
		console.log(`pdf-web-form-readiness-audit v1.0.0
Audit PDF forms for AcroForm field types, required flags, and XFA/encryption blockers before publishing as web forms.

Usage:
  node cli.mjs <form.pdf> [--json]

Web companion (convert any PDF into a mobile-friendly shareable web form):
  https://www.pdffields.com/pdf-to-web-form`);
		process.exit(0);
	}
	const jsonOut = args.includes('--json');
	const filePath = args.find((a) => !a.startsWith('-'));
	if (!filePath) {
		console.error('Error: missing input PDF path.');
		process.exit(1);
	}
	const report = auditPdfWebFormReadiness(fs.readFileSync(path.resolve(filePath)));
	if (jsonOut) {
		console.log(JSON.stringify(report, null, 2));
		process.exit(report.isEncrypted ? 2 : 0);
	}
	console.log(`File:      ${path.basename(filePath)} (${report.totalFields} field(s), ${report.requiredCount} required)`);
	console.log(`Types:     text=${report.counts.text} | checkbox/radio=${report.counts.button} | dropdown=${report.counts.choice} | signature=${report.counts.signature}`);
	console.log(`Readiness: ${report.readiness}`);
	if (report.findings.length > 0) {
		for (const f of report.findings) console.log(`  - ${f}`);
	}
}

if (import.meta.url === `file://${process.argv[1]}`) {
	runCli(process.argv);
}
