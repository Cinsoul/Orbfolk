# Particle Worlds

Make a small world. Give it an explorer. Leave something for the next visitor.

Particle is Xindi’s particle planet. Click the walking explorer to see a profile, or create a private world with your own explorer. Xindi’s social links and personal timeline are still in **About Xindi** and the header.

## Run locally

Use Node.js 22 or newer. There are no package dependencies to install.

```sh
npm run dev
```

Open the local address printed in your terminal. Run `npm test` for the registry tests and `npm run build` to generate the static site in `dist/`.

## Join the directory

Anyone can propose a character. The quickest path is **Create a world → Save my world → Profile → Backup and sharing → Preview public version**, which exports a character JSON. Add it to `community/characters/` and open a pull request. [Contribution guide](CONTRIBUTING.md) · [Example](community/examples/first-explorer.json)

A local draft is not published. A submission does not go live until it is reviewed, merged, and published. Never include private information. The name and social links are contributor-supplied, not verified accounts. This version has no public chat, account system, or live multiplayer.

## Build your own world

- Choose hair, glasses, skin tone and outfit. A reference photo can be opened temporarily on-device. It is not analyzed, stored or shared.
- Make life milestones and creations, or accept friend-submitted objects into Shared. Each district displays up to three objects on the globe and five on a list page. A draft holds up to 60 objects including the archive.
- A public character file never contains a reference photo, object history or the private world ID. Bio and links start off unless you opt in.

## Structure

- `index.html`, `src/` — page, particle rendering, local editor and validation.
- `community/characters/` — reviewed directory source, one JSON per explorer.
- `scripts/` — dependency-free build, local server and tests.
- GitHub Actions validates PRs; the separate Pages workflow is manual and restricted to `main`.

## Campus landmark study

Particle has enterable buildings. Open Bayes from the globe or the text entrance, switch between the study space and exterior, and then return to the same location. Clicking the explorer still opens the profile, not the building.

