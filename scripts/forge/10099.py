"""Pikachu with the cap of Alola"""
# base: 25
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from cap import Cloth, wear

cap = Cloth('#f4736c', '#f4736c', '#9a3d3f')
cap.front('#f4736c', 0.225, 0.19)
cap.stroke('#ffffff', [(-0.20, 0.285), (-0.12, 0.375), (0.10, 0.375), (0.17, 0.315)], 0.042)
cap.stroke('#ffffff', [(-0.17, 0.165), (-0.10, 0.105), (0.12, 0.105), (0.20, 0.195)], 0.042)
wear(cap, stitch='#d95f5b', button='#f4736c', under='#2079cf', falls=-0.03)
