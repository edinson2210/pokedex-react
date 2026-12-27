# Team builder

Teams of six in 3D, for the owner's children. Third of the extras. Branch `feat/equipos` (worktree `../pokedex-fix`); ask before merging to main, which publishes.

## Specs

- **S1** Accepted by the owner ("Si a ambas cosas por favor"):
  - "Seis lugares, con los seis parados juntos en 3D."
  - "Un nombre para el equipo, y varios equipos guardados en el teléfono, así cada hijo tiene el suyo."
  - "Una explicación simple de contra qué tipos es fuerte o débil, con sugerencias para completarlo."
  - "Un enlace para compartirlo."
- **S2** Decisions of the parent, open to correction:
  - `/equipos` lists the saved ones; the team has its own page. The shared link carries the team itself, since there is no server: whoever opens it sees it and may keep it as a new one. It never overwrites a saved one.
  - Everything is saved by itself. Deleting can be undone. Data that is damaged, or from a future version, is never thrown away silently.
  - Any form may be in the team, repeated ones too: children play. No rules of competition.
  - The six are in a team photo: sizes softened so that all of them are seen (the real ones are in the comparator), in the world of the first one.
  - Strong and weak by type only, said that way, in words for children; suggestions say why.
  - Without WebGL, the pictures. Still with reduced motion. Cheap on phones: six models at once, light ones first, never keeping those of another team.
  - Doors: list, and "Sumar a un equipo" on a Pokemon's page.

## Tasks

- [x] T1 (S1, S2) The team builder. Worker.
- [x] T2 Two defects seen by the parent: the measure of the small one covers it in the comparator (Pikachu with Snorlax), and the "Comparar" button treads on the header and the name with the phone lying down. Worker.

## Log

- **L1** (owner) "Si a ambas cosas por favor. Gracias", to publishing the comparator and to the proposal of S1.
- **L2** T1 took 44 minutes with the new limits. Checked by the parent on sheets, tsc, lint, 531 tests and reading the storage; by the worker: build and the checks `teams`, `compare`, `forms`, `quiz`. Limits: on upright phones Charizard covers part of the face of Venusaur, and the cloud of a gigamax may cover somebody behind.
- **L3** (owner) "Si. Puedes publicarlo." T2 checked by the parent on a sheet before and after, tsc, lint, 531 tests and build; by the worker: the whole `compare` check and `low` of `forms`.
