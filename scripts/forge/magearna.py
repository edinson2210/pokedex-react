"""What the two colours of Mega Magearna share"""
import math

from mathutils import Vector

from forge import join
from shapes import around, ball, leaf, plain, plate, spike, strip, tube


def arc(small, big, start, end, steps=28):
    """The outline of a piece of a ring"""
    turns = [start + (end - start) * i / steps for i in range(steps + 1)]
    outer = [(math.cos(a) * big, math.sin(a) * big) for a in turns]
    inner = [(math.cos(a) * small, math.sin(a) * small) for a in reversed(turns)]
    return outer + inner


def gear(small, big, tooth, start, end, teeth):
    outline = []
    for n in range(teeth):
        a, step = start + (end - start) * n / teeth, (end - start) / teeth
        for share, r in ((0.0, big), (0.24, big), (0.30, tooth), (0.70, tooth), (0.76, big), (0.98, big)):
            outline.append((math.cos(a + step * share) * r, math.sin(a + step * share) * r))
    turns = [end - (end - start) * i / 30 for i in range(31)]
    return outline + [(math.cos(a) * small, math.sin(a) * small) for a in turns]


def dress(forge, metal, dark):
    # Its ears change, and its arm at a side ends in a flower
    forge.remove(lambda p, *_: p.z > 0.855 and abs(p.x) > 0.045)
    RED, GOLD, CREAM = plain('#b3162b'), plain('#e8c419'), plain('#efdb92')
    METAL = plain(metal, 0.5)
    for s in (1, -1):
        place = lambda x, y, z: Vector((s * (0.155 + x), 0.02 + z, 0.985 + y))
        start = math.radians(-135)
        forge.hang(plate(arc(0.052, 0.135, start, start + math.radians(275)), place, 0.045, RED))
        forge.hang(plate(arc(0.125, 0.139, start, start + math.radians(275)), place, 0.055, GOLD))
        # Half a gear at each side, a little open to the front
        turn = math.radians(24)
        side = Vector((s * math.cos(turn), -math.sin(turn), 0))
        middle = Vector((s * 0.27, -0.02, 0.33))
        place = lambda x, y, z: middle + side * x + Vector((0, 0, y)) + Vector((s * math.sin(turn), math.cos(turn), 0)) * z
        forge.hang(plate(gear(0.215, 0.33, 0.415, math.radians(-112), math.radians(112), 5), place, 0.105, METAL))
        # Its legs, long and pointed
        forge.hang(spike((s * 0.075, -0.10, 0.16), (s * 0.12, -0.17, -0.20), 0.036, CREAM, power=0.7))
        forge.hang(tube([(s * 0.084, -0.115, 0.07), (s * 0.088, -0.12, 0.045)], [0.043, 0.043], GOLD, 16, 4))
    for n in range(-2, 3):
        a = n * 0.35
        forge.hang(tube([(math.sin(a) * 0.06, 0.0, 0.85), (math.sin(a) * 0.15, 0.0, 0.86 + math.cos(a) * 0.10)], [0.0045, 0.002], plain('#f6f5f4'), 6, 3))
    # The flower
    hand = Vector((-0.47, -0.05, 0.60))
    forge.hang(
        join(
            around(
                6,
                lambda a, n: leaf(
                    hand, hand + Vector((math.sin(a) * 0.17, -0.02, math.cos(a) * 0.17)), 0.062, CREAM,
                    widths=(0.55, 0.8, 1, 0.9, 0.35), thick=0.035,
                ),
                0.26,
            ),
            'Flower',
        )
    )
    forge.hang(spike(hand + Vector((0, 0.01, 0)), hand + Vector((0, -0.12, 0)), 0.035, RED))
