# The recorded voice

The Pokedex speaks with a recorded voice, that also tells the description. Branch `feat/voz`.

## Specs

- **S1** "podemos usar el modelo de prueba para generar la voz que nombra al pokemon y guardarlo en el proyecto para no necesitarlo más". Voice of Fish Audio: `1e35c6f4f46443e69968494c892d6136`.
- **S2** "La voz suena excelente, solo que un poco baja, tuve que subirle todo el volumen a mi Mac.."
- **S3** "esa voz si las nombra bien con su nombre real".
- **S4** "La descripción que suene sola y que, en casos como megaevoluciones y demás no debería sonar, cierto?" The forms say only their name.
- **S5** Accepted with the proposal: a button says it again, it stops when another one comes, and without a recording the voice of the phone speaks.

## Tasks

- [x] T1 (S1, S3, S4) `scripts/voice`: `lines.mjs`, `record.mjs` and `pack.mjs`. 1318 recordings in `public/voices`.
- [x] T2 (S2) All of them at -16 LUFS: the service leaves them at -34.
- [x] T3 (S4, S5) The app: `announcer.ts`, `voice.ts`, the button beside the kind of Pokemon, kept without connection.
- [x] T4 Published, with the OK of the owner: "Si. Publicalo".

## Log

- **L1** (owner) The quotes of S1 to S4, and "Usa la clave de PLX..". The key is never in the project: `record.mjs` takes it from `FISH_API_KEY`.
- **L2** The free model of Fish is for personal projects without profit; they are named in the credits. The voice was uploaded by somebody else, is public and is not marked as licensed: the owner knows it.
- **L3** The clone of the project was deleted by accident and made again from GitHub; the worktree `../pokedex-fix` does not exist any more.
- **L4** 1318 recordings, 2 h 29 min, 54 MB. Between 0.06 and 0.083 s a letter in all the species, without long silences: none is cut nor invents words by its length. Nobody has listened to all of them.
- **L5** (owner) "si vez, cuando el Pokémon tiene formas no muestra su descripción y no la conseguí en toda la página. Hablo de mobile." and "antes de que cargue el modelo 3D tiene una letra y luego se acomoda toda la página. Ese salto se ve mal. Evitemoslos". Now: one kind of letters and shapes in hologram and world (only the colours change), the words wait for the data and the letters, and the description is in the first screen of phones 860 tall or more, or opens the data in the others. Check: `prototypes/checks/still.mjs`.
