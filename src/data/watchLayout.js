/*
  Where everything sits on the watch's stats view (Version 1.1).

  All numbers are in "watch pixels" measured from the CENTRE of the round screen:
  x to the right, y downwards. The screen is 297 across, so its edge is 148.5
  from the centre; the Energy arc's inner edge is at 134.5.

    x, y   the middle of the piece
    size   its text size (for an attribute: the number; its name is 46% of that)

  To try other positions: open the game with ?dev at the end of the address,
  turn on "Move things", drag the pieces, and screenshot the list of moves (it
  gives each move in watch pixels, ready to add to these numbers).

  The left and right columns mirror each other (x and -x) so the layout is
  symmetrical about the middle of the circle.
*/
export const WATCH_LAYOUT = {
  // The Energy arc: how many degrees are left open at the bottom.
  arc: { gap: 100 },
  // "ENERGY", curved along the inside of the arc at the top. y is how far up it sits.
  energyLabel: { x: 0, y: -119, size: 12 },
  // The numbers at the two ends of the arc: Energy now (left), max Energy (right).
  energyNow: { x: -58, y: 105, size: 17 },
  energyMax: { x: 58, y: 105, size: 17 },
  money: { x: 0, y: -86, size: 21 },
  charisma: { x: -54, y: -44, size: 26 },
  knowledge: { x: 54, y: -44, size: 26 },
  experience: { x: -54, y: 0, size: 26 },
  discipline: { x: 54, y: 0, size: 26 },
  creativity: { x: -54, y: 44, size: 26 },
  adaptability: { x: 54, y: 44, size: 26 },
};
