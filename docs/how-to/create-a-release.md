# Create a release

For maintainers. A release is published from the head of `main` with
`npm run repo-publish-quick`.

1. Review the GitHub issues and pull requests; merge what belongs in the
   release.
2. Add the release to `CHANGES.md` (`## X.Y.Z YYYY-MM-DD` and the notes)
   and set `"version"` in `package.json` by hand. Do not use
   `npm version`, which commits and tags by itself.
3. Run the examples:
   `npm install --no-save @seneca/web-adapter-express`, then
   `for f in docs/examples/*.js; do node $f; done`. Each one exits on
   its own.
4. In a clean, up-to-date checkout of `main` with the dependencies
   installed, run `npm run repo-publish-quick`. It runs `prettier` and
   the tests, then commits everything as `vX.Y.Z` (an empty commit when
   nothing changed), pushes `main`, tags `vX.Y.Z`, pushes the tag and
   publishes with `npm publish`. `npm run repo-publish` does the same
   after a fresh install.
5. On the [GitHub releases page][Releases], draft a release for the tag,
   paste the `CHANGES.md` entry and publish it.
6. Notify the core maintainers.

If the `.patches` folder is still present, apply the workflow patch
first (`git am .patches/*.patch`) so that continuous integration runs
for the release; see [.patches/README.md](../../.patches/README.md).

[Releases]: https://github.com/senecajs/seneca-web/releases
