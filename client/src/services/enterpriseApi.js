const API_BASE = '/api/enterprise';

async function request(url, options = {}) {
  try {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    // Graceful fallback when running standalone without backend server
    return null;
  }
}

const DOMAIN_COLLECTION_MAP = {
  farmers: '/api/farmers',
  farmerApplications: '/api/farmers/applications',
  plantations: '/api/plantations',
  pologens: '/api/plantations/pologens',
  trees: '/api/plantations/trees',
  inoculations: '/api/plantations/inoculations',
  harvests: '/api/harvests',
  harvestBatches: '/api/harvests/batches',
  movements: '/api/supply-chain/movements',
  aggregations: '/api/supply-chain/aggregations',
  distillations: '/api/supply-chain/distillations',
  labTests: '/api/supply-chain/lab-tests',
  finishedProducts: '/api/supply-chain/finished-products',
  exportBatches: '/api/supply-chain/export-batches',
  shipmentLots: '/api/supply-chain/shipment-lots',
  domesticSales: '/api/supply-chain/domestic-sales',
  permits: '/api/supply-chain/permits',
  auditLogs: '/api/supply-chain/audit-logs'
};

function resolveCollectionUrl(collection) {
  return DOMAIN_COLLECTION_MAP[collection] || `${API_BASE}/${collection}`;
}

export const enterpriseApi = {
  // Store-wide sync & reset
  getStore: () => request(`${API_BASE}/store`),
  syncStore: (partialState) =>
    request(`${API_BASE}/store`, {
      method: 'PUT',
      body: JSON.stringify(partialState)
    }),
  resetStore: () => {
    let role = '';
    try {
      role = localStorage.getItem('NERAMAC_ACTIVE_ROLE') || '';
    } catch (e) {}
    return request(`${API_BASE}/reset`, {
      method: 'POST',
      headers: { 'x-user-role': role }
    });
  },
  clearStore: () => {
    let role = '';
    try {
      role = localStorage.getItem('NERAMAC_ACTIVE_ROLE') || '';
    } catch (e) {}
    return request(`${API_BASE}/clear`, {
      method: 'POST',
      headers: { 'x-user-role': role }
    });
  },

  // Domain CRUD
  getCollection: (collection, farmerId) => {
    const base = resolveCollectionUrl(collection);
    return request(`${base}${farmerId ? `?farmerId=${encodeURIComponent(farmerId)}` : ''}`);
  },
  createItem: (collection, data) =>
    request(resolveCollectionUrl(collection), {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  createTreesBatch: (trees) =>
    request('/api/plantations/trees/batch', {
      method: 'POST',
      body: JSON.stringify({ trees })
    }),
  updateItem: (collection, id, data) =>
    request(`${resolveCollectionUrl(collection)}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    }),
  deleteItem: (collection, id) =>
    request(`${resolveCollectionUrl(collection)}/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    }),

  // Farmer profile, assets & roles
  updateFarmerProfile: (id, data) =>
    request(`/api/farmers/${encodeURIComponent(id)}/profile`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    }),
  getFarmerAssets: (id) => request(`/api/farmers/${encodeURIComponent(id)}/assets`),
  getDynamicStakeholderRoles: () => request('/api/farmers/roles'),

  // Media & Photo Upload / Retrieval
  uploadMedia: async ({ dataUrl, fileName, category, entityType, entityId, farmerId }) => {
    if (!dataUrl || !String(dataUrl).startsWith('data:')) {
      return { url: dataUrl, sha256: null };
    }
    const res = await request('/api/media/upload', {
      method: 'POST',
      body: JSON.stringify({ dataUrl, fileName, category, entityType, entityId, farmerId })
    });
    if (res?.success && res.data?.url) {
      return res.data;
    }
    // Fallback to inline dataUrl if backend is offline
    return { url: dataUrl, sha256: null };
  },
  listMedia: (query = {}) => {
    const params = new URLSearchParams(query).toString();
    return request(`/api/media${params ? `?${params}` : ''}`);
  },
  deleteMedia: (id) =>
    request(`/api/media/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    })
};

export default enterpriseApi;
