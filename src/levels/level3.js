export const LEVEL_3 = Object.freeze({
  id: 3,
  key: 'thermal-calligraphy',
  name: 'Thermal Calligraphy',
  instruction:
    'Warm the water (hold E) so parcels expand and grow buoyant enough to arc over the Ink Baffle into the Upper Cistern.',
  thermal: {
    enabled: true,
    initialTemp: 12,
    zones: [
      {
        id: 'l3-brazier',
        x: 690,
        y: 230,
        radius: 95,
        temperature: 76,
        label: 'Warm Updraft',
      },
    ],
  },
  obstacles: [
    {
      id: 'l3-baffle',
      x: 735,
      y: 270,
      w: 22,
      h: 245,
      label: 'Ink Baffle',
    },
  ],
  reservoirs: [
    {
      id: 'l3-source',
      x: 115,
      y: 500,
      w: 245,
      h: 130,
      type: 'source',
      label: 'Cool Reservoir',
      spawnCount: 24,
    },
    {
      id: 'l3-cistern',
      x: 910,
      y: 265,
      w: 245,
      h: 130,
      type: 'cistern',
      label: 'Thermal Cistern',
      targetCount: 10,
    },
  ],
  screws: [
    {
      id: 'l3-screw',
      x: 495,
      y: 405,
      length: 510,
      radius: 27,
      turns: 5,
      angle: -0.62,
      minAngle: -0.95,
      maxAngle: -0.35,
      canTilt: true,
    },
  ],
  annotations: [
    { text: 'Hold E to Warm & Expand Water', x: 350, y: 240 },
    { text: 'Cool water falls short; warm water arcs over!', x: 745, y: 545 },
  ],
});
