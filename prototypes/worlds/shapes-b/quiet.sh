#!/bin/sh
# Costs of the given worlds, each one measured while no other headless Chrome uses the graphics card
for world in "$@"; do
  for i in $(seq 60); do
    pgrep -f stage-chrome >/dev/null || break
    sleep 2
  done
  WORLD=$world PART=cost node prototypes/stage/shoot.mjs run prototypes/worlds/shapes-b/look.mjs ${UNCAPPED:+--uncapped}
done
