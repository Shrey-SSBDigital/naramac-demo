import React, { useState, useMemo, useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEnterprise } from '../../context/EnterpriseContext';
import StatusBadge from '../common/StatusBadge';
import Modal from '../common/Modal';
import PhotoViewerModal from '../common/PhotoViewerModal';
import {
  User,
  Upload,
  FileText,
  Camera,
  MapPin,
  Map as MapIcon,
  Trees,
  Sprout,
  Landmark,
  CheckCircle2,
  Save,
  Eye,
  Download,
  ShieldCheck,
  Phone,
  Mail,
  Archive
} from 'lucide-react';

export default function FarmerProfileModule() {
  const {
    farmers,
    pologens,
    trees,
    plantations,
    activeRole,
    activeFarmerId,
    currentFarmer,
    updateFarmerProfile,
    addToast
  } = useEnterprise();

  const isFarmerRole = activeRole === 'FARMER';

  const urlFarmerId = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('id') || '';
  }, []);

  const [viewedFarmerId, setViewedFarmerId] = useState(() => urlFarmerId || farmers[0]?.id || '');

  useEffect(() => {
    if (urlFarmerId) setViewedFarmerId(urlFarmerId);
  }, [urlFarmerId]);

  const targetFarmer = useMemo(() => {
    if (isFarmerRole) {
      return currentFarmer || farmers.find(f => f.id === activeFarmerId) || farmers[0] || null;
    }
    return farmers.find(f => f.id === viewedFarmerId) || farmers[0] || null;
  }, [isFarmerRole, currentFarmer, farmers, activeFarmerId, viewedFarmerId]);

  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({});
  const [mapPologen, setMapPologen] = useState(null);
  const [googleMapType, setGoogleMapType] = useState('hybrid');
  const [photoViewer, setPhotoViewer] = useState(null);
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);

  const GOOGLE_TILE_URLS = {
    hybrid: 'https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
    satellite: 'https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
    roadmap: 'https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}'
  };

  useEffect(() => {
    if (!mapPologen || !mapContainerRef.current) return;
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const rawCoords = Array.isArray(mapPologen.boundaryPolygon) ? mapPologen.boundaryPolygon : [];
    const latLngs = rawCoords
      .map(pt => (Array.isArray(pt) ? [Number(pt[0]), Number(pt[1])] : [Number(pt.lat ?? pt.latitude), Number(pt.lng ?? pt.longitude)]))
      .filter(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng));

    const center = latLngs[0] || [Number(targetFarmer?.latitude) || 26.5204, Number(targetFarmer?.longitude) || 93.9782];
    const map = L.map(mapContainerRef.current, { center, zoom: 17, attributionControl: false });

    L.tileLayer(GOOGLE_TILE_URLS[googleMapType] || GOOGLE_TILE_URLS.hybrid, {
      subdomains: ['0', '1', '2', '3'],
      maxZoom: 21
    }).addTo(map);

    if (latLngs.length >= 3) {
      const poly = L.polygon(latLngs, {
        color: '#14b8a6',
        fillColor: '#14b8a6',
        fillOpacity: 0.28,
        weight: 2.5
      }).addTo(map);
      poly.bindPopup(`<b>${mapPologen.name}</b><br/>${mapPologen.id} • ${mapPologen.saplingCount || 0} Saplings`);
      map.fitBounds(poly.getBounds(), { padding: [30, 30] });
    } else if (latLngs.length > 0) {
      latLngs.forEach(([lat, lng], idx) => {
        L.circleMarker([lat, lng], { radius: 6, color: '#0f766e', fillColor: '#14b8a6', fillOpacity: 0.9 })
          .addTo(map)
          .bindPopup(`Point ${idx + 1}: ${lat.toFixed(5)}, ${lng.toFixed(5)}`);
      });
    }

    mapInstanceRef.current = map;
    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [mapPologen, googleMapType, targetFarmer?.latitude, targetFarmer?.longitude]);

  useEffect(() => {
    if (targetFarmer) {
      setForm({
        name: targetFarmer.name || '',
        fatherName: targetFarmer.fatherName || '',
        phone: targetFarmer.phone || '',
        email: targetFarmer.email || '',
        village: targetFarmer.village || '',
        district: targetFarmer.district || 'Golaghat',
        state: targetFarmer.state || 'Assam',
        cluster: targetFarmer.cluster || 'Golaghat Cluster',
        dagNumber: targetFarmer.dagNumber || '',
        landAreaAcres: targetFarmer.landAreaAcres || 1.0,
        bankName: targetFarmer.bankName || '',
        accountNumber: targetFarmer.accountNumber || '',
        ifscCode: targetFarmer.ifscCode || ''
      });
    }
  }, [targetFarmer?.id]);

  if (!targetFarmer) {
    return (
      <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
        No farmer record found.
      </div>
    );
  }

  const farmerPologens = pologens.filter(p => p.farmerId === targetFarmer.id);
  const farmerTrees = trees.filter(t => t.farmerId === targetFarmer.id);
  const activePologens = farmerPologens.filter(p => p.status !== 'HARVESTED' && !p.isHarvested);
  const harvestedPologens = farmerPologens.filter(p => p.status === 'HARVESTED' || p.isHarvested);
  const activeTrees = farmerTrees.filter(t => t.status !== 'HARVESTED');
  const harvestedTrees = farmerTrees.filter(t => t.status === 'HARVESTED');
  const farmerPlantations = plantations.filter(p => p.farmerId === targetFarmer.id);
  const totalSaplings = activePologens.reduce((sum, p) => sum + (p.saplingCount || 0), 0);
  const docs = targetFarmer.documents || {};

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!isFarmerRole) return;
    updateFarmerProfile(targetFarmer.id, {
      ...form,
      landAreaAcres: parseFloat(form.landAreaAcres) || targetFarmer.landAreaAcres || 1.0
    });
    setIsEditing(false);
  };

  const handleDocumentUpload = (docKey, label, file) => {
    if (!file || !isFarmerRole) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result;
      const docMeta = {
        name: file.name,
        sizeKb: (file.size / 1024).toFixed(1),
        uploadedAt: new Date().toISOString().split('T')[0],
        dataUrl
      };
      const updates = {
        documents: {
          [docKey]: docMeta
        }
      };
      if (docKey === 'profilePhoto') {
        updates.photoUrl = dataUrl;
      }
      updateFarmerProfile(targetFarmer.id, updates);
      addToast?.(`${label} (${file.name}) uploaded and saved to profile`, 'success');
    };
    reader.readAsDataURL(file);
  };

  const DOC_SLOTS = [
    { key: 'profilePhoto', label: 'Farmer Profile Photo', accept: 'image/*' },
    { key: 'jamabandiDoc', label: 'Jamabandi / Land Record', accept: '.pdf,image/*' },
    { key: 'idProofDoc', label: 'Aadhaar / Identity Proof', accept: '.pdf,image/*' },
    { key: 'bankPassbookDoc', label: 'Bank Passbook / Cheque', accept: '.pdf,image/*' }
  ];

  const photoSrc = docs.profilePhoto?.dataUrl || targetFarmer.photoUrl || null;

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 overflow-hidden flex items-center justify-center flex-shrink-0">
            {photoSrc ? (
              <img src={photoSrc} alt={targetFarmer.name} className="w-full h-full object-cover" />
            ) : (
              <User className="w-7 h-7 text-emerald-700" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-black text-slate-900">{targetFarmer.name}</h1>
              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                {targetFarmer.id}
              </span>
              <StatusBadge status={targetFarmer.status} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {targetFarmer.village || targetFarmer.district}, {targetFarmer.state || 'Assam'} • {targetFarmer.cluster || 'Golaghat Cluster'}
            </p>
            <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-3 mt-1">
              {targetFarmer.phone && (
                <span className="flex items-center gap-1">
                  <Phone className="w-3 h-3 text-emerald-600" /> {targetFarmer.phone}
                </span>
              )}
              {targetFarmer.email && (
                <span className="flex items-center gap-1">
                  <Mail className="w-3 h-3 text-emerald-600" /> {targetFarmer.email}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {!isFarmerRole && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                <Eye className="w-3.5 h-3.5 text-emerald-700" />
                <span>View Farmer:</span>
              </span>
              <select
                value={targetFarmer.id}
                onChange={(e) => setViewedFarmerId(e.target.value)}
                className="text-xs font-bold border border-slate-300 rounded-xl px-3 py-2 bg-white"
              >
                {farmers.map(f => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.id})
                  </option>
                ))}
              </select>
            </div>
          )}

          {isFarmerRole && (
            <button
              type="button"
              onClick={() => setIsEditing(prev => !prev)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl shadow-xs transition"
            >
              {isEditing ? 'Cancel Edit' : 'Edit Profile Details'}
            </button>
          )}
        </div>
      </div>

      {/* Edit Profile Form (Farmer Only) */}
      {isFarmerRole && isEditing && (
        <form onSubmit={handleSaveProfile} className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-xs space-y-4 text-xs">
          <h2 className="text-sm font-black text-slate-900 border-b border-slate-100 pb-2">
            Update Farmer Profile &amp; Bank Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={form.name || ''}
                onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Father / Spouse Name</label>
              <input
                type="text"
                value={form.fatherName || ''}
                onChange={e => setForm({ ...form, fatherName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Mobile Number</label>
              <input
                type="tel"
                value={form.phone || ''}
                onChange={e => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={form.email || ''}
                onChange={e => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Village / Mouza</label>
              <input
                type="text"
                value={form.village || ''}
                onChange={e => setForm({ ...form, village: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Dag / Patta Number</label>
              <input
                type="text"
                value={form.dagNumber || ''}
                onChange={e => setForm({ ...form, dagNumber: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Bank Name</label>
              <input
                type="text"
                value={form.bankName || ''}
                onChange={e => setForm({ ...form, bankName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Account Number</label>
              <input
                type="text"
                value={form.accountNumber || ''}
                onChange={e => setForm({ ...form, accountNumber: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">IFSC Code</label>
              <input
                type="text"
                value={form.ifscCode || ''}
                onChange={e => setForm({ ...form, ifscCode: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-4 py-2 border rounded-xl font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-extrabold flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Profile</span>
            </button>
          </div>
        </form>
      )}

      {/* Profile & Land Details + Documents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Personal, Land & Bank Info */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 text-xs">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <h2 className="text-sm font-black text-slate-900">Grower, Land &amp; DBT Details</h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Father / Spouse</span>
              <span className="font-bold text-slate-800">{targetFarmer.fatherName || '—'}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Revenue Title (Dag / Patta)</span>
              <span className="font-mono font-bold text-slate-800">{targetFarmer.dagNumber || '—'}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Homestead Land Area</span>
              <span className="font-bold text-emerald-800">{targetFarmer.landAreaAcres || 1.0} Acres ({farmerPlantations.length} Plots)</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Cluster / District</span>
              <span className="font-bold text-slate-800">{targetFarmer.cluster || targetFarmer.district}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold block">DBT Bank</span>
              <span className="font-bold text-slate-800">{targetFarmer.bankName || '—'}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Account / IFSC</span>
              <span className="font-mono font-bold text-slate-800">
                {targetFarmer.accountNumber || '—'} {targetFarmer.ifscCode ? `(${targetFarmer.ifscCode})` : ''}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Documents & Photo Upload */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-700" />
              <h2 className="text-sm font-black text-slate-900">Profile Photo &amp; KYC Documents</h2>
            </div>
            {!isFarmerRole && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">Read-Only View</span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {DOC_SLOTS.map(slot => {
              const doc = docs[slot.key];
              const isPhoto = slot.key === 'profilePhoto';
              return (
                <div key={slot.key} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                      {isPhoto ? <Camera className="w-3.5 h-3.5 text-emerald-700" /> : <FileText className="w-3.5 h-3.5 text-emerald-700" />}
                      <span>{slot.label}</span>
                    </span>
                    {doc && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />}
                  </div>

                  {doc ? (
                    <div className="text-[11px] text-slate-600 space-y-1">
                      <div className="font-mono font-semibold truncate">{doc.name}</div>
                      {doc.dataUrl && (
                        <div className="flex items-center gap-3 flex-wrap">
                          <button
                            type="button"
                            onClick={() => setPhotoViewer({
                              imageUrl: doc.dataUrl,
                              title: slot.label,
                              subtitle: `${targetFarmer.name} (${targetFarmer.id}) • ${doc.name}`
                            })}
                            className="inline-flex items-center gap-1 text-emerald-700 font-bold hover:underline"
                          >
                            <Eye className="w-3 h-3" />
                            <span>View Image</span>
                          </button>
                          <a
                            href={doc.dataUrl}
                            download={doc.name}
                            className="inline-flex items-center gap-1 text-slate-600 font-bold hover:underline"
                          >
                            <Download className="w-3 h-3" />
                            <span>Download</span>
                          </a>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-400 italic">Not uploaded yet</div>
                  )}

                  {isFarmerRole && (
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 border border-emerald-300 text-emerald-800 font-bold text-[11px] cursor-pointer transition">
                      <Upload className="w-3 h-3" />
                      <span>{doc ? 'Replace File' : 'Upload File'}</span>
                      <input
                        type="file"
                        accept={slot.accept}
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleDocumentUpload(slot.key, slot.label, f);
                        }}
                      />
                    </label>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Respective POLOGEN Blocks (< 7 yrs) — Un-harvested */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <Sprout className="w-4 h-4 text-teal-700" />
            <h2 className="text-sm font-black text-slate-900">
              Respective POLOGEN Blocks (&lt; 7 yrs)
            </h2>
          </div>
          <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
            {activePologens.length} Active Polygons • {totalSaplings} Saplings
          </span>
        </div>

        {activePologens.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-200">
            No active un-harvested POLOGEN sapling blocks recorded for {targetFarmer.name}.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-teal-50/70 text-teal-950 font-extrabold uppercase text-[10px] tracking-wider border-b border-teal-200">
                <tr>
                  <th className="px-3 py-2.5">POLOGEN ID</th>
                  <th className="px-3 py-2.5">Block Name</th>
                  <th className="px-3 py-2.5">Plantation</th>
                  <th className="px-3 py-2.5 text-right">Saplings</th>
                  <th className="px-3 py-2.5 text-right">Planting Year</th>
                  <th className="px-3 py-2.5">Inspected Coordinates</th>
                  <th className="px-3 py-2.5 text-center">Photo</th>
                  <th className="px-3 py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activePologens.map(p => {
                  const hasPoly = Array.isArray(p.boundaryPolygon) && p.boundaryPolygon.length > 0;
                  const firstPt = hasPoly ? p.boundaryPolygon[0] : null;
                  const lat = firstPt ? Number(Array.isArray(firstPt) ? firstPt[0] : (firstPt.lat ?? firstPt.latitude)) : NaN;
                  const lng = firstPt ? Number(Array.isArray(firstPt) ? firstPt[1] : (firstPt.lng ?? firstPt.longitude)) : NaN;
                  return (
                    <tr key={p.id} className="hover:bg-teal-50/30">
                      <td className="px-3 py-2.5 font-mono font-extrabold text-teal-900">{p.id}</td>
                      <td className="px-3 py-2.5 font-bold text-slate-800">{p.name}</td>
                      <td className="px-3 py-2.5 text-slate-600 font-mono text-[11px]">{p.plantationName || p.plantationId}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-black text-teal-900">{p.saplingCount || 0}</td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-700">{p.plantingYear || '—'}</td>
                      <td className="px-3 py-2.5">
                        {hasPoly && Number.isFinite(lat) && Number.isFinite(lng) ? (
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-[11px] text-teal-800">
                              {lat.toFixed(4)}°N, {lng.toFixed(4)}°E ({p.boundaryPolygon.length} pts)
                            </span>
                            <button
                              type="button"
                              onClick={() => setMapPologen(p)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-bold transition"
                            >
                              <MapIcon className="w-3 h-3" />
                              <span>View on Map</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Not inspected yet</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {p.photoUrl ? (
                          <button
                            type="button"
                            onClick={() => setPhotoViewer({
                              imageUrl: p.photoUrl,
                              title: `POLOGEN Photo: ${p.name}`,
                              subtitle: `${p.id} • ${targetFarmer.name}`,
                              sha256: p.photoSha256
                            })}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold transition"
                          >
                            <Eye className="w-3 h-3" />
                            <span>View Photo</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right"><StatusBadge status={p.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Respective Matured (Individual) Trees (>= 7 yrs) — Un-harvested */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <Trees className="w-4 h-4 text-emerald-700" />
            <h2 className="text-sm font-black text-slate-900">
              Respective Matured (Individual) Trees (≥ 7 yrs)
            </h2>
          </div>
          <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
            {activeTrees.length} Active Matured Trees
          </span>
        </div>

        {activeTrees.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-200">
            No active un-harvested matured trees recorded for {targetFarmer.name}.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-emerald-50/70 text-emerald-950 font-extrabold uppercase text-[10px] tracking-wider border-b border-emerald-200">
                <tr>
                  <th className="px-3 py-2.5">Tree ID / QR</th>
                  <th className="px-3 py-2.5">Plantation</th>
                  <th className="px-3 py-2.5">Source POLOGEN</th>
                  <th className="px-3 py-2.5 text-right">Age / Girth</th>
                  <th className="px-3 py-2.5">GPS Coordinates</th>
                  <th className="px-3 py-2.5 text-center">Photo</th>
                  <th className="px-3 py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeTrees.map(t => (
                  <tr key={t.id} className="hover:bg-emerald-50/30">
                    <td className="px-3 py-2.5">
                      <span className="font-mono font-extrabold text-emerald-900 block">{t.id}</span>
                      <span className="font-mono text-[10px] text-slate-500">{t.qrTagCode || t.rfidTag || '—'}</span>
                    </td>
                    <td className="px-3 py-2.5 text-slate-700">{t.plantationName || t.plantationId}</td>
                    <td className="px-3 py-2.5 font-mono text-[11px]">
                      {t.sourcePologenId ? (
                        <span className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 font-bold">
                          {t.sourcePologenId}
                        </span>
                      ) : (
                        <span className="text-slate-400">Independent</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-800">
                      {t.ageYears}y • {t.girthCm || t.gbhCm || 60}cm
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-teal-800">
                      {Number.isFinite(Number(t.gpsLatitude)) && Number.isFinite(Number(t.gpsLongitude))
                        ? `${Number(t.gpsLatitude).toFixed(4)}°N, ${Number(t.gpsLongitude).toFixed(4)}°E`
                        : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      {t.photoUrl ? (
                        <button
                          type="button"
                          onClick={() => setPhotoViewer({
                            imageUrl: t.photoUrl,
                            title: `Tree Photo: ${t.id}`,
                            subtitle: `${t.plantationName || t.plantationId} • ${targetFarmer.name}`,
                            sha256: t.photoHash
                          })}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold transition"
                        >
                          <Eye className="w-3 h-3" />
                          <span>View Photo</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right"><StatusBadge status={t.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Harvested Trees & POLOGENs (Separate Section) */}
      <div className="bg-white p-5 rounded-2xl border border-amber-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 pb-2.5">
          <div className="flex items-center gap-2">
            <Archive className="w-4 h-4 text-amber-700" />
            <h2 className="text-sm font-black text-slate-900">
              Harvested Trees &amp; POLOGENs
            </h2>
          </div>
          <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
            {harvestedTrees.length} Trees • {harvestedPologens.length} POLOGENs
          </span>
        </div>

        {harvestedTrees.length === 0 && harvestedPologens.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-200">
            No harvested trees or POLOGEN blocks recorded yet for {targetFarmer.name}.
          </div>
        ) : (
          <div className="space-y-4">
            {harvestedTrees.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-amber-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-amber-50/80 text-amber-950 font-extrabold uppercase text-[10px] tracking-wider border-b border-amber-200">
                    <tr>
                      <th className="px-3 py-2">Harvested Tree ID</th>
                      <th className="px-3 py-2">Plantation</th>
                      <th className="px-3 py-2">Source POLOGEN</th>
                      <th className="px-3 py-2 text-right">Age / Girth</th>
                      <th className="px-3 py-2">GPS Coordinates</th>
                      <th className="px-3 py-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-100/70">
                    {harvestedTrees.map(t => (
                      <tr key={t.id} className="hover:bg-amber-50/30">
                        <td className="px-3 py-2 font-mono font-extrabold text-amber-900">{t.id}</td>
                        <td className="px-3 py-2 text-slate-700">{t.plantationName || t.plantationId}</td>
                        <td className="px-3 py-2 font-mono text-[11px] text-slate-600">{t.sourcePologenId || 'Independent'}</td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-slate-800">
                          {t.ageYears}y • {t.girthCm || t.gbhCm || 60}cm
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px] text-slate-600">
                          {Number.isFinite(Number(t.gpsLatitude)) && Number.isFinite(Number(t.gpsLongitude))
                            ? `${Number(t.gpsLatitude).toFixed(4)}°N, ${Number(t.gpsLongitude).toFixed(4)}°E`
                            : '—'}
                        </td>
                        <td className="px-3 py-2 text-right"><StatusBadge status={t.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {harvestedPologens.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-amber-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-amber-50/80 text-amber-950 font-extrabold uppercase text-[10px] tracking-wider border-b border-amber-200">
                    <tr>
                      <th className="px-3 py-2">Harvested POLOGEN ID</th>
                      <th className="px-3 py-2">Block Name</th>
                      <th className="px-3 py-2">Plantation</th>
                      <th className="px-3 py-2 text-right">Saplings</th>
                      <th className="px-3 py-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-100/70">
                    {harvestedPologens.map(p => (
                      <tr key={p.id} className="hover:bg-amber-50/30">
                        <td className="px-3 py-2 font-mono font-extrabold text-amber-900">{p.id}</td>
                        <td className="px-3 py-2 font-bold text-slate-800">{p.name}</td>
                        <td className="px-3 py-2 font-mono text-[11px] text-slate-600">{p.plantationName || p.plantationId}</td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-slate-800">{p.saplingCount || 0}</td>
                        <td className="px-3 py-2 text-right"><StatusBadge status={p.status || 'HARVESTED'} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* POLOGEN Map Modal */}
      <Modal
        isOpen={!!mapPologen}
        onClose={() => setMapPologen(null)}
        title={mapPologen ? `POLOGEN GIS Boundary: ${mapPologen.name}` : 'POLOGEN Map'}
        subtitle={mapPologen ? `${mapPologen.id} • ${mapPologen.plantationName || mapPologen.plantationId} • ${mapPologen.saplingCount || 0} Saplings` : ''}
        maxWidth="max-w-3xl"
      >
        {mapPologen && (() => {
          const firstPt = Array.isArray(mapPologen.boundaryPolygon) && mapPologen.boundaryPolygon[0];
          const firstLat = firstPt ? Number(Array.isArray(firstPt) ? firstPt[0] : (firstPt.lat ?? firstPt.latitude)) : (Number(targetFarmer?.latitude) || 26.5204);
          const firstLng = firstPt ? Number(Array.isArray(firstPt) ? firstPt[1] : (firstPt.lng ?? firstPt.longitude)) : (Number(targetFarmer?.longitude) || 93.9782);
          return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {['hybrid', 'satellite', 'roadmap'].map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setGoogleMapType(type)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize border transition ${
                      googleMapType === type
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Google {type}
                  </button>
                ))}
              </div>
              <a
                href={`https://www.google.com/maps?q=${firstLat},${firstLng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold transition"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Open in Google Maps</span>
              </a>
            </div>
            <div
              ref={mapContainerRef}
              className="w-full h-80 rounded-xl border border-slate-200 overflow-hidden bg-slate-100"
            />
            {Array.isArray(mapPologen.boundaryPolygon) && mapPologen.boundaryPolygon.length > 0 && (
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-teal-700" />
                  <span>Inspected Polygon Boundary Coordinates ({mapPologen.boundaryPolygon.length} Points)</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {mapPologen.boundaryPolygon.map((pt, idx) => {
                    const lat = Number(Array.isArray(pt) ? pt[0] : (pt.lat ?? pt.latitude));
                    const lng = Number(Array.isArray(pt) ? pt[1] : (pt.lng ?? pt.longitude));
                    return (
                      <div key={idx} className="bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono text-[11px] text-slate-700">
                        <span className="text-slate-400 mr-1">P{idx + 1}:</span>
                        {Number.isFinite(lat) ? lat.toFixed(5) : '—'}, {Number.isFinite(lng) ? lng.toFixed(5) : '—'}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          );
        })()}
      </Modal>

      <PhotoViewerModal
        isOpen={!!photoViewer}
        onClose={() => setPhotoViewer(null)}
        imageUrl={photoViewer?.imageUrl}
        title={photoViewer?.title}
        subtitle={photoViewer?.subtitle}
        sha256={photoViewer?.sha256}
      />
    </div>
  );
}
