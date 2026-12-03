# Optional External GLB / GLTF Model Overrides

Out of the box, **`/3d-world`** ships with bespoke multi-part PBR 3D assemblies for the **Sports Car**, **Cockpit Interior**, **Driver Avatar**, **7 Portfolio Destination Landmarks**, **Trees**, **Streetlights**, and **Mountain Valley** — so the experience runs immediately with **zero missing files or network failures**.

If you want to swap in external `.glb` / `.gltf` artist models later:

1. Download **properly licensed CC0 / CC-BY** `.glb` files (recommended sources:
   - [Khronos glTF-Sample-Assets](https://github.com/KhronosGroup/glTF-Sample-Assets)
   - [Poly Pizza](https://poly.pizza/)
   - [Quaternius](https://quaternius.com/)
   - [Kenney Assets](https://kenney.nl/assets)
   ).
   Optimize large `.glb` files first with `gltf-transform` or Draco/Meshopt compression (target `< 4 MB` per model).

2. Place the `.glb` file(s) inside this folder (`public/models/`), for example:
   - `public/models/sports-car.glb`
   - `public/models/about-villa.glb`
   - `public/models/university-campus.glb`
   - `public/models/tech-lab.glb`
   - `public/models/contact-tower.glb`

3. Register any added file in `public/models/manifest.json`:

```json
{
  "models": {
    "sportsCar": {
      "url": "/models/sports-car.glb",
      "scale": 1,
      "rotationY": 0,
      "offsetY": 0
    }
  }
}
```

Supported slot keys:
- `sportsCar` (exterior vehicle shell override; built-in PBR sports car renders automatically when omitted or if loading fails)
- `dest-about`, `dest-education`, `dest-internships`, `dest-skills`, `dest-projects`, `dest-certifications`, `dest-contact`
