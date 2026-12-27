"""Mega Magearna, in its colours of old: two gears at its sides, and a flower for a hand"""
# base: 10147
import math
import os
import sys

import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(__file__))
from forge import Forge, arguments, rgb
from shapes import *

source, target, pictures = arguments()
forge = Forge(source, still=True)

import magearna

magearna.dress(forge, '#f1f1f0', '#cfcfd2')

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
