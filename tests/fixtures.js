// Small synthetic NC files. Every expected value follows from the geometry below.
const start = (x, y) => [`G0 X${x} Y${y}`, 'G0 Z3', 'G1 Z0.15 F1000', 'G1 Z-0.05 F200'];

const HEAD = [
  ';@MKR|BEGIN',
  ';@MKR|STOCK|id=cuboid|length=20|width=20|height=1.5|diameter=50',
  ';@MKR|TOOL|number=1|name=3.175*0.2mm*30\u00ba Engraving|type=Engraving|diameter=3.175|tipdiameter=0.2',
  ';@MKR|TOOL|number=3|name=1mm Drill|type=Drill|diameter=1|tipdiameter=1',
  ';@MKR|TOOLPATH|number=1|tool_number=1|name=Copper',
  ';@MKR|TOOLPATH|number=2|tool_number=1|name=Solder Mask',
  ';@MKR|TOOLPATH|number=3|tool_number=3|name=Drilling',
  ';@MKR|END',
  'G90 G21',
];
const COPPER = [';@MKR|TOOLPATH_START|toolpath_number=1', 'T1 M6', 'S12000 M3', 'G0 Z15'];
const TAIL = ['G0 Z15', 'M05', 'G28', 'M02'];

// Two nested rings that lie between the outer ring and the centre.
const BETWEEN = [
  ...start(3, 3), 'G1 X9 Y3 F500', 'G1 X9 Y9', 'G1 X3 Y9', 'G1 X3 Y3', 'G0 Z3',
  ...start(4, 4), 'G1 X8 Y4 F500', 'G1 X8 Y8', 'G1 X4 Y8', 'G1 X4 Y4', 'G0 Z3',
];
const OUTER = [...start(1, 1), 'G1 X11 Y1 F500', 'G1 X11 Y11', 'G1 X1 Y11', 'G1 X1 Y1'];
const INNER = ['G1 X7 Y6', 'G1 X7 Y7', 'G1 X5 Y7', 'G1 X5 Y6'];

const file = (...parts) => Buffer.from([...HEAD, ...COPPER, ...parts.flat(), ...TAIL, ''].join('\n'), 'utf8');

module.exports = {
  LINK: 'G1 X5 Y6',
  // Linking move between two rings of one path: must become lift + plunge.
  middle: file(BETWEEN, OUTER, ['G1 X5 Y6'], INNER, ['G0 Z3']),
  // Return move at the end of a path; the next path states X and Y: line can go.
  returnMove: file(BETWEEN, OUTER, ['G1 X5 Y6', 'G0 Z3', 'G0 X14 Y14', 'G1 Z-0.05 F200', 'G1 X16 Y14 F500', 'G0 Z3']),
  // Same, but the next rapid only states Y and relies on X of the return move.
  returnModal: file(BETWEEN, OUTER, ['G1 X5 Y6', 'G0 Z3', 'G0 Y14', 'G1 Z-0.05 F200', 'G1 X16 Y14 F500', 'G0 Z3']),
  // Same, but the tool plunges again right where the return move ended.
  returnPlunge: file(BETWEEN, OUTER, ['G1 X5 Y6', 'G0 Z3', 'G1 Z-0.1 F200', 'G1 X7 Y6 F500', 'G0 Z3']),
  // Arc fitting: the outer ring ends in an arc 0.02 mm beside its start, so it never closes exactly.
  arcFitted: file(BETWEEN, [
    ...start(1, 1), 'G1 X11 Y1 F500', 'G1 X11 Y11', 'G1 X2 Y11', 'G3 X1 Y10 I0 J-1', 'G1 X1 Y2', 'G3 X1.02 Y1.01 I3 J-0.4',
    'G1 X5 Y6'], INNER, ['G0 Z3']),
  // Clean job with repeated identical solder mask passes and two drill holes.
  clean: file(BETWEEN,
    ...[1, 2, 3].map(() => [';@MKR|TOOLPATH_START|toolpath_number=2', ...BETWEEN]),
    [';@MKR|TOOLPATH_START|toolpath_number=3', 'T3 M6', 'G0 X6 Y6', 'G0 Z3', 'G1 Z-1.7 F100', 'G0 Z3', 'G0 X10 Y6', 'G1 Z-1.7 F100', 'G0 Z3']),
};
