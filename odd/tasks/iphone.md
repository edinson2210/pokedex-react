# Sound on every iPhone

Branch `fix/sonido-iphone`.

- **S1** (owner) "a mi esposa en su iPhone le sirvió pero a mi hermano no.. Ella me dijo que era por el modo silencio del botón lateral" and "que se escuche siempre independientemente de lo que sea? (Siempre que tenga volumen)".

- [x] T1 The page asks to be treated as media (`audioSession.type = 'playback'`, iOS 16.4 on), and before that plays an audio without sound: `src/lib/audio.ts`.
- [x] T2 The cries are ours and in MP3 (`public/cries`): before iOS 18.4 Safari cannot read the ones of PokeAPI. Made with `ffmpeg -ac 1 -ar 44100 -b:a 64k` from `PokeAPI/cries`, `latest`.
- [x] T3 More kinds of presses wake the sound up, it comes back after a call, and the voice stops when the page is hidden.

Evidence, with iOS 27.3 in the simulator and a real touch: the published version was `AmbientSound`, which the button of silence turns off; now it is `MediaPlayback`, also by the way of the old ones. The simulator has no button of silence: it is missing to try it with a phone.
