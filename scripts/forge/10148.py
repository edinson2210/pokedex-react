"""Pikachu with the cap of the journey with its friend"""
# base: 25
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from cap import Cloth, wear

cap = Cloth('#c83a30', '#c83a30', '#8b2620')
cap.front('#fbfbf9')
cap.shape('#3fc130', [(-0.22, 0.235), (-0.17, 0.335), (-0.06, 0.405), (0.13, 0.44), (-0.04, 0.375), (-0.13, 0.315), (-0.17, 0.24)])
cap.shape('#3fc130', [(-0.21, 0.185), (-0.13, 0.085), (0.16, 0.085), (0.235, 0.265), (0.185, 0.185), (0.13, 0.145), (-0.10, 0.145), (-0.145, 0.19)])
wear(cap, stitch='#a02d25')
