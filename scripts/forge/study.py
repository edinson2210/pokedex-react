"""Pictures of a base from four sides, to measure it. study.mjs draws the rulers over them."""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from forge import Forge, arguments

source, target, wide = arguments()
forge = Forge(source, still=True)
for o in forge.meshes:
    print('PART', o.name, [m.name for m in o.data.materials])
views = {'front': (0, 0), 'side': (90, 0), 'back': (180, 0), 'top': (0, 89.9)}
forge.draw(target, views, 800, (0, 0, 0.5, float(wide)))
