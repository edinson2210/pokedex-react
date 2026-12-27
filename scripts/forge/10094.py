"""Pikachu with the cap of the first season"""
# base: 25
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from cap import Cloth, wear

cap = Cloth('#d8142c', '#d8142c', '#a80f22')
cap.front('#fbfbf9')
cap.draw(cap.side < 0.0016, '#b9b9bd')
mark = [(0.35, 1), (0.62, 0.8), (0.46, 0.8), (0.27, 0.28), (0.92, 0.52), (1, 0.37), (0, 0)]
cap.shape('#08b84a', [(-0.222 + 0.424 * x, 0.073 + 0.319 * y) for x, y in mark])
wear(cap, stitch='#a80f22', button='#d8142c')
