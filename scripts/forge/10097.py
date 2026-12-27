"""Pikachu with the cap of Teselia"""
# base: 25
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from cap import Cloth, wear

cap = Cloth('#ee3f2b', '#ee3f2b', '#a92a1f')
cap.front('#d3f0f8', 0.285, 0.26)
at = (0, 0.29)
cap.ring('#0a80e8', at, 0.118, 0.205, abs(cap.y - at[1]) > 0.018)
cap.ring('#0a80e8', at, 0, 0.09)
wear(cap, button='#ee3f2b')
