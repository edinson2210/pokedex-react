# 3D comparator

Two Pokemon side by side at their real scale, after fixing the details left by the forms in 3D. Second of the extras. Branch `feat/comparador` (worktree `../pokedex-fix`); ask before merging to main, which publishes.

## Specs

- **S1** The details, as told to the owner: "En ventanas muy bajas, como el celular acostado, los Gigamax quedan cortados arriba." / "Palafin tiene el agua a la altura de los ojos." / "Mega-Diancie, Marowak de Alola y Typhlosion de Hisui brillan de más." / "Una de las pruebas de las formas se colgó una vez y no encontré la causa."
- **S2** "Comparador en 3D: dos Pokémon lado a lado, a escala real." "a los chicos les va a gustar ver a Pikachu al lado de un Gigamax de 28 metros"
- **S3** Decisions of the parent, open to correction:
  - Address `/comparar?a=<slug>&b=<slug>`, each side with its optional form, so that it can be shared and opened directly. Unknown or missing names give a sensible pair, never an error.
  - Real scale means the true ratio of their heights. The one exception is the camera: with very different sizes it starts close to the small one and pulls back until the giant fits; a control goes back to the small one, which is marked when it is too small to be seen.
  - A child's silhouette (1.20 m) can be shown as a reference.
  - They share one world, that of the first one, and a control swaps them.
  - Below: height, weight and the six stats face to face, and who has the advantage by type, in words that a child understands ("Pikachu mide lo mismo que 2 manzanas" style comparisons only when true).
  - Choosing a Pokemon is a search with pictures; a button gives a surprising random pair. Doors: from a Pokemon's page ("Comparar") and from the list.
  - Without WebGL, both pictures at their relative size. Still with reduced motion. Cheap on phones: two models at once, never more.

## Tasks

- [x] T1 (S1) The four details. Worker.
- [x] T2 (S2, S3) The comparator. Worker, after T1: both touch the stage.

## Log

- **L1** (owner) "Si, vamos a hacerlo exactamente en ese orden, el 1 con los detalles de arriba, luego 2, luego 3 y de último 4. Ok?" The order: 1 comparator (with the details), 2 team builder, 3 augmented reality, 4 other painted forms.
- **L2** T1 checked by the parent on sheets (`.playwright-mcp/details/`), tsc, lint and 406 tests; by the worker: build, `forms.mjs` 14/14, `quiz.mjs`. General rules: the water hides at most a fifth (`sunk`), what a body reflects never reaches the bloom (`hologram.ts`), the free area frames the subject in low windows (`room`), and nothing waits for ever (`src/data/patience.ts`, 20 s without a sign). The hang of the check could not be repeated: its cause is still unknown. Seen on about 20 Pokemon, not on a real phone.
- **L3** T2: the worker ran tsc, lint, 465 tests, build and the checks `compare` (12 parts), `forms` and `quiz`. Those that swim, crawl or fly stretched are measured by their length (`LONG` in `bodies.ts`). Comparing registers like the page does, when the world opens. Limits: coiled ones (Onix) are measured by their widest side; no button to try again for the one that did not arrive. It took over two hours: next briefs must bound the visual rounds and the window sizes.
