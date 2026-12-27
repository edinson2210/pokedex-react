"""The theme of the Pokedex, an original piece in the manner of the walks of old portable consoles.

    <python with numpy> scripts/music/theme.py <folder> [soundfont.sf2]

Two dresses of the same notes: `console`, made here with the waves that those machines had, and
`orchestra`, with FluidSynth and a soundfont. Both are loops: the end goes into the beginning.
"""
import math
import struct
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

RATE, BPM = 44100, 112
BEAT = 60 / BPM
NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def key(name):
    return NAMES[name[0]] + name.count('#') + 12 * (int(name[-1]) + 1)


#: Each bar: its bass, its chord, and its melody (note, beats)
SONG = """
G2 | G3 B3 D4 | D5 1 B4 .5 D5 .5 G5 1.5 F#5 .5
F#2 | A3 D4 F#4 | E5 .5 F#5 .5 D5 2 A4 1
E2 | G3 B3 E4 | B4 1 G4 .5 B4 .5 E5 1.5 D5 .5
B2 | F#3 B3 D4 | D5 .5 B4 .5 F#4 2 - 1
C3 | G3 C4 E4 | E5 1 C5 .5 E5 .5 G5 1.5 E5 .5
B2 | G3 B3 D4 | D5 .5 E5 .5 D5 1 B4 1 G4 1
A2 | A3 C4 E4 | A4 1 B4 .5 C5 .5 E5 1 D5 .5 C5 .5
D3 | A3 D4 F#4 | B4 .5 A4 2 - .5 D5 .5 E5 .5
G2 | G3 B3 D4 | D5 1 B4 .5 D5 .5 G5 1.5 F#5 .5
F#2 | A3 D4 F#4 | E5 .5 F#5 .5 A5 1 F#5 1 D5 1
E2 | G3 B3 E4 | E5 1 G5 .5 F#5 .5 E5 1.5 D5 .5
B2 | F#3 B3 D4 | B4 .5 D5 .5 F#5 2 E5 .5 D5 .5
C3 | G3 C4 E4 | E5 1 G5 1 A5 1 G5 1
D3 | A3 D4 F#4 | F#5 1 E5 .5 D5 .5 F#5 1 A5 1
G2 | G3 B3 D4 | G5 3 D5 .5 B4 .5
G2 | G3 B3 D4 | G4 2 - 1 D5 .5 D#5 .5
C3 | G3 C4 E4 | E5 2 G5 1 E5 1
D3 | A3 D4 F#4 | F#5 1.5 E5 .5 D5 2
B2 | F#3 B3 D4 | D5 1 F#5 1 B5 2
E2 | G3 B3 E4 | A5 .5 G5 .5 E5 3
C3 | G3 C4 E4 | C5 1 D5 1 E5 1 G5 1
D3 | A3 D4 F#4 | A5 1.5 G5 .5 F#5 1 D5 1
G2 | G3 B3 D4 | B4 1 D5 1 G5 2
G2 | G3 B3 F4 | F5 1 D5 1 B4 1 G4 1
C3 | G3 C4 E4 | E5 1.5 G5 .5 C6 2
D3 | A3 D4 F#4 | B5 .5 A5 .5 F#5 1 D5 2
B2 | F#3 B3 D4 | D5 1 F#5 1 A5 1 B5 1
E2 | G#3 B3 E4 | G#5 2 E5 1 B4 1
A2 | A3 C4 E4 | C5 1 E5 1 A5 1.5 G5 .5
C3 | G3 C4 D#4 | G5 1 D#5 1 C5 1 D5 1
D3 | G3 B3 D4 | D5 1.5 B4 .5 G4 1 B4 1
D3 | A3 D4 F#4 | A4 1 D5 .5 E5 .5 F#5 1 A5 1
"""


