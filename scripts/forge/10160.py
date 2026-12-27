"""Pikachu with the cap of the journeys around the world"""
# base: 25
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from cap import Cloth, wear

cap = Cloth('#fb5b47', '#fbfbfb', '#a83a2c')
cap.front('#fb5b47', 0.24, 0.19)
cap.patch('#3a3432', '#3a3432', 0.215, 0.10, 0.43, 0.045)
cap.draw((abs(cap.y - 0.265) < 0.016) & (cap.x > -0.02) & (cap.x < 0.24), '#fb5b47')
cap.ring('#fb5b47', (-0.09, 0.265), 0, 0.098)
cap.ring('#08c25a', (-0.09, 0.265), 0, 0.066)
wear(cap)
