# Add an explorer

1. Fork and clone this repository. With Node.js 22+, run `npm run dev`.
2. Open the printed URL. Select **Create a world**, enter a name and bio, choose an outfit and world rules, and optionally add your public social profiles.
3. Save the world, then choose **Contribute explorer**. Pick a unique lowercase ID, such as `quiet-orbit`, and save the JSON to `community/characters/<id>.json`. If you prefer editing by hand, start from [the example](community/examples/first-explorer.json).
4. Run `npm test`, `npm run check` and `npm run dev` again. Your character should appear under **Community**; visit their world and click the little explorer to check the profile.
5. Submit one pull request with one new character file. A maintainer checks the profile and links. For an edit or removal, open an issue or submit a PR updating your original file.

## What is public

Your submitted file and pull request are public. Share only your own profile links and information you want public. Do not add other people’s personal information, impersonate someone, or include abuse, harassment, or links disguised as another destination. For a private concern, use GitHub’s reporting tools or contact a maintainer privately rather than posting personal details in an issue.

The character file supports only the listed fields and built-in appearance choices: no HTML, JavaScript, remote images, or custom shaders. Reference photos, local drafts, landmarks, and visitor files are not part of a community submission. Profiles in files do not prove identity. A removed profile may still exist in public Git history or previous copies.

For code changes, explain the visitor-facing effect and how you tested it. Keep the directory workflow local-first and the page usable with a keyboard and on a phone.

### Rename a reviewed world

The display name and the share-link ID are separate. Edit the `world.name` in your existing reviewed character file and submit a PR. Keep the file name and `id` unchanged so existing links still work. For Xindi's featured world, a maintainer edits the display name in [src/founder-world.js](src/founder-world.js); `?world=xindi` does not change.

The editor checks the current public catalog and shows a warning for a duplicate. Private drafts can still be saved, but exported new public submissions and the catalog build reject duplicate display names (case, width, repeated spacing and common invisible formatting differences are ignored). A free name is not reserved until reviewed and published. There is no account, network lookup of private drafts, or authentication step in this static release.

#### Ownership and profiles (planned, not available yet)

When accounts are added, keep a stable account ID, a profile record owned by that account, and stable world/object IDs. Account owners should be able to edit drafts, review what will appear publicly, and explicitly migrate or export their local data. Sign-in details, private photos, and unreviewed milestones are not part of the public profile. Renaming a world must not change its ID or public links. After adding a backend, enforce public name uniqueness in a transaction using the same normalization rather than trusting the browser warning. A cached or local “no match” must never act as a reservation.
