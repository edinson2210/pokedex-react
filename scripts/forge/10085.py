"""Pikachu, the one that likes costumes: its tail ends in a heart"""
# base: 25
import math
import os
import sys

import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(__file__))
from forge import inside, rgb
from shapes import *
from suit import Suit, bow, layers, ring, skirt

suit = Suit()


suit.done()
