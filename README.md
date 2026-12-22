# pdf-web-form-readiness-audit

Zero-dependency Node.js (`>=18`) MIT CLI to audit PDF forms before converting them into shareable online web forms. Inventories AcroForm text (`/Tx`), checkbox/radio (`/Btn`), dropdown (`/Ch`), and signature (`/Sig`) fields, counts required flags (`/Ff` bit 2), and detects legacy `/XFA`, JavaScript, and `/Encrypt` blockers.

Need to turn any PDF into a mobile-friendly shareable web form that writes submissions directly back onto your original PDF layout? Use the web companion at **[pdffields.com/pdf-to-web-form](https://www.pdffields.com/pdf-to-web-form)**.

## Quick Start

```bash
node cli.mjs intake-form.pdf
node cli.mjs intake-form.pdf --json
```

## Run Tests

```bash
npm test
```

## License

MIT License - Copyright (c) 2026 [PDFFields](https://www.pdffields.com)
