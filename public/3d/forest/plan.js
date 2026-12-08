/* Width and depth in metres. Origin at the inside north-west corner.
 * Wall rectangles traced from vector fills on MONS sheets 1 and 7.
 * The section on sheet 3 shows 2.90 m clearance and a 0.20 m floor slab. */
window.MONS_FOREST = {
  width: 8.200, depth: 6.603, slab: .200, rise: 3.100,
  bounds: [-.300, -.200, 8.500, 6.803],
  levels: [
    { height: 2.900, masonry: [
      [-.300, -.200, 0, 6.803, "outer"], // west exterior
      [8.200, -.200, 8.500, 6.803, "outer"], // east exterior
      [0.000, -0.200, 0.600, 0.000, "outer"], // north left pier
      [3.300, -0.200, 3.950, 0.000, "outer"], // north centre left
      [3.950, -0.200, 4.250, 0.000, "outer"], // north centre post
      [4.250, -0.200, 4.900, 0.000, "outer"], // north centre right
      [7.600, -0.200, 8.200, 0.000, "outer"], // north right pier
      [0.000, 6.603, 1.200, 6.803, "outer"], // south pier 1
      [2.100, 6.603, 3.950, 6.803, "outer"], // south pier 2
      [4.250, 6.603, 4.720, 6.803, "outer"], // south pier 3
      [5.620, 6.603, 6.096, 6.803, "outer"], // south pier 4
      [6.996, 6.603, 8.200, 6.803, "outer"], // south pier 5
      [3.950, 6.603, 4.250, 6.803, "outer"], // south centre post
      [0.000, 4.303, 4.202, 4.403, "inner"], // laundry north
      [4.302, 4.303, 4.463, 4.403, "inner"], // left arch return
      [5.763, 4.303, 5.920, 4.403, "inner"], // right arch return
      [6.020, 4.303, 8.200, 4.403, "inner"], // WC north
      [4.202, 4.303, 4.302, 5.003, "inner"], // laundry jamb north
      [5.920, 4.303, 6.020, 5.003, "inner"], // WC jamb north
      [5.920, 5.903, 6.020, 6.603, "inner"], // WC jamb south
      [4.202, 5.903, 4.302, 6.603, "inner"], // laundry jamb south
    ],
      windows: [[.600, 3.300, -.100, .08, 2.240, 3], [4.900, 7.600, -.100, .08, 2.240, 3],
        [1.200, 2.100, 6.703, .940, 2.120, 1], [6.096, 6.996, 6.703, .940, 2.120, 1]],
      doors: [[4.720, 6.703, 5.620, 6.703, 'front'], [4.252, 5.003, 4.252, 5.903, 'arch'],
        [5.970, 5.003, 5.970, 5.903, 'room'], [4.463, 4.353, 5.763, 4.353, 'arch']],
    },
    { height: 3.000, masonry: [
      [-.300, -.200, 0, 6.803, "outer"], // west exterior
      [8.200, -.200, 8.500, 6.803, "outer"], // east exterior
      [-0.000, -0.200, 0.600, 0.000, "outer"], // north left pier
      [3.300, -0.200, 3.950, 0.000, "outer"], // north centre left
      [3.950, -0.200, 4.250, 0.000, "outer"], // north centre post
      [4.250, -0.200, 4.900, 0.000, "outer"], // north centre right
      [7.600, -0.200, 8.200, 0.000, "outer"], // north right pier
      [-0.000, 6.603, 1.200, 6.803, "outer"], // south pier 1
      [2.100, 6.603, 2.542, 6.803, "outer"], // south pier 2
      [3.442, 6.603, 3.950, 6.803, "outer"], // south pier 3
      [4.250, 6.603, 4.868, 6.803, "outer"], // south pier 4
      [5.768, 6.603, 6.100, 6.803, "outer"], // south pier 5
      [7.000, 6.603, 8.200, 6.803, "outer"], // south pier 6
      [3.950, 6.603, 4.250, 6.803, "outer"], // south centre post
      [0.000, 2.203, 1.000, 2.303, "inner"], // stair-side and bathroom partition 1
      [1.000, 2.203, 1.100, 3.203, "inner"], // stair-side and bathroom partition 2
      [1.100, 3.203, 2.155, 3.303, "inner"], // stair-side and bathroom partition 3
      [3.055, 3.203, 4.985, 3.303, "inner"], // stair-side and bathroom partition 4
      [5.885, 3.203, 5.922, 3.303, "inner"], // stair-side and bathroom partition 5
      [3.300, 0.000, 3.400, 1.312, "inner"], // stair-side and bathroom partition 6
      [4.800, 0.000, 4.900, 1.367, "inner"], // stair-side and bathroom partition 7
      [4.800, 2.267, 4.900, 3.203, "inner"], // stair-side and bathroom partition 8
      [3.850, 0.000, 3.950, 0.343, "inner"], // stair-side and bathroom partition 9
      [3.950, 0.343, 4.250, 0.443, "inner"], // stair-side and bathroom partition 10
      [4.250, 0.000, 4.350, 0.443, "inner"], // stair-side and bathroom partition 11
      [3.200, 1.312, 3.300, 1.412, "inner"], // stair-side and bathroom partition 12
      [3.100, 1.412, 3.200, 3.203, "inner"], // stair-side and bathroom partition 13
      [-0.000, 4.303, 2.760, 4.404, "inner"], // bedroom and shower partition 1
      [3.660, 4.305, 4.937, 4.406, "inner"], // bedroom and shower partition 2
      [5.884, 4.306, 8.200, 4.407, "inner"], // bedroom and shower partition 3
      [4.700, 4.405, 4.800, 6.603, "inner"], // bedroom and shower partition 4
      [5.922, 2.906, 6.022, 3.471, "inner"], // bedroom and shower partition 5
      [5.922, 4.271, 6.022, 4.306, "inner"], // bedroom and shower partition 6
      [6.022, 2.806, 8.200, 2.906, "inner"], // bedroom and shower partition 7
    ],
      windows: [[.600, 1.500, -.100, .200, 2.260, 1], [2.400, 3.300, -.100, .200, 2.260, 1],
        [4.900, 5.800, -.100, .200, 2.260, 1], [6.700, 7.600, -.100, .200, 2.260, 1],
        [1.200, 2.100, 6.703, .840, 2.220, 1], [6.100, 7.000, 6.703, .840, 2.220, 1]],
      doors: [[1.500, -.100, 2.400, -.100, 'glazed'], [5.800, -.100, 6.700, -.100, 'glazed'],
        [2.542, 6.703, 3.442, 6.703, 'glazed'], [4.868, 6.703, 5.768, 6.703, 'glazed'],
        [2.155, 3.253, 3.055, 3.253, 'room'], [4.985, 3.253, 5.885, 3.253, 'room', -.98],
        [2.760, 4.354, 3.660, 4.354, 'room'], [4.937, 4.356, 5.884, 4.356, 'room'],
        [4.850, 1.367, 4.850, 2.267, 'room'], [5.972, 3.471, 5.972, 4.271, 'room']],
    },
  ],
  stairOpening: [[0, 2.303], [1, 2.303], [1, 3.303], [2, 3.303], [2, 4.303], [0, 4.303]],
};
