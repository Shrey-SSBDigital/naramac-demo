/**
 * Farmer & Farmer Application Domain Models / Schemas
 */

function FarmerSchema(data = {}) {
  if (!data.name && !data.fullName) {
    throw new Error('FarmerSchema: name is required');
  }
  return {
    id: data.id || `FRM-AS-${Date.now().toString().slice(-4)}`,
    name: String(data.name || data.fullName).trim(),
    fatherName: data.fatherName || '',
    phone: data.phone || data.mobile || '',
    email: data.email || '',
    village: data.village || '',
    district: data.district || 'Golaghat',
    state: data.state || 'Assam',
    cluster: data.cluster || `${data.district || 'Golaghat'} Cluster`,
    dagNumber: data.dagNumber || '',
    landAreaAcres: Number(data.landAreaAcres) || 1.0,
    bankName: data.bankName || '',
    accountNumber: data.accountNumber || '',
    ifscCode: data.ifscCode || '',
    status: data.status || 'ACTIVE',
    photoUrl: data.photoUrl || '',
    documents: {
      profilePhoto: data.documents?.profilePhoto || data.photoUrl || null,
      jamabandiDoc: data.documents?.jamabandiDoc || null,
      idProofDoc: data.documents?.idProofDoc || null,
      bankPassbookDoc: data.documents?.bankPassbookDoc || null,
      ...(data.documents || {})
    },
    createdAt: data.createdAt || new Date().toISOString(),
    ...data
  };
}

function FarmerApplicationSchema(data = {}) {
  if (!data.farmerName && !data.name) {
    throw new Error('FarmerApplicationSchema: farmerName is required');
  }
  return {
    id: data.id || `APP-AS-2026-${Date.now().toString().slice(-3)}`,
    farmerName: String(data.farmerName || data.name).trim(),
    fatherName: data.fatherName || '',
    phone: data.phone || '',
    email: data.email || '',
    state: data.state || 'Assam',
    district: data.district || 'Golaghat',
    cluster: data.cluster || `${data.district || 'Golaghat'} Cluster`,
    village: data.village || '',
    dagNumber: data.dagNumber || '',
    landAreaAcres: Number(data.landAreaAcres) || 1.0,
    photoUrl: data.photoUrl || '',
    documents: data.documents || {},
    status: data.status || 'PENDING_APPROVAL',
    submissionDate: data.submissionDate || new Date().toISOString().split('T')[0],
    ...data
  };
}

module.exports = {
  FarmerSchema,
  FarmerApplicationSchema
};
