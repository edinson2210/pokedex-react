# Augmented reality

The Pokemon in the living room, at its real size. Fourth of the extras. Branch `feat/ra` (worktree `../pokedex-fix`); ask before merging to main, which publishes.

## Specs

- **S1** "Realidad aumentada: el Pokémon en tu living." Android and iPhone: "Mis hijos usan Android todos.. Pero consideras mucho trabajo hacerlo también para iPhone? Para hacerlo para ambos en tal caso"
- **S2** Accepted by the owner:
  - "Un botón "Ver en tu casa" en cada ficha."
  - "El Pokémon aparece a tamaño real: Pikachu de 40 cm en el piso del living."
  - "Los enormes arrancan en versión miniatura para que entren, con un botón para verlos a tamaño real en el patio o la plaza."
  - "Si el teléfono no es compatible, se explica con palabras simples."
  - Android: "Dentro de la misma Pokédex, con la cámara"; "Apoyarlo en el piso, girarlo y caminar alrededor, con nuestros efectos".
  - iPhone and iPad: "Con el visor de realidad aumentada que ya trae el iPhone"; "Lo mismo, pero sin efectos propios, como las nubes Gigamax"; the model is converted "en el momento".
- **S3** Decisions of the parent, open to correction: WebXR of three.js on Android and `USDZExporter` with Quick Look on iPhone, without new packages. The camera is asked for only after pressing the button, and nothing of it is kept or sent. Where the picture replaces the model there is no button.
- **S4** Trying it needs https: a draft of Netlify with its own address, never the published site. The owner has a Samsung S26 Ultra and there is an iPhone at home.

## Tasks

- [x] T1 (S1-S3) Android and iPhone from the page of a Pokemon. Worker, after T2 of `equipos.md`.
- [x] T2 (S4) Draft on Netlify, tried by the owner on both phones. By the parent.

## Log

- **L1** (owner) "Si. Puedes publicarlo. Mis hijos usan Android todos.. Pero consideras mucho trabajo hacerlo también para iPhone? Para hacerlo para ambos en tal caso"
- **L2** (owner) "Si. Mi esposa tieje iPhone. Y si, puedes subirlo", about who can try it and about the draft on Netlify with its own address.
- **L3** T1 took 55 minutes. By the worker: 18 USDZ pass `usdchecker --arkit` and were drawn with RealityKit; a simulated WebXR session; checks `ar`, `forms`, `compare`, `teams` and `quiz`. By the parent: sheets, tsc, lint, 579 tests, reading of the session, and that WebKit accepts a link with a picture and one more child. NOT tried on any phone: that is T2. On iPhone there is no animation, cry nor clouds, and floating ones rest on the floor.
- **L4** (owner) "Si. Funciona bien. Eso fue en iPhone.. Publicalo.." with a picture of Pikachu standing on a bed, with its colours. Android was not mentioned: not confirmed on the Samsung.
