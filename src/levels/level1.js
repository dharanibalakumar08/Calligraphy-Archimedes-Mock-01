export const LEVEL_1 = Object.freeze({
  id: 1,
  key: 'first-stroke',
  name: 'The First Stroke',
  instruction:
    'Hold D or → (or drag right / scroll) to turn the pump and lift 10 water drops into the Upper Cistern.',
  thermal: {
    enabled: false,
    initialTemp: 20,
  },
  reservoirs: [
    {
      id: 'l1-source',
      x: 180,
      y: 500,
      w: 245,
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
      x: 590,
      y: 405,
      length: 615,
      radius: 34,
      turns: 5,
      angle: -0.56,
      canTilt: false,
      entryZoneRadius: 155,
      captureRadius: 62,
      guidingForce: 540,
      maxSpinSpeed: 10.5,
    },
  ],
  annotations: [
    { text: 'Entry Zone — Water pulls in here', x: 305, y: 472 },
    { text: 'Hold D / → to Lift Water', x: 600, y: 486 },
    { text: 'Goal: Fill 10 Drops', x: 965, y: 208 },
  ],
});
