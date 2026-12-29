export const LEVEL_1 = Object.freeze({
  id: 1,
  key: 'first-stroke',
  name: 'The First Stroke',
  instruction:
    'Hold D / → (or drag right / scroll) to turn the Archimedes screw and lift 10 water parcels into the Upper Cistern.',
  thermal: {
    enabled: false,
    initialTemp: 20,
  },
  reservoirs: [
    {
      id: 'l1-source',
      x: 165,
      y: 500,
      w: 260,
      h: 130,
      type: 'source',
      label: 'Lower Reservoir',
      spawnCount: 22,
    },
    {
      id: 'l1-cistern',
      x: 840,
      y: 235,
      w: 250,
      h: 130,
      type: 'cistern',
      label: 'Upper Cistern',
      targetCount: 10,
    },
  ],
  screws: [
    {
      id: 'l1-screw',
      x: 605,
      y: 398,
      length: 615,
      radius: 28,
      turns: 6,
      angle: -0.57,
      canTilt: false,
    },
  ],
  annotations: [
    { text: 'I. Water enters here', x: 295, y: 470 },
    { text: 'II. Turn crank (D / →)', x: 605, y: 478 },
    { text: 'III. Fill to seal folio', x: 965, y: 205 },
  ],
});
