# Models that nobody has made

The forms that are still a picture: 32 megas of Legends: Z-A and 64 others. Branch `feat/modelos` (worktree `../pokedex-fix`); ask before merging to main, which publishes.

## Specs

- **S1** Proposed and accepted: "**Pikachu con gorra**, partiendo de nuestro Pikachu." "**Una mega de las 32 que faltan**, partiendo de su Pokémon normal." "Te muestro los dos al lado de la imagen oficial y decidís si hacemos el resto."
- **S2** Only with Blender: the owner saw no sense in adding Bob, and the parent agreed.

## Tasks

- [x] T1 (S1, S2) The trial: `pikachu-original-cap` (10094) and `dragonite-mega` (10281), with `scripts/forge`. By the parent.
- [x] T2 First batch, 26 forms: the other seven caps (`scripts/forge/cap.py`) and 19 painted from colourless files: Wooper of Paldea, three Castform, two Wormadam, seven Minior, two Tatsugiri, three Squawkabilly and the original Magearna.
- [x] T3 The other 30 forms that have a colourless file (L5).
- [x] T4 The 31 megas, modelled out of their base.
- [x] T5 Without any file: the six Pikachu in costume and Terapagos, stellar form.

## Log

- **L1** (owner) "Ok pero si Blender ya lo hace e igual lo seguiremos usando Bob no tiene sentido."
- **L2** (owner) "Si. Arranca.elige tu"
- **L3** T1: both seen in the app next to their pictures, from the front, a side and behind. 109 and 276 KB, with the animation of their base. Mega Dragonite stands like our Dragonite, not running; its tail comes round so that its orb is seen.
- **L4** (owner) "Publicalas y luego sigue cob el resto. Gracias" The rest goes in batches, each one shown before it is published: caps and changes of colour, megas with new pieces, and last those with nearly a new body.
- **L5** The first two were published (0fe59c8). Finding: Lilothestitch16/Pokemon-HOME-GLB-Models has colourless files for nearly all the forms that were left, as `pmNNNN_FF_VV`: they only have to be painted with `scripts/paint`. To do, `species:form:variant:id` for `fetch.mjs` (already brought): 479:13:00:10009 550:13:41:10247 555:12:00:10017 555:12:31:10178 641:12:00:10019 642:12:00:10020 645:12:00:10021 647:12:00:10024 648:12:00:10018 670:16:00:10061 681:12:00:10026 741:12:00:10123 741:13:00:10124 741:14:00:10125 778:12:00:10143 800:14:00:10157 845:12:00:10182 845:13:00:10183 849:12:00:10184 876:01:00:10186 890:81:00:10190 892:12:00:10191 893:12:00:10192 902:12:41:10248 925:11:00:10257 964:12:00:10256 1017:12:00:10273 1017:13:00:10274 1017:14:00:10275 1024:12:00:10276. The megas have none.
- **L6** T2 checked on sheets, 12 of them in the app, tsc, lint and 581 tests. `run.mjs all --keep` takes nearly five minutes: run it in the background. Waits for the owner before publishing.
- **L7** (owner) "Si por favor", to publishing each batch as soon as the parent has checked it, without waiting, and showing its sheet.
- **L8** T3: 30 painted, 20 of them seen in the app; tsc, lint, 581 tests and build; no older model changed. `roll` and `hang` in `paint.mjs` put in place tails and arms that files bring stretched. The last colours of Zarude, Urshifu and Eternatus are of this batch.
- **L9** T3 published (982dbb8). T4: the 31 megas, with a box of pieces (`scripts/forge/shapes.py`: leaves, tubes, spikes, plates) and new tools in `forge.py` (`still`, `split`, `copy`, `apart`, `guest`). Seen in the app, 30 of 31 (female Meowstic is the same as the male). They stand still: their bases had no animation, or it was left out. Freer than the official ones: Dragalge, Drampa and Falinks in their pose, Heatran in its feet, Meowstic in its face (its eyes are open). The ones without feet float (`bodies.ts`).
- **L10** T4 published (af562f0) after the checks `forms`, `compare` and `teams`. T5: the costumes are painted on the body of our Pikachu (`suit.py`), which keeps its animation, and what stands out hangs from its bones; stellar Terapagos rests on a crystal made of flat faces. With them every form of the Pokedex has a model.
