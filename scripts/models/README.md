# Models

`pnpm models` writes `public/data/models.json`, the book of 3D models that the app can use, and `public/models/`, our own copies of the few files that need a change. The contract is `ModelBook` in `src/data/types.ts`.

The files come from [Pokemon-3D-api/assets](https://github.com/Pokemon-3D-api/assets), pinned to one commit and served by jsDelivr. The models belong to Nintendo, Creatures and GAME FREAK. The first run downloads about half a gigabyte to the temporary folder of the system, and the next ones reuse it. The files are only read as data.

## Decisions

`decisions.json` says what is done with each species, after looking at all of them. A species without an entry is used as it comes. Every entry has a reason: `why`, or `exclude` itself.

| Key                  | What it does                                                                                                                                                                                                                                                          |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `exclude`            | The species gets no model, and the app projects its picture                                                                                                                                                                                                           |
| `turn`               | Radians to turn it so that it faces the camera                                                                                                                                                                                                                        |
| `clip`               | Name of the clip to loop                                                                                                                                                                                                                                              |
| `loop`               | `[from, to]` in seconds: keeps only that piece, closed so that it does not jump                                                                                                                                                                                       |
| `freeze`             | `{ clip, at }`: it stands as in that moment                                                                                                                                                                                                                           |
| `arms`               | Degrees under the horizon to lower its arms, or `{ down, forward, elbow, left, right }`                                                                                                                                                                               |
| `bones`              | `{ name: [x, y, z] }`: degrees to turn a bone around the axes of the world                                                                                                                                                                                            |
| `whole`              | `[x, y, z]`: degrees to turn all of it                                                                                                                                                                                                                                |
| `move`               | `{ name: [x, y, z] }`: moves a bone or a part                                                                                                                                                                                                                         |
| `remove`             | Names of parts: `name`, `name#1` for one of its materials, `start*`                                                                                                                                                                                                   |
| `pieces`             | `[[x, y, z], [x, y, z]]`: removes the loose pieces inside that box                                                                                                                                                                                                    |
| `cut`                | `{ y: [low, high] }`: removes what is out of that range, on any axis                                                                                                                                                                                                  |
| `clean`              | Removes invisible parts and coarse copies drawn over the good one                                                                                                                                                                                                     |
| `opaque`             | Names of materials saved as transparent by mistake, or `true` for all                                                                                                                                                                                                 |
| `iris`               | `{ part, from, to, size }`: resizes or moves an iris painted on its own layer. With `clip`, the part of the eye, it is painted only over the white of it, or over `white: [r, g, b]`; less `shadow` than 0.27 when the skin is almost white. A list for more than one |
| `paint`              | `{ part: svg }`: draws over the picture of a part, where a whole picture goes from 0 to 100, or makes one when it was lost. `{ under }` fills its holes with a colour, and `{ alone: true, draw }` leaves the old picture out                                         |
| `lift`               | `{ part: share }`: takes a layer away from what it covers, by a share of its own size                                                                                                                                                                                 |
| `colour`             | `{ part: "#rrggbb" }`: the colour of a part, that multiplies its picture                                                                                                                                                                                              |
| `contrast`           | `{ part: power }`: darkens the colours of the points, and leaves their white                                                                                                                                                                                          |
| `bend`               | `{ under, radius, wide, z }`: lays backwards the tail that hangs under a height, in files without bones                                                                                                                                                               |
| `uncolour`           | Ignores the colours of the points                                                                                                                                                                                                                                     |
| `copy`               | Makes a copy only to drop lights, glass or instances                                                                                                                                                                                                                  |
| `texture`, `quality` | Limits for its textures, 1024 pixels and 82 when missing                                                                                                                                                                                                              |
| `shiny`              | `false` to leave the shiny file out, or keys only for it, where `null` takes one away                                                                                                                                                                                 |

A file gets a copy when a decision changes it or when it is over 1 MB. Copies have one clip at most, WebP textures, up to 40 000 triangles and Draco. Without a clip they lose their skeleton too.

The book has one `clip` for both files. A few shiny files have none (81, 134, 135, 196, 197 and 210), so look for the clip in the file before playing it.

## Looking at them

`sheets.mjs` draws contact sheets in a headless Chrome and leaves them in `.playwright-mcp/models/`, out of git:

```sh
node scripts/models/sheets.mjs source          # every file as it comes
node scripts/models/sheets.mjs book 1-151      # what the app will show, * for our copies
node scripts/models/sheets.mjs sides 25,133    # from four sides
node scripts/models/sheets.mjs clips 6 --all   # six moments of every clip of a file
node scripts/models/sheets.mjs loops           # six moments of the chosen clips
```

`faces.mjs` draws faces next to the official pictures, with the materials of the app, so it needs the app running (`pnpm dev`). It leaves them in `.playwright-mcp/eyes/`:

```sh
node scripts/models/faces.mjs 1-151                    # picture, front and three quarters
node scripts/models/faces.mjs 8,417 --body             # the whole body, to see what floats
node scripts/models/faces.mjs 9 --shiny --size=400
node scripts/models/faces.mjs 9 --before=/tmp/old      # next to an older copy of public/
```

The app paints the grey materials of fire types as flames. A grey part that is not fire needs a drop of colour, as in 485 and 667.

To change one: edit `decisions.json`, run `pnpm models 25` to make only that one, and look at it with `sheets.mjs book 25`. `pnpm models` never deletes: it stops and names the copies that nothing uses any more.
