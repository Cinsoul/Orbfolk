# Particle Worlds

Make a small world. Give it an explorer. Leave something for the next visitor.

Xindi’s particle planet is the first world. Click the walking explorer to see a profile, or create a private world with your own explorer. Xindi’s social links and personal timeline are still in **About Xindi** and the header.

## Run locally

Use Node.js 22 or newer. There are no package dependencies to install.

```sh
npm run dev
```

Open the local address printed in your terminal. Run `npm test` for the registry tests and `npm run build` to generate the static site in `dist/`.

## Join the directory

Anyone can propose a character. The quickest path is **Create a world → Save my world → Contribute explorer**, which exports a character JSON. Add it to `community/characters/` and open a pull request. [Contribution guide](CONTRIBUTING.md) · [Example](community/examples/first-explorer.json)

A local draft is not published. A submission does not go live until it is reviewed, merged, and published. Never include private information. The name and social links are contributor-supplied, not verified accounts. This version has no public chat, account system, or live multiplayer. Offline visit files can carry a proposed landmark, and a host must explicitly accept it.

## Structure

- `index.html`, `src/` — page, particle rendering, local editor and validation.
- `community/characters/` — reviewed directory source, one JSON per explorer.
- `scripts/` — dependency-free build, local server and tests.
- GitHub Actions validates PRs; the separate Pages workflow is manual and restricted to `main`.
