# InvoiceSplit — local PDF invoice splitter

[Try the six-page example](https://z-en517.github.io/invoice-split-local/) · [Vote on the $9.99 offline edition](https://github.com/Z-en517/invoice-split-local/issues/1)

A batch of six pages can be three invoices. InvoiceSplit reads selectable text locally, keeps consecutive matching invoice numbers together, and previews the filenames before you download anything.

![Example with three invoices and six pages](example.png)

1. Choose **Try a 6-page sample**. No financial records needed.
2. Compare the invoice IDs and customer names against the preview. Use the curved arrow for a continuation, or scissors to start a new invoice.
3. Download the ZIP. You should find three PDFs with 2, 1 and 3 pages, plus a CSV mapping them back to the source.

This public demo handles up to five invoices per batch, 30 MB and 300 pages. For offline use, download index.html and open it in current desktop Chrome. No API key or server required. GitHub hosts the page. File processing happens inside your browser. Only save preferences if the labels contain no personal information.

**Limits** — Text PDFs only. One invoice per page or a single invoice spanning pages. Check the output before sharing it. This is not a redaction tool and does not preserve digital signatures.

**Feedback for bookkeepers** — What is your usual batch size? Which field would you use for filenames? Would you pay $9.99 once for the offline edition without the five-invoice cap? Please share only fictional examples. Issues are public. Do not upload invoices or personal details.

**Private enquiries** — [18569436020@163.com](mailto:18569436020@163.com?subject=InvoiceSplit%20interest). Tell us your batch size and whether $9.99 would work. Please do not send invoices or payment.

Built with PDF.js, pdf-lib and JSZip. Third-party license notices are included in index.html.
