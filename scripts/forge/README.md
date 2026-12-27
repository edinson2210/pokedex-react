# Forms that nobody has modelled

Some forms have no 3D file anywhere: the caps of Pikachu, the megas of Legends: Z-A. These scripts
make them with Blender out of the model that we already have of that species, which keeps its bones,
its animation and its colours.

```bash
node scripts/forge/build.mjs 10094     # one, by the id of its form in PokeAPI
node scripts/forge/build.mjs all       # all of them
```

It writes `public/models/forged/<id>.glb` and `public/data/forged-models.json`. Tried with Blender
5.3; `BLENDER` says where it is, and `WORDS=1` shows what it says. Quick pictures of each one stay in
`.playwright-mcp/forge/work`.

## A recipe

`<id>.py`, with the id of its base in its line `# base:`. `cap.py` is what the caps share. Every place is of the world at the first frame of
the animation: Z up, the Pokemon looks at -Y. What `forge.py` gives:

| | |
|---|---|
| `Forge(source)` | Opens the model, posed, and joins the borders that files bring cut. `still=True` for those without animation: its places are in heights |
| `reshape(change)` | Moves the vertices of the body where they are seen: ears, wings, a tail |
| `remove(chosen)` | Takes parts away |
| `repaint(change)` | Changes the pictures of the body, knowing where each point is on it |
| `hang(piece, bone)` | A new piece follows a bone |
| `grid`, `mesh`, `paint`, `picture` | New pieces and their colours |
| `shapes.py` | Ready pieces: `leaf`, `tube`, `spike`, `ball`, `plate`, `flame`, and colours for them |

Look at the result in the app next to its official picture: the light of Blender is another one.

`node scripts/forge/study.mjs <base.glb> <picture> <sheet.jpg>` draws four sides of a base with rulers, to measure it.
