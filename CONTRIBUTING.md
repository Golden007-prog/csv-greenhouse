# Contribute a table

Add a synthetic case to [fixtures.json](fixtures.json) when you encounter an import mistake that the current workbench can describe. Please use invented rows and labels. A contribution can consist entirely of data.

1. Add an object with a unique lowercase hyphenated `id`, concise `title`, one-sentence `description`, a literal `delimiter`, and the full input in `source`. The first logical record is the header.
2. Set `before` and `after` to the ordered finding codes before and after both named repairs. The supported codes are `blank-header`, `duplicate-header`, `ragged-row`, and `mixed-kinds`. Findings are emitted for headers first, record widths second and column kinds last.
3. Add `clean`, the full expected output as an array of arrays of strings. Include the header and every retained value. Check it by hand against the source.
4. Run `node --test` with Node 20+ and inspect the sample in the workbench. Open a pull request explaining which import surprise it demonstrates.

To propose a new check, open an issue with a five-to-ten-line synthetic table, the expected finding, and an example that should pass.
