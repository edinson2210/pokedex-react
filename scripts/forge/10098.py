"""Pikachu with the cap of Kalos"""
# base: 25
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from cap import Cloth, wear

cap = Cloth('#e23a22', '#f4f8ff', '#8f2216')
cap.ring('#f7faff', (0, 0.115), 0.125, 0.245, cap.y > 0.115)
cap.draw(abs(cap.y - 0.108) < 0.006, '#8f2216')
wear(cap)
