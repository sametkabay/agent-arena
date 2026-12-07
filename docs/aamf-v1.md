# Agent Arena Map Format (aamf) v1

An `.aamf.json` file is one JSON object. Use **Edit map → Export** to start from an existing map, or save the example below and use **Edit map → Import**. Coordinates are `[x, y, z]` in meters (Y is up); `rotationY` is in radians.

## Map fields

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `version` | number | Yes | Exactly `1`. |
| `id` | string | Yes | Map identifier. Use a unique ID for a new map; reusing a custom map's ID can trigger the replace/copy dialog. |
| `name` | string | Yes | Display name. |
| `description` | string | No | Short description. |
| `builtin` | boolean | No | Marker used by shipped maps. Omit it for a hand-authored map; the importer treats the file as a custom map. |
| `floor` | object | Yes | See [Floor](#floor). |
| `theme` | object | Yes | Color strings for `floor`, `accent`, `background`, `fog`, `ambient`, `hemiSky`, `hemiGround` and `sun`. Use hex strings such as `"#4a7566"`. |
| `spawnPoints` | array | Yes | Each point has string `id`, numeric triple `position` and numeric `rotationY`. Include at least one for a usable map. |
| `placeables` | array | Yes | Placed asset instances. Use `[]` for an empty map. |
| `zones` | array | No | Atmosphere or platform regions. |
| `lights` | array | No | Extra point lights. |
| `roomLights` | boolean | No | Overrides automatic room-fill lighting. Omit it to use the floor-surface heuristic. |

This describes the data authors should write, not a complete runtime validation schema: for example, the importer checks that `spawnPoints` and `placeables` are arrays, but does not validate every field of every entry.

## Floor

- `size` (required number): side length in meters. Import rounds to the nearest 0.1 m and clamps to the editor bounds (currently 10–48 m in [agent-arena.yaml](../agent-arena.yaml)).
- `style` (required string): `surface` uses the surface preset's pattern; `solid`, `checker`, `patches`, and `slabs` choose patterns explicitly.
- `color` (required string): base floor tint, e.g. `"#768d53"`.
- `cells` (optional number): stored pattern subdivision count. The current renderer derives its grid from floor size regardless.
- `surface` (optional string): a key in [floor-surfaces.yaml](../data/floor-surfaces.yaml), currently `office`, `grass`, `dirt`, `concrete`, or `factory`.

## Placeables, zones and lights

Each placeable needs a unique instance `id`, an asset catalog `placeableId`, a numeric `position` triple, and numeric `rotationY`. Set `scale` only to override its default size. The optional `behavior` is `static`, `wander`, or `animated` (support depends on the asset); `homePosition` and `wanderRadius` can describe the wander area. Omit runtime movement fields such as `target`, `moveSpeed` and `locomotion` for an authored map.

Built-in IDs are catalog keys, not filenames; for example, `cars__suv` is used in [the Nature map](../data/maps/nature.json). An imported custom model uses a browser-local `user:<uuid>` catalog ID. Copy the exact ID from an export rather than inventing one. The map file does not contain the model and another browser won't be able to render that model unless it has the matching asset. See [#57](https://github.com/sametkabay/agent-arena/issues/57) for bundle export.

Each zone has string `id` and `name`, `kind` (`camp`, `yard`, `indoor`, `path`, `platform`, or `custom`) and a numeric `center` triple. A circle needs a positive `radius` in meters. A rectangle has positive `size: [width, depth]` and can omit `radius` when hand-authored: import derives it as half the longer side. A zone can specify a numeric platform `height`.

Each point light has string `id`, a numeric `position` triple, a `color` string, numeric `intensity` and numeric `distance`. For editor-compatible values, keep Y at 0.3–8 m, intensity at 0–3, and distance at 2–40 m; these are editor settings, not rejection bounds for imported lights. The editor limits maps to 24 zones and 12 lights; see [the configuration](../agent-arena.yaml) for current editor defaults and limits.

## Complete example

Save this JSON as `trailhead.aamf.json` and import it. It uses only shipped assets.

```json
{
  "version": 1,
  "id": "custom_trailhead",
  "name": "Trailhead",
  "description": "A small staging area.",
  "floor": { "size": 18, "style": "surface", "color": "#768d53", "surface": "grass" },
  "theme": {
    "floor": "#768d53",
    "accent": "#4a7566",
    "background": "#a8a59e",
    "fog": "#b2aea6",
    "ambient": "#e4ddd2",
    "hemiSky": "#d2d6da",
    "hemiGround": "#a89478",
    "sun": "#eeddc0"
  },
  "spawnPoints": [
    { "id": "spawn_0", "position": [0, 0, 2], "rotationY": 0 }
  ],
  "placeables": [
    { "id": "suv_1", "placeableId": "cars__suv", "position": [-4, 0, 0], "rotationY": 0 },
    { "id": "chair_1", "placeableId": "furniture__chair", "position": [3, 0, 0], "rotationY": 1.57 }
  ]
}
```
