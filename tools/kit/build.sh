#!/bin/sh
# Sculpt every pack in parallel, then pack them for the game. Needs: pip install bpy
cd "$(dirname "$0")"; for s in ${@:-people wardrobe town props nature}; do python3 $s.py > out/$s.log 2>&1 & done; mkdir -p out; wait
for s in ${@:-people wardrobe town props nature}; do tail -2 out/$s.log; done; python3 pack.py