def read():
    """The voices: lists of (beat, beats, key, strength)"""
    melody, second, arpeggio, bass, drums = [], [], [], [], []
    for bar, line in enumerate(SONG.strip().splitlines()):
        low, chord, tune = (part.split() for part in line.split('|'))
        at, chord, low = bar * 4, [key(n) for n in chord], key(low[0])
        beat = at
        for name, long in zip(tune[::2], tune[1::2]):
            long = float(long)
            if name != '-':
                note = key(name)
                strong = 0.95 if beat % 2 == 0 else 0.82
                melody.append((beat, long * 0.93, note, strong))
                # A voice under it, the nearest of the chord at a third or more, where it rests
                if long >= 1 and bar >= 8:
                    under = max((c + 12 * k for c in chord for k in range(3) if note - 10 <= c + 12 * k <= note - 3), default=None)
                    if under:
                        second.append((beat, long * 0.9, under, 0.6))
            if name != '-' and long >= 1 and beat % 1 == 0 and all((note - c) % 12 for c in chord):
                print(f'Bar {bar + 1}: {name} rests out of its chord')
            beat += long
        assert abs(beat - at - 4) < 1e-6, f'Bar {bar + 1} has {beat - at} beats'
        steps = [0, 1, 2, 1, 0, 1, 2, 1] if bar < 16 else [0, 2, 1, 2, 0, 2, 1, 2]
        for n, step in enumerate(steps):
            arpeggio.append((at + n / 2, 0.42, chord[step], 0.7 if n % 4 == 0 else 0.5))
        fifth = min((c for c in range(low + 5, low + 9) if any((c - k) % 12 == 0 for k in chord)), default=low + 12)
        for n, note in enumerate((low, fifth, low + 12 if bar % 2 else low, fifth)):
            bass.append((at + n, 0.8, note, 0.95 if n == 0 else 0.75))
        # A light march, with a fill where a part ends
        for n in range(8):
            drums.append((at + n / 2, 0.1, 'hat', 0.55 if n % 2 == 0 else 0.35))
        drums += [(at + 1, 0.2, 'snare', 0.7), (at + 3, 0.2, 'snare', 0.75), (at, 0.2, 'kick', 0.9), (at + 2, 0.2, 'kick', 0.75)]
        if bar % 8 == 7:
            drums += [(at + 3.25 + n / 4, 0.15, 'snare', 0.4 + n * 0.13) for n in range(3)]
    return dict(melody=melody, second=second, arpeggio=arpeggio, bass=bass, drums=drums)


BEATS = len(SONG.strip().splitlines()) * 4


# --- The console -------------------------------------------------------------------------------------
def pulse(phase, duty):
    """A square wave without the harsh edge that sampling gives it"""
    total = np.zeros_like(phase)
    for n in range(1, 24):
        total += (2 / (n * math.pi)) * math.sin(math.pi * n * duty) * np.cos(2 * math.pi * n * (phase - duty / 2)) * (1 - n / 30)
    return total


def voice(notes, kind, duty=0.25, vibrato=0.0, decay=0.0, volume=1.0):
    size = int((BEATS * BEAT + 2) * RATE)
    out = np.zeros(size)
    for start, long, note, strong in notes:
        first, count = int(start * BEAT * RATE), int(long * BEAT * RATE)
        t = np.arange(count) / RATE
        pitch = 440 * 2 ** ((note - 69) / 12)
        wobble = vibrato * np.clip((t - 0.22) / 0.15, 0, 1) * np.sin(2 * math.pi * 5.6 * t)
        phase = np.cumsum(pitch * 2 ** (wobble / 12)) / RATE
        if kind == 'triangle':
            # In steps, as theirs
            wave_ = np.round((2 * np.abs(2 * (phase % 1) - 1) - 1) * 7.5) / 7.5
        else:
            wave_ = pulse(phase, duty)
        shape = np.minimum(1, t / 0.004) * np.minimum(1, (count / RATE - t) / 0.018)
        shape *= np.exp(-t * decay) if decay else (0.72 + 0.28 * np.exp(-t * 9))
        out[first : first + count] += wave_ * shape * strong * volume
    return out


