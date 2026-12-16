/**
 * Plantation, POLOGEN, Mature Tree & Inoculation Domain Models / Schemas
 */

function PlantationSchema(data = {}) {
  return {
    id: data.id || `PLT-${Date.now().toString().slice(-4)}`,
    farmerId: data.farmerId || '',
    farmerName: data.farmerName || '',
    name: String(data.name || 'Homestead Plantation').trim(),
    cluster: data.cluster || 'Golaghat Cluster',
    district: data.district || 'Golaghat',
    state: data.state || 'Assam',
    dagNumber: data.dagNumber || '',
    areaHectares: Number(data.areaHectares) || 1.0,
    youngTrees: Number(data.youngTrees) || 0,
    matureTrees: Number(data.matureTrees) || 0,
    totalTrees: Number(data.totalTrees) || (Number(data.youngTrees) || 0) + (Number(data.matureTrees) || 0),
    status: data.status || 'VERIFIED',
    ...data
  };
}

function PologenSchema(data = {}) {
  return {
    id: data.id || `PLG-${Date.now().toString().slice(-4)}`,
    farmerId: data.farmerId || '',
    farmerName: data.farmerName || '',
    plantationId: data.plantationId || '',
    plantationName: data.plantationName || '',
    name: data.name || 'Sapling Block (<7 yrs)',
    saplingCount: Number(data.saplingCount) || 0,
    plantingYear: Number(data.plantingYear) || new Date().getFullYear() - 3,
    areaSquareMeters: Number(data.areaSquareMeters) || 0,
    boundaryPolygon: Array.isArray(data.boundaryPolygon) ? data.boundaryPolygon : [],
    photoUrl: data.photoUrl || null,
    photoSha256: data.photoSha256 || null,
    status: data.status || 'WALKED_VERIFIED',
    ...data
  };
}

function MatureTreeSchema(data = {}) {
  return {
    id: data.id || `TRE-AS-${Date.now().toString().slice(-4)}`,
    farmerId: data.farmerId || '',
    farmerName: data.farmerName || '',
    plantationId: data.plantationId || '',
    plantationName: data.plantationName || '',
    qrTagCode: data.qrTagCode || '',
    species: data.species || 'Aquilaria malaccensis',
    ageYears: Number(data.ageYears) || 7,
    girthCm: Number(data.girthCm) || 50,
    gpsLatitude: Number(data.gpsLatitude) || 26.5208,
    gpsLongitude: Number(data.gpsLongitude) || 93.979,
    sourcePologenId: data.sourcePologenId || null,
    sourcePologenName: data.sourcePologenName || null,
    photoUrl: data.photoUrl || null,
    photoHash: data.photoHash || null,
    status: data.status || 'MATURE_GROWING',
    inoculationStatus: data.inoculationStatus || 'NOT_INOCULATED',
    ...data
  };
}

function InoculationSchema(data = {}) {
  return {
    id: data.id || `INO-2026-${Date.now().toString().slice(-3)}`,
    targetType: data.targetType || 'TREE',
    farmerId: data.farmerId || '',
    farmerName: data.farmerName || '',
    treeId: data.treeId || null,
    pologenId: data.pologenId || null,
    inoculationDate: data.inoculationDate || new Date().toISOString().split('T')[0],
    photoUrl: data.photoUrl || null,
    photoHash: data.photoHash || null,
    status: data.status || 'MATURING',
    ...data
  };
}

module.exports = {
  PlantationSchema,
  PologenSchema,
  MatureTreeSchema,
  InoculationSchema
};
