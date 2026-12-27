#!/bin/sh
# Sculpt every pack, then pack them for the game. Needs: pip install bpy scikit-image scipy
#   sh tools/kit/build.sh                        everything but the cartoon people, whose measures are kept from the last time
#   PEOPLE=<folder> sh tools/kit/build.sh        the people too. <folder> holds bodies/ and faces/ from the 3d-assets repo (cartoon-bodies),
#                                                saved as plain GLB without mesh compression
cd "$(dirname "$0")"; mkdir -p out; for s in ${@:-people wardrobe town props nature}; do python3 $s.py > out/$s.log 2>&1 & done; wait
for s in ${@:-people wardrobe town props nature}; do tail -2 out/$s.log; done
if [ -n "$PEOPLE" ]; then python3 heads.py "$PEOPLE/faces" && python3 bodies.py "$PEOPLE/bodies" && python3 hair.py && python3 fit.py; fi
python3 pack.py