def noise(drums, volume):
    size = int((BEATS * BEAT + 2) * RATE)
    out, chance = np.zeros(size), np.random.default_rng(4)
    for start, _, kind, strong in drums:
        first = int(start * BEAT * RATE)
        long, fall, hold = {'hat': (0.045, 75, 1), 'snare': (0.14, 26, 3), 'kick': (0.13, 24, 1)}[kind]
        t = np.arange(int(long * RATE)) / RATE
        if kind == 'kick':
            sound = np.sin(2 * math.pi * np.cumsum(150 * np.exp(-t * 28) + 42) / RATE) * 1.5
        else:
            sound = np.repeat(chance.choice([-1.0, 1.0], len(t) // hold + 1), hold)[: len(t)]
            if kind == 'hat':
                sound = np.diff(sound, prepend=0) * 0.4
        out[first : first + len(t)] += sound * np.exp(-t * fall) * strong * volume
    return out


def echo(sound, beats, share):
    late = int(beats * BEAT * RATE)
    out = sound.copy()
    for n in (1, 2):
        out[late * n :] += sound[: -late * n] * share**n
    return out


def console(song):
    lead = echo(voice(song['melody'], 'pulse', 0.25, vibrato=0.16, volume=0.30), 0.75, 0.30)
    second = voice(song['second'], 'pulse', 0.5, vibrato=0.1, volume=0.13)
    arpeggio = voice(song['arpeggio'], 'pulse', 0.125, decay=5.5, volume=0.22)
    bass = voice(song['bass'], 'triangle', decay=1.2, volume=0.36)
    drums = noise(song['drums'], 0.10)
    left = lead + bass + drums + second * 0.65 + arpeggio * 1.25
    right = lead + bass + drums + second * 1.25 + arpeggio * 0.65
    return np.stack([left, right], 1)


# --- The orchestra -----------------------------------------------------------------------------------
def midi(path, tracks):
    """tracks: (channel, program, notes). Two turns, so that the second starts with the tails of the first."""

    def number(n):
        out = [n & 127]
        while n := n >> 7:
            out.insert(0, (n & 127) | 128)
        return bytes(out)

    chunks = []
    for channel, program, volume, pan, notes in tracks:
        events = []
        for turn in range(2):
            for start, long, note, strong in notes:
                at = start + turn * BEATS
                events += [(at, 1, note, strong), (at + long, 0, note, 0)]
        data, now = b'', 0
        if channel != 9:
            data += b'\x00' + bytes([0xC0 | channel, program])
        for control, value in ((7, volume), (10, pan), (91, 55)):
            data += b'\x00' + bytes([0xB0 | channel, control, value])
        for at, on, note, strong in sorted(events):
            tick = round(at * 480)
            data += number(tick - now) + bytes([(0x90 if on else 0x80) | channel, note, int(strong * 110)])
            now = tick
        data += b'\x00\xff\x2f\x00'
        chunks.append(b'MTrk' + struct.pack('>I', len(data)) + data)
    tempo = b'\x00\xff\x51\x03' + struct.pack('>I', round(60e6 / BPM))[1:] + b'\x00\xff\x2f\x00'
    chunks.insert(0, b'MTrk' + struct.pack('>I', len(tempo)) + tempo)
    Path(path).write_bytes(b'MThd' + struct.pack('>IHHH', 6, 1, len(chunks), 480) + b''.join(chunks))


def orchestra(song, font, folder):
    chance = np.random.default_rng(2)
    # Nobody plays like a clock
    alive = lambda notes, by=0.012: [(max(0, s + chance.normal(0, by)), l, n, min(1, k * chance.uniform(0.9, 1.06))) for s, l, n, k in notes]
    bars = [line.split('|')[1].split() for line in SONG.strip().splitlines()]
    pads = [(bar * 4, 3.95, key(n) + 12, 0.42 if bar < 16 else 0.55) for bar, chord in enumerate(bars) for n in chord]
    tune = song['melody']
    first, last = [n for n in tune if n[0] < 64], [n for n in tune if n[0] >= 64]
    bells = [(s, l, n + 12, k * 0.55) for s, l, n, k in first if s % 2 == 0]
    keys = {'hat': 42, 'snare': 38, 'kick': 36}
    drums = [(s, l, keys[n], k * (0.35 if n == 'hat' else 0.42)) for s, l, n, k in song['drums']]
    midi(
        folder / 'theme.mid',
        [
            (0, 73, 112, 60, alive(first)),  # flute
            (1, 48, 127, 70, alive([(s, l, n, min(1, k * 1.2)) for s, l, n, k in last])),  # violins, in the second half
            (2, 60, 88, 50, alive([(s, l, n - 12, k * 0.85) for s, l, n, k in last])),  # horn under them
            (3, 71, 82, 78, alive(song['second'])),  # clarinet
            (4, 45, 100, 38, alive([(s, l, n, k) for s, l, n, k in song['arpeggio']])),  # pizzicato
            (5, 49, 56, 64, pads),
            (6, 43, 100, 60, alive(song['bass'])),  # double basses
            (7, 9, 58, 88, alive(bells)),  # glockenspiel
            (9, 0, 78, 64, alive(drums, 0.006)),
        ],
    )
    raw = folder / 'orchestra-raw.wav'
    command = ['fluidsynth', '-ni', '-g', '0.5', '-r', str(RATE), '-F', str(raw), font, str(folder / 'theme.mid')]
    subprocess.run(command, check=True, capture_output=True)
    with wave.open(str(raw)) as file:
        sound = np.frombuffer(file.readframes(file.getnframes()), np.int16).reshape(-1, 2) / 32768
    raw.unlink()
    long = round(BEATS * BEAT * RATE)
    return sound[long : 2 * long]


def loop(sound):
    """What is still sounding at the end goes under the beginning"""
    long = round(BEATS * BEAT * RATE)
    out = sound[:long].copy()
    tail = sound[long:]
    out[: len(tail)] += tail
    return out


def save(sound, path):
    sound = sound / np.abs(sound).max() * 0.86
    raw = path.with_suffix('.wav')
    with wave.open(str(raw), 'wb') as file:
        file.setnchannels(2)
        file.setsampwidth(2)
        file.setframerate(RATE)
        file.writeframes((sound * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(raw), '-b:a', '128k', str(path)], check=True)
    raw.unlink()
    print(path.name, f'{len(sound) / RATE:.1f} s', f'{path.stat().st_size // 1024} KB', f'rms {20 * math.log10(np.sqrt((sound**2).mean())):.1f} dB')


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    song = read()
    save(loop(console(song)), folder / 'console.mp3')
    if len(sys.argv) > 2:
        save(orchestra(song, sys.argv[2], folder), folder / 'orchestra.mp3')
