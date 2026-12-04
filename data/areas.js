/* ==========================================================================
   AREA ANCHORS on assets/leonida-map.jpg (normalized 0..1)
   Read off the official Leonida map's place labels. Used to place
   APPROXIMATE markers when a source only names the area, not the spot.
   GTA_AREA(name, i, n) spreads n markers in a small spiral around the anchor.
   ========================================================================== */
window.GTA_AREAS = {
  // Mariana County / Keys
  'Riquezas Keys': [0.215, 0.828], 'Permit Keys': [0.364, 0.843], 'Mile Zero Air Station': [0.268, 0.860],
  'Abismo Key': [0.452, 0.888], 'Key Lento': [0.566, 0.832], 'Key Lento Waters': [0.640, 0.815],
  'Corsair Key': [0.672, 0.740], 'Grassrivers': [0.452, 0.662], 'Cottonmouth Lake': [0.507, 0.766],
  'Big Pine': [0.394, 0.622], 'Watson Bay': [0.432, 0.700], 'Capri': [0.288, 0.527], 'Belpoint': [0.182, 0.545],
  // Vice-Dale County / Vice City
  'South Vice-Dale': [0.612, 0.690], 'Hamlet': [0.556, 0.684], 'Bluegrass': [0.560, 0.632],
  'Peacock Bay': [0.662, 0.638], 'Southside': [0.620, 0.652], 'Catalan Key': [0.726, 0.640],
  'Gloriana Key': [0.800, 0.622], 'Tequesta': [0.674, 0.595], 'Salton': [0.620, 0.540],
  'West Vice-Dale': [0.448, 0.536], 'Little Cuba': [0.660, 0.533], 'Downtown': [0.702, 0.535],
  'Balsero': [0.586, 0.500], 'Rockridge': [0.652, 0.498], 'Bayside': [0.718, 0.472],
  'Crosstown': [0.698, 0.497], 'La Perle': [0.679, 0.465], 'Decor District': [0.726, 0.433],
  'Ocean Beach': [0.862, 0.522], 'Rialto Islands': [0.772, 0.484], 'Washington Beach': [0.866, 0.444],
  'Vice Beach': [0.852, 0.489], 'VCIA': [0.565, 0.570],
  // Kelly County
  'Buckskin Swamp': [0.479, 0.473], 'Draper Island': [0.205, 0.333], 'Port Gellhorn': [0.305, 0.358],
  'Manifest Canyon': [0.390, 0.296], 'Ambrosia': [0.554, 0.357],
  // Leonard County
  'Belville': [0.657, 0.396], 'Waning Sands': [0.739, 0.323], 'North Leonard County': [0.606, 0.313],
  'Richard Barebone State Park': [0.715, 0.265], 'Little Hardin Island': [0.773, 0.248],
  // Lummox County
  'Mount Kalaga National Park': [0.496, 0.226], 'Grayson': [0.380, 0.218], 'Moreau': [0.515, 0.165],
  'Saint Attaway Islands': [0.528, 0.131], 'Bonanza': [0.481, 0.142], 'Featherstone Islands': [0.380, 0.156]
};

window.GTA_AREA = function (name, i, n) {
  var a = window.GTA_AREAS[name];
  if (!a) throw new Error('Unknown area: ' + name);
  if (!n || n < 2) return { x: a[0], y: a[1] };
  // golden-angle spiral, ~0.6% of map width between neighbours
  var r = 0.0075 * Math.sqrt(i + 0.5), th = i * 2.39996;
  return { x: +(a[0] + r * Math.cos(th)).toFixed(4), y: +(a[1] + r * Math.sin(th) * 0.73).toFixed(4) };
};
