// All floor and seating coordinates describe the full room, independent of camera size.
export const SANCTUARY_ENTRY = Object.freeze({ x: 0.5, y: 0.953 });

const rowFeet = [0.706, 0.759, 0.818, 0.884, 0.957];
export const SANCTUARY_PEWS = Object.freeze(
  rowFeet.flatMap((y, row) => {
    const perspective = 1 + row * 0.084;
    return ['left', 'right'].map((side, wing) => {
      const id = row * 2 + wing;
      const x = 0.5 + (wing ? 1 : -1) * 0.193 * perspective;
      const half = 0.088 * perspective;
      return Object.freeze({
        id,
        row,
        side,
        x,
        y,
        left: x - half,
        right: x + half,
        seatIds: Object.freeze([id * 3, id * 3 + 1, id * 3 + 2]),
      });
    });
  }),
);

export const SANCTUARY_SEATS = Object.freeze(
  SANCTUARY_PEWS.flatMap((pew) =>
    pew.seatIds.map((id, position) => {
      const x = pew.left + ((pew.right - pew.left) * (position + 0.5)) / 3;
      return Object.freeze({
        id,
        row: pew.row,
        column: id % 6,
        pewId: pew.id,
        side: pew.side,
        position,
        x,
        y: pew.y,
        standX: x,
        standY: pew.y + 0.023 + pew.row * 0.001,
      });
    }),
  ),
);
