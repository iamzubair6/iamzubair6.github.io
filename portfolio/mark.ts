// The same two ribbons drive the masthead, tab icon and machined 3D mark.
type Point = readonly [number, number];
export const ribbons: Point[][] = [
  [
    [10, 4],
    [44, 4],
    [20, 32],
    [36, 32],
    [29, 40],
    [2, 40],
    [26, 12],
    [3, 12],
  ],
  [
    [48, 4],
    [62, 4],
    [69, 12],
    [69, 18],
    [61, 27],
    [55, 27],
    [66, 40],
    [54, 40],
    [37, 20],
    [55, 20],
    [60, 15],
    [57, 12],
    [41, 12],
  ],
  [
    [36, 24],
    [42, 31],
    [35, 40],
    [29, 40],
    [27, 36],
  ],
];
export const paths = ribbons.map(
  (points) => "M" + points.map((point) => point.join(" ")).join("L") + "Z",
);
export const logo = `<svg xmlns="http://www.w3.org/2000/svg" width="70" height="44" viewBox="0 0 70 44" aria-hidden="true"><path fill="#f6f9ff" d="${paths[0]}"/><path fill="#78b7ff" d="${paths[1]}${paths[2]}"/></svg>`;
export const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" rx="18" fill="#071326"/><g transform="translate(5 18)">${logo}</g></svg>`;
