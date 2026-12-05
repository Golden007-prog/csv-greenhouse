# CSV Greenhouse

A browser workbench for the moment a table looks wrong. Open a small CSV or TSV, see exactly which logical records have too few or too many fields, then preview a repair before downloading a revised file and a JSON report.

[Open the workbench](https://golden007-prog.github.io/csv-greenhouse/) · [Contribute a fixture](CONTRIBUTING.md)

[![Seed inventory inspection with both repairs selected, reducing five findings to one.](docs/preview.png)](https://golden007-prog.github.io/csv-greenhouse/)

## Try it

Choose **Seed exchange**. Its header contains two versions of “stock” and an unnamed column. One row ends early and another contains an extra field. Enable **Pad short records** and **Clean header names**. Inspect the fifth column in the preview. The extra field survives and the source finding for mixed numerical and text stock values remains available for review.

The three built-in tables cover different import failures.

| Sample | What it exercises |
| --- | --- |
| Seed exchange | Duplicate and missing column names, short and long records, mixed quantities |
| Field notebook | Semicolons, embedded newlines, escaped quotes, leading-zero plot identifiers |
| Market stall list | Tab-separated fields and collisions between existing and generated header names |

## Run locally

From a clone, use Python 3 to serve the root directory, then open [localhost:8000](http://localhost:8000). A local checkout works without internet access. The webpage only requests its bundled sample catalog.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Use Node.js 20 or newer for the tests. There are no package dependencies.

```sh
node --test
```

## What the report means

- Record 1 is the header. A quoted field may span several physical lines.
- Choose the delimiter explicitly. The parser supports comma, tab, semicolon and pipe, doubled quotes, and CRLF, LF or CR record endings. It rejects ambiguous quoting.
- Header checks trim whitespace and compare labels case-insensitively. Blank header cells get separate findings.
- The mixed-kinds check classifies nonempty values by appearance as number, boolean, date-shaped or text. Leading-zero identifiers stay text. “Date-shaped” checks the spelling, not calendar validity. A mixed column can be intentional.
- Padding extends every short record to the widest input record. Cleaning names runs after padding, trims names, generates names for blanks and makes repeated names unique.
- CSV output preserves cell text, uses the selected delimiter and writes CRLF record endings. Empty fields are quoted. Exports retain spreadsheet formula-like text verbatim. Review files from unfamiliar sources before opening them in a spreadsheet.
- The preview shows up to 10 data records and 12 columns. Exports contain the full table. Limits are 500,000 JavaScript string units, 15,000 data records and 200 columns. Local files must use UTF-8.

## Reuse the module

```js
import { run, writeCSV } from "./greenhouse.mjs";

const { output, report } = run("crop,qty\nBasil,12\nMint", ",", {
  pad: true,
  headers: true
});
console.log(report.before.findings);
console.log(writeCSV(output));
```

## Prior work

Papa Parse implements browser CSV parsing and streaming. Frictionless Table Schema defines declarative fields and constraints. CSV Greenhouse focuses on small files and a visible before/after record of two opt-in repairs. Its checker and parser are implemented in this repository. [Papa Parse](https://www.papaparse.com/) · [Frictionless Table Schema](https://specs.frictionlessdata.io/table-schema/) · [RFC 4180](https://www.rfc-editor.org/rfc/rfc4180)

[MIT license](LICENSE)
