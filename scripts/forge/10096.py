"""Pikachu with the cap of Sinnoh"""
# base: 25
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from cap import Cloth, wear

cap = Cloth('#ee3f2b', '#ee3f2b', '#a92a1f')
cap.patch('#4b5a5c', '#2f3a40', 0.255, 0.035, 0.9, 0.012)
cap.ring('#6cc6fb', (0, 0.225), 0.115, 0.195, cap.y > 0.215)
cap.ring('#6cc6fb', (0, 0.215), 0, 0.075)
wear(cap)
