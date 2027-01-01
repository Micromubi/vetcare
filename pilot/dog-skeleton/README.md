# Dog skeleton review

**Draft.** This layer uses a scaled wolf skeleton. A veterinary anatomist still needs to check the labels, sides, group boundaries and fit to the dog model. Keep the pack in draft until that review is complete.

[Editable Blender scene](skeleton.blend) · [High detail](../../public/packs/dog/models/skeleton_high.glb) · [Low detail](../../public/packs/dog/models/skeleton_low.glb) · [Card mappings](../../public/packs/dog/structures.json)

![Left and right shoulder blades and thigh bones isolated in both versions of the exported skeleton](isolation.webp)

## What changed

Each original GLB contained 184 disconnected pieces in a single mesh. The split keeps whole pieces and groups them into 30 named, independently selectable objects for the 15 existing cards. Some objects represent groups, including the paws and sections of the spine. No new anatomy was drawn. Each femur and shoulder blade is a separate object.

| Export | Original triangles | Current triangles | Named objects |
|---|---:|---:|---:|
| High | 159,993 | 159,993 | 30 |
| Low | 53,331 | 53,331 | 30 |

The glTF axes are +X towards the head, +Y up and +Z to the animal’s right. The Blender scene uses Z up. The dog pack adds a 0.12 unit X offset to the layer for display. Check the skin alignment separately.

## Review the split

1. Open both GLBs in a viewer that supports Meshopt compression. Hide `scapula_L`. The opposite blade and both sets of ribs should stay in view. Repeat with `scapula_R`, then `femur_L` and `femur_R`. Check the adjacent pelvis and lower leg on each side.
2. In VetCare, open the skeleton from the home page. Choose the left or right side, tap a shoulder blade and check the side and the **Shoulder blade** card. Repeat with **Thigh bone**. Try the individual part, whole group, isolate, hide and restore controls. Switch 3D quality and repeat.
3. Check the smaller bones and boundaries of the grouped parts against a canine specimen or a veterinary atlas. Record any corrections by mesh name and detail level. The tests verify geometry, selection and mapping only.

The University of Calgary’s [small animal anatomy materials](https://vet.ucalgary.ca/summercamps/anatomy/monday/small-animal) and [dog and cat anatomy page](https://vet.ucalgary.ca/community/learning-animal-health/anatomy/dogs-cats) are useful orientation references.

## Reproduce the exports

Run from the repository root with the original commit available locally. The script checks both input digests before writing the two processed GLBs. Its bounding rules are specific to these exports. The optional last argument writes an uncompressed high-detail interchange file for Blender.

```bash
npm ci
npm install --prefix tools/models --no-package-lock
input=$(mktemp -d)
for level in high low; do
  file="skeleton_${level}.glb"
  git show "e13aea78c1c81e79fce049ccbbdb750c359561ad:public/packs/dog/models/$file" > "$input/$file"
done
node tools/models/split-dog.mjs "$input" "$input/interchange.glb"
npm run validate
npm test
```

The tests compare decoded triangles and their winding against both original exports, allowing for changes in storage order. They also cast rays from each side, exercise clipping and hiding, and isolate every named object. The general processing pipeline skips this layer to preserve the split.

## Model credit

[Wolf Skeleton](https://sketchfab.com/3d-models/wolf-skeleton-1b447d8c2f7c4e69b40db888fbe3b187) by [Ahnaf Tauseef](https://sketchfab.com/ahnaftauseef), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The VetCare adaptation reorients, scales, simplifies, separates, names and compresses the model. The Blender scene, preview and review images use the same source.
