"""Pikachu with the cap of Hoenn"""
# base: 25
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from cap import Cloth, wear

cap = Cloth('#ee3f2b', '#ee3f2b', '#a92a1f')
cap.patch('#4b5a5c', '#2f3a40', 0.25, 0.09, 0.9, 0.15)
cap.ring('#52b030', (0, 0.235), 0.115, 0.195, cap.y > 0.225)
cap.ring('#52b030', (0, 0.225), 0, 0.075)
wear(cap)
