# kurek-dev-project
hello

## Map Overview
Describe the tower-defense arena as a simple grid where the creeps follow a winding stone path laid over a grass-filled field. Emphasize that the map should clearly indicate start/end portals and leave enough grass tiles for tower placement.

### Stone Path
- Use a contiguous path texture with slightly darker borders to highlight traversal.
- Ensure each path tile stores direction hints to simplify creep movement.
- Reserve cells along the path edges for decorative stone variants to break repetition.

### Grass
- Fill non-path tiles with a grass texture that supports subtle variation via random tinting.
- Mark grass cells as valid tower slots and track occupancy per tile.
- Consider layered rendering (base grass + decals) to support future environmental props.

## Implementation Notes
- Define enums for tile types (`StonePath`, `Grass`) and preload associated sprites.
- Provide helper utilities for converting grid coordinates to world positions.
- Add validation tests that guarantee a single, unbroken path from spawn to goal.