The model is an original, simplified study based on the [Bayes undergraduate campus description](https://www.bayes.citystgeorges.ac.uk/about/find-us) and [LTS Architects’ Drysdale Building reference](https://www.lts-architects.co.uk/project/drysdale-building/), not a measured building model. The [historical Bayes mark](https://commons.wikimedia.org/wiki/File:Bayes_Business_School_Logo.svg) is used only to identify the institution, not to suggest endorsement; the project does not offer it as a community asset.

Particle has four landmarks: Bayes, ESSEC, Orbfolk, and the imagined Arthera Workshop. The Orbfolk landmark records the original prototype, current work, and planned experiments, separately from the Arthera company story. The guide and the surface share the same chapter; visitors can also open the explorer’s World guide without waiting for rotation. ESSEC's exterior uses [the 2022 Cergy entrance reference](https://essec.edu/fr/actualites/journees-portes-ouvertes-2022-venez-vivre-lexperience-essec-le-29-janvier/), not a claimed location or surveyed interior. The ESSEC mark identifies the school; the Arthera mark is from its [official site](https://arthera.xyz/). The Arthera workshop is fictional. These marks identify their owners, not partnerships or endorsements.

The guide switches to the active world's own district data when leaving Xindi's world. The community directory shows only reviewed public profiles with lightweight thumbnails based on the palette and particle rule, not real coordinates, social proximity, or private milestones.

The community directory searches only published explorer names and world names, and filters by particle motion. It renders six worlds at a time; each thumbnail uses the chosen palette and motion style. Particle remains the only entry until another profile is reviewed. Visiting a result loads one planet, and returning to the directory preserves search and focus. This is not a map of real locations or relationships.

Published worlds can be shared with `?world=<reviewed-id>`; `?world=xindi` opens Particle. A reviewed landmark on it can be shared directly, for example `?world=xindi&place=orbfolk`. Links do not encode world data or provide access to a local draft. An unknown ID falls back to the directory.

The founder buildings have separate spherical positions and facing directions; they rotate into and out of view with the planet. In a local world, Design a building supports Workshop, Campus and Tower templates, 1–4 floors, selected colours and headings, and eight fixed plots. Occupied plots cannot be overwritten. Buildings are stored locally and can be included individually in a reviewed public submission. This is a preset-based placement editor, not freeform drag-and-drop or structural simulation.

The building studio's pole-view map supports tap and drag to preview one of the same eight plots. A blocked plot keeps the original selection; releasing over an empty plot selects it, and only the Place building button saves it. Keyboard users can select with the numbered plot controls. See on planet turns the view back to an existing creation's saved location.

## Proposal files for external creative tools

In your own world, open **World studio → Workshop & crew → Collaborate by file**. After placing at least one building, prepare a workspace and share the JSON with a tool of your choice. The workspace contains anonymous handles and plot geometry, not your profile, local world ID, building titles, visit data or account access. Ask the tool to return only the nested proposal object, with moves such as `{"handle":"building-1","plot":2}` (zero-based, so this is Plot 3 in the UI).

Bring the reply back to the same tab and preview it. Missing, stale or foreign receipts, unexpected fields and collisions are rejected. The preview is a before/after list, not an update. Applying saves locally as a single operation; the last proposal can be undone in the current session unless the building layout was edited afterwards. No API credentials, executable code, plug-in connection, or automatic data transfer are involved.

In your private world, Design a walking route lets you pick a placed building and an approaching pace. The preview follows the visible planet contour to a point alongside the building foundation and stops; people who prefer reduced motion see the arrival directly. Saving remembers only the building reference and pace on that device. Public character exports do not include routes. This is one approaching walk, not arbitrary waypoints, collisions, or a full animation editor.

Creative proposals can also include `"route":{"handle":"building-1","speed":"steady"}`, using an exported building handle and a supported pace. An empty moves list is valid for a route-only proposal. Mixed proposals preview the proposed layout and walking destination together, without applying them. Returning to the review or discarding the preview does not save anything; Apply proposal is required for changes.

A route can stop on arrival or wave with the explorer's feet planted. Set it in the private route editor, or include optional `"arrival":"wave"` in the route proposal. Existing routes default to stopping. Reduced-motion previews still show the arrival without the gesture animation.

New visitors start with a minimalist entrance. Start exploring unlocks planet controls, Profile and Community. Public world links skip that gate. Community opens in a separate panel and omits the founder's already visible planet; search appears at three reviewed profiles and the motion filter at six. Personal history and sharing open from the explorer profile. In your own Profile use the share icon to look up a published world by exact ID; private drafts are not shareable.

World Studio presents a quick-create view with two name fields and planet colour chips. A live preview updates without saving; motion, outfit and appearance, reference photo, and optional public-profile fields stay collapsed until requested. Editing the world preserves saved buildings and walking routes.

### Design a planet surface without a server

In World Studio, choose Quiet white, Tide, Ember, or Stardust. The live preview uses the same particle renderer as the planet. The selected style changes only appearance; it does not reposition the explorer, buildings, or objects. Fine-tune the primary color, brightness, grain size, density, and rotation before saving. A saved edit keeps one previous appearance available in the studio. Existing worlds without a style keep their original appearance.

Under **Design with AI**, copy the appearance-only brief to an AI you choose, then paste its JSON and select **Preview JSON**. The built-in aurora example works offline. A preview does not save or publish anything. No external AI call occurs in O Worlds. Do not paste private content into an outside AI unless you intend to share it.

Version 1 accepts 1–3 six-digit HEX colors, a seed in 1–65535, a built-in particle shape, and bounded size, density, spread, speed, banding, and brightness. Extra fields, links, and executable content are rejected. A visit or intentionally submitted community character can carry the selected appearance, not its edit history or AI prompt. Motion is disabled under reduced-motion preferences.

### Crew on Particle

Rivet and Frame walk between points on the sphere when free. Select a worker for its current status or open **Workshop tasks** from Arthera Workshop. Assign a public Orbfolk pull request and Rivet goes to the workshop before checking its exact revision and test results. Frame goes to the Orbfolk showcase when asked to verify and preview an approved draft. The workers return to roaming after the action completes; delays or failed checks never count as completed work. Motion is skipped when reduced motion is enabled. Tasks are local to the current page; there is no connected AI provider, automatic publishing or GitHub write.

Arthera Workshop opens on the official Arthera website card, using a bundled WebP copy of the [homepage’s share image](https://arthera.xyz/og-image.jpg?v=1). Aria Code is the secondary GitHub card, with the public star count shown when GitHub returns it. The building view and work tools are optional; the showcase opens from the globe, the guide, or the explorer’s profile.

Select Rivet or Frame directly for the next action or verified result; the workshop remains an alternate way to inspect the evidence. In your private world choose **World studio → Workshop & crew → Manage crew** to add up to four named workers with custom responsibilities. Select a worker to assign a task at a building or on the planet. Custom work orders are a session-only planning preview; the owner marks them complete. They are neither sent to an AI nor included in public exports.
