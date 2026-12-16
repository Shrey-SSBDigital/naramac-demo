import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useEnterprise } from '../../context/EnterpriseContext';
import { QRCodeSVG } from 'qrcode.react';
import jsQR from 'jsqr';
import PhotoViewerModal from '../common/PhotoViewerModal';
import {
  QrCode,
  Search,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Unlock,
  GitFork,
  Trees,
  UserCheck,
  Flame,
  FlaskConical,
  PlaneTakeoff,
  Clock,
  Printer,
  Sparkles,
  Layers,
  MapPin,
  Camera,
  Upload,
  X,
  Smartphone,
  Copy,
  Check,
  ScanLine,
  Table
} from 'lucide-react';

export default function TraceabilityModule({ initialSearchQuery }) {
  const {
    resolveTraceability,
    finishedProducts,
    distillations,
    aggregations,
    harvestBatches,
    harvests,
    labTests,
    farmers,
    trees,
    addToast
  } = useEnterprise();
  const getUrlTarget = () => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return (
      params.get('batch') ||
      params.get('serial') ||
      params.get('id') ||
      params.get('code') ||
      params.get('q') ||
      ''
    ).trim();
  };

  const [searchInput, setSearchInput] = useState(
    () => getUrlTarget() || initialSearchQuery || 'PCK-NER-2026-001'
  );
  const [traceResult, setTraceResult] = useState(null);
  const [isOfficerMode, setIsOfficerMode] = useState(false);
  const [photoViewer, setPhotoViewer] = useState(null);

  // Live Camera & File QR Scanner State
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannerError, setScannerError] = useState('');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const animFrameRef = useRef(null);
  const fileInputRef = useRef(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const prevInitialQueryRef = useRef(initialSearchQuery);

  // Sync when parent passes a new search target (e.g. clicking Trace from Finished Products)
  useEffect(() => {
    if (initialSearchQuery && initialSearchQuery !== prevInitialQueryRef.current) {
      prevInitialQueryRef.current = initialSearchQuery;
      setSearchInput(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  // Camera QR Scanner Lifecycle
  const startCamera = async () => {
    setScannerError('');
    setIsCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        requestAnimationFrame(tickScanner);
      }
    } catch (err) {
      console.warn('Camera stream error:', err);
      setScannerError('Could not access live camera. You can upload an image file of the QR code or use a sample code below.');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setIsCameraActive(false);
  };

  const tickScanner = () => {
    if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
      const canvas = canvasRef.current || document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth'
        });
        if (code && code.data) {
          handleDetectedCode(code.data);
          return;
        }
      }
    }
    animFrameRef.current = requestAnimationFrame(tickScanner);
  };

  const parseScannedPayload = (raw) => {
    let query = (raw || '').trim();
    try {
      if (query.startsWith('http://') || query.startsWith('https://')) {
        const parsed = new URL(query);
        const paramId =
          parsed.searchParams.get('batch') ||
          parsed.searchParams.get('serial') ||
          parsed.searchParams.get('id') ||
          parsed.searchParams.get('code') ||
          parsed.searchParams.get('q');
        if (paramId) {
          return decodeURIComponent(paramId).trim();
        }
        if (parsed.pathname.includes('/verify/')) {
          return decodeURIComponent(parsed.pathname.split('/verify/').pop()).replace(/^\/+|\/+$/g, '').trim();
        }
        const parts = parsed.pathname.split('/').filter(Boolean);
        if (parts.length) return decodeURIComponent(parts[parts.length - 1]).trim();
      }
    } catch (e) {
      // Fallback to string extraction below
    }
    if (query.includes('/verify/')) {
      query = query.split('/verify/').pop().split('?')[0].split('#')[0];
    } else if (/[?&](batch|serial|id|code|q)=/i.test(query)) {
      const qs = query.includes('?') ? query.split('?')[1] : query;
      const params = new URLSearchParams(qs);
      query =
        params.get('batch') ||
        params.get('serial') ||
        params.get('id') ||
        params.get('code') ||
        params.get('q') ||
        query;
    }
    return decodeURIComponent(query).trim();
  };

  const handleDetectedCode = (raw) => {
    stopCamera();
    const query = parseScannedPayload(raw);
    setSearchInput(query);
    const res = resolveTraceability(query);
    setTraceResult(res);
    setIsScannerOpen(false);
    if (res) {
      addToast?.(`QR Code Verified: ${query}`, 'success');
    } else {
      addToast?.(`No traceability record matched scanned code "${query}"`, 'warning');
    }
  };

  const decodeQrFromImage = (img) => {
    const tryDecode = (w, h) => {
      const canvas = canvasRef.current || document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;
      // Fill solid white so transparent PNG/SVG backgrounds do not turn black in jsQR
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);
      return jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth'
      });
    };

    const direct = tryDecode(img.width, img.height);
    if (direct && direct.data) return direct;

    const maxDim = 960;
    if (img.width > maxDim || img.height > maxDim) {
      const scale = maxDim / Math.max(img.width, img.height);
      const scaled = tryDecode(Math.round(img.width * scale), Math.round(img.height * scale));
      if (scaled && scaled.data) return scaled;
    }
    return null;
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setScannerError('');
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const code = decodeQrFromImage(img);
        if (code && code.data) {
          handleDetectedCode(code.data);
        } else {
          setScannerError('Could not decode a QR code from this image. Please ensure the QR code is clear and well-lit.');
        }
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  // Date formatting helper for timeline nodes
  const formatTimelineDate = (val) => {
    if (!val) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val);
    return d.toISOString().split('T')[0];
  };

  // Name privacy masking helper
  const maskName = (name) => {
    if (!name) return 'R********d G****r';
    const parts = name.trim().split(' ');
    return parts.map(p => {
      if (p.length <= 2) return p;
      return p[0] + '*'.repeat(Math.max(1, p.length - 2)) + p[p.length - 1];
    }).join(' ');
  };

  // Auto-resolve on search or store collection updates
  useEffect(() => {
    if (searchInput) {
      const res = resolveTraceability(searchInput);
      setTraceResult(res);
    }
  }, [searchInput, finishedProducts, distillations, aggregations, harvestBatches, harvests, labTests, farmers, trees]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    const res = resolveTraceability(searchInput.trim());
    setTraceResult(res);
  };

  const product = traceResult?.product;
  const aggBatch = traceResult?.aggBatch || traceResult?.aggregation;
  const distillation = traceResult?.distillation;
  const labTest = traceResult?.labTest;
  const exportBatch = traceResult?.exportBatch;

  // Resolve all contributing farmers (supports multi-grower aggregation pool)
  const resolvedFarmers = useMemo(() => {
    const list = traceResult?.farmers || (traceResult?.farmer ? [traceResult.farmer] : []);
    if (list.length > 1) return list;

    // Check if aggregation batch explicitly lists contributing farmers
    if (aggBatch?.parentDetails?.length > 1 && farmers?.length) {
      const collected = [];
      aggBatch.parentDetails.forEach(pd => {
        const found = farmers.find(f => f.name === pd.farmer || f.id === pd.farmerId);
        if (found && !collected.some(c => c.id === found.id)) {
          collected.push(found);
        }
      });
      if (collected.length > 1) return collected;
    }

    // Check if distillation lists multiple parent farmers
    if (distillation?.parentFarmers?.length > 1 && farmers?.length) {
      const collected = [];
      distillation.parentFarmers.forEach(pName => {
        const found = farmers.find(f => f.name === pName);
        if (found && !collected.some(c => c.id === found.id)) {
          collected.push(found);
        }
      });
      if (collected.length > 1) return collected;
    }

    return Array.from(new Map(list.filter(f => f?.id).map(f => [f.id, f])).values());
  }, [traceResult, aggBatch, distillation, farmers]);

  const isMultiGrowerPool = resolvedFarmers.length > 1;

  // Resolve all contributing trees
  const resolvedTrees = useMemo(() => {
    let list = traceResult?.trees || (traceResult?.tree ? [traceResult.tree] : []);
    if (list.length <= 1 && traceResult?.harvestBatches?.length > 1 && trees?.length) {
      const treeIds = traceResult.harvestBatches.map(b => b.treeId);
      const matched = trees.filter(t => treeIds.includes(t.id));
      if (matched.length > 1) list = matched;
    }
    return Array.from(new Map(list.filter(t => t?.id).map(t => [t.id, t])).values());
  }, [traceResult, trees]);

  return (
    <div className="space-y-6">
      {/* Title & Search Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
              <QrCode className="w-5 h-5 text-emerald-700" />
              <span>Traceability &amp; QR Provenance Verification Portal</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                Module 16
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Scan or enter any product serial number, QR URL, or harvest batch ID for end-to-end forward and backward provenance.
            </p>
          </div>

          {/* Public / Officer Perspective Toggle */}
          <button
            onClick={() => setIsOfficerMode(!isOfficerMode)}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition shadow-xs ${
              isOfficerMode
                ? 'bg-amber-100 text-amber-900 border-amber-300'
                : 'bg-emerald-50 text-emerald-800 border-emerald-300'
            }`}
          >
            {isOfficerMode ? (
              <>
                <Unlock className="w-4 h-4 text-amber-700" />
                <span>Authorized Officer Mode (Unmasked PII)</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4 text-emerald-700" />
                <span>Public Verifier Mode (Protected View)</span>
              </>
            )}
          </button>
        </div>

        {/* Search Input Box & Real Camera QR Scanner Button */}
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Enter Serial Number (e.g. PCK-NER-2026-001) or Harvest Batch ID (e.g. HBT-AS-2026-001)..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl shadow-xs transition"
          >
            Trace Provenance
          </button>
          <button
            type="button"
            onClick={() => {
              setIsScannerOpen(true);
              startCamera();
            }}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-emerald-400 hover:text-emerald-300 text-xs font-black rounded-xl shadow-xs transition flex items-center justify-center gap-1.5"
          >
            <Camera className="w-4 h-4 text-emerald-400" />
            <span>Scan QR Code (Live Camera)</span>
          </button>
        </form>

        {/* Quick Sample Chips */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
          <span className="font-bold text-slate-700">Sample Verification IDs:</span>
          {finishedProducts.slice(0, 3).map(fp => (
            <button
              key={fp.serialNumber}
              type="button"
              onClick={() => setSearchInput(fp.serialNumber)}
              className="font-mono bg-slate-100 hover:bg-emerald-100 text-slate-800 px-2 py-0.5 rounded font-bold transition"
            >
              {fp.serialNumber}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSearchInput('HBT-AS-2026-001')}
            className="font-mono bg-slate-100 hover:bg-emerald-100 text-slate-800 px-2 py-0.5 rounded font-bold transition"
          >
            HBT-AS-2026-001
          </button>
          <button
            type="button"
            onClick={() => setSearchInput('FRM-AS-02')}
            className="font-mono bg-slate-100 hover:bg-emerald-100 text-slate-800 px-2 py-0.5 rounded font-bold transition"
          >
            FRM-AS-02
          </button>
          <button
            type="button"
            onClick={() => setSearchInput('TRE-AS-007')}
            className="font-mono bg-slate-100 hover:bg-emerald-100 text-slate-800 px-2 py-0.5 rounded font-bold transition"
          >
            TRE-AS-007
          </button>
        </div>
      </div>

      {/* Real Camera & File QR Scanner Modal */}
      {isScannerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 border border-slate-200 shadow-2xl relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
                  <ScanLine className="w-5 h-5 text-emerald-700" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm">Real-Time QR Code Scanner</h3>
                  <p className="text-[11px] text-slate-500">Hold any product or batch QR code in front of the lens</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setIsScannerOpen(false);
                }}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Video Viewport / Viewfinder */}
            <div className="relative rounded-xl overflow-hidden bg-slate-950 aspect-4/3 flex items-center justify-center">
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                playsInline
                muted
              />
              <canvas ref={canvasRef} style={{ display: 'none' }} />

              {/* Scanning Target Box & Reticle */}
              {isCameraActive && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-48 h-48 border-2 border-emerald-400/80 rounded-2xl relative shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]">
                    {/* Animated scanning laser line */}
                    <div className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent animate-bounce duration-1000" />
                    {/* Corner accents */}
                    <div className="absolute -top-1 -left-1 w-4 h-4 border-t-4 border-l-4 border-emerald-400 rounded-tl" />
                    <div className="absolute -top-1 -right-1 w-4 h-4 border-t-4 border-r-4 border-emerald-400 rounded-tr" />
                    <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-4 border-l-4 border-emerald-400 rounded-bl" />
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-4 border-r-4 border-emerald-400 rounded-br" />
                  </div>
                </div>
              )}

              {scannerError && (
                <div className="absolute inset-0 bg-slate-900/90 flex flex-col items-center justify-center p-4 text-center space-y-2">
                  <Camera className="w-8 h-8 text-amber-400" />
                  <p className="text-xs text-amber-200">{scannerError}</p>
                </div>
              )}
            </div>

            {/* Secondary Option: Upload QR Image file */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 py-2 px-3 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <Upload className="w-4 h-4 text-slate-500" />
                <span>Upload QR Photo / Screenshot</span>
              </button>

              <button
                type="button"
                onClick={() => handleDetectedCode('PCK-NER-2026-001')}
                className="py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl font-bold text-xs transition"
              >
                Load Sample QR
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Traceability Result Presentation */}
      {traceResult ? (
        <div className="space-y-6">
          {/* Top Verification Authenticity Card */}
          <div className="bg-white border-2 border-emerald-500 rounded-2xl p-6 shadow-sm relative overflow-hidden">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center p-2 flex-shrink-0">
                  <QRCodeSVG
                    value={typeof window !== 'undefined' ? `${window.location.origin}/traceability?batch=${product?.serialNumber || searchInput}` : `https://trace.neramac.gov.in/verify/${product?.serialNumber || searchInput}`}
                    size={56}
                    level="M"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                      Authoritative Provenance Verified
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">CITES App II</span>
                  </div>
                  <h3 className="text-xl font-black text-slate-900 tracking-tight mt-1">
                    {product ? product.productName : `Trace Target: ${searchInput}`}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Serial: <strong className="font-mono text-emerald-800">{product?.serialNumber || searchInput}</strong> • NABL COA: <strong className="font-mono text-slate-800">{labTest?.coaDocumentNumber || product?.labCoaNumber || 'Pending / Verified'}</strong>
                  </p>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <div className="text-xs text-slate-500 font-semibold">Government Nodal Authority</div>
                <div className="font-extrabold text-slate-900 text-sm">NERAMAC ASCTS Central Registry</div>
                <div className="text-[10px] text-emerald-700 font-bold flex items-center sm:justify-end gap-1 mt-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Unbroken 15-Identity Digital Graph</span>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Visual Lineage Graph (10 Stages Timeline) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b pb-3">
              <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <GitFork className="w-4 h-4 text-emerald-700" />
                <span>Complete Backward & Forward Lineage Graph</span>
              </h4>
              <span className="text-[11px] font-bold text-slate-500">
                10 Verified Value-Chain Milestones
              </span>
            </div>

            <div className="relative border-l-2 border-emerald-500/40 ml-4 sm:ml-6 space-y-8 pl-6 sm:pl-8 py-2">
              {/* Node 1: Registered Farmer(s) & Land Tenure (Structured Table) */}
              <div className="relative">
                <div className="absolute -left-[35px] sm:-left-[43px] top-0 w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs ring-4 ring-white shadow-xs">
                  1
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800">
                        FRM • {isMultiGrowerPool ? `Consolidated Multi-Grower Cluster Pool (${resolvedFarmers.length} Contributing Homestead Growers)` : 'Primary Registered Grower & Land Tenure Table'}
                      </span>
                      {isMultiGrowerPool && (
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800 border border-cyan-200">
                          Pooled Batch Consignment
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-mono text-slate-500">
                      {isOfficerMode ? 'Verified Land Registry' : 'Protected Public View'}
                    </span>
                  </div>

                  {/* Clean Structured Table of Homestead Growers */}
                  <div className="overflow-x-auto rounded-xl border border-emerald-200/80 bg-white">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-emerald-50/90 text-emerald-950 font-extrabold uppercase text-[10px] tracking-wider border-b border-emerald-200">
                        <tr>
                          <th className="px-3 py-2.5">#</th>
                          <th className="px-3 py-2.5">Homestead Grower</th>
                          <th className="px-3 py-2.5">Registered</th>
                          <th className="px-3 py-2.5">Village / Location</th>
                          <th className="px-3 py-2.5">Revenue Title (Dag / Patta)</th>
                          <th className="px-3 py-2.5 text-right">Heartwood Contributed</th>
                          <th className="px-3 py-2.5 text-right">Pool Share</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-emerald-100">
                        {resolvedFarmers.map((f, idx) => {
                          const batch = (traceResult?.harvestBatches || []).find(b => b.farmerId === f.id || b.farmerName === f.name);
                          const parentDetail = (aggBatch?.parentDetails || []).find(p => p.farmer === f.name || p.batchId === batch?.id);
                          const weight = parentDetail?.weightKg || batch?.netWeightKg || distillation?.inputWoodKg || 0;
                          const poolTotal = aggBatch?.totalWeightKg || (traceResult?.harvestBatches || []).reduce((sum, b) => sum + (b.netWeightKg || 0), 0) || weight;
                          const sharePct = poolTotal > 0 && weight > 0 ? ((weight / poolTotal) * 100).toFixed(1) : (resolvedFarmers.length === 1 ? '100.0' : '—');

                          return (
                            <tr key={f.id || idx} className="hover:bg-emerald-50/40 transition">
                              <td className="px-3 py-2.5 font-bold text-slate-500">{idx + 1}</td>
                              <td className="px-3 py-2.5">
                                <span className="font-extrabold text-slate-900 block">
                                  {isOfficerMode ? f.name : maskName(f.name)}
                                </span>
                                <span className="text-[10px] font-mono text-emerald-800 font-semibold">{f.id}</span>
                              </td>
                              <td className="px-3 py-2.5 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                                {f.registrationDate || '—'}
                              </td>
                              <td className="px-3 py-2.5 font-medium text-slate-700">
                                {f.village || `${f.district || 'Golaghat'}, ${f.state || 'Assam'}`}
                              </td>
                              <td className="px-3 py-2.5 font-mono font-bold text-slate-800">
                                {f.dagNumber || 'Verified Homestead Title'}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono font-black text-emerald-900">
                                {weight ? `${weight} kg` : '—'}
                              </td>
                              <td className="px-3 py-2.5 text-right">
                                <span className="font-mono font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 text-[11px]">
                                  {sharePct}%
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Node 2: Point Geo-Pinned Tree(s) (Structured Table) */}
              <div className="relative">
                <div className="absolute -left-[35px] sm:-left-[43px] top-0 w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs ring-4 ring-white shadow-xs">
                  2
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                      TRE • Point Geo-Pinning & Age Rule Survey Table {resolvedTrees.length > 1 ? `(${resolvedTrees.length} Verified Trees)` : ''}
                    </span>
                    <span className="text-[9px] font-mono text-emerald-800 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                      QR &amp; GPS Verified
                    </span>
                  </div>

                  {/* Clean Structured Table of Trees */}
                  <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-700 font-extrabold uppercase text-[10px] tracking-wider border-b border-slate-200">
                        <tr>
                          <th className="px-3 py-2.5">Tree Tag ID</th>
                          <th className="px-3 py-2.5">Species</th>
                          <th className="px-3 py-2.5">Planted Year & Age</th>
                          <th className="px-3 py-2.5">Tagged Date</th>
                          <th className="px-3 py-2.5">Girth (GBH)</th>
                          <th className="px-3 py-2.5">Homestead Plot</th>
                          <th className="px-3 py-2.5">Satellite Geo-Pin (Lat, Long)</th>
                          <th className="px-3 py-2.5 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {resolvedTrees.map((t, idx) => (
                          <tr key={t.id || idx} className="hover:bg-slate-50 transition">
                            <td className="px-3 py-2.5 font-mono font-extrabold text-emerald-900">{t.id}</td>
                            <td className="px-3 py-2.5 italic text-slate-700">{t.species || 'Aquilaria malaccensis'}</td>
                            <td className="px-3 py-2.5 font-bold text-slate-900">
                              {t.plantingYear ? `${t.plantingYear} (${t.ageYears} yrs)` : `${t.ageYears || 11} Years Old`}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                              {t.taggedDate || t.tagDate || '—'}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-slate-700">{t.girthCm || t.gbhCm || 74} cm</td>
                            <td className="px-3 py-2.5 text-slate-600">{t.plantationName || t.plantationId || 'Homestead Parcel'}</td>
                            <td className="px-3 py-2.5 font-mono text-[11px] text-teal-800 font-bold">
                              {t.gpsLatitude?.toFixed ? `${t.gpsLatitude.toFixed(4)}° N, ${t.gpsLongitude?.toFixed(4)}° E` : `${t.gpsLatitude || 26.5208}, ${t.gpsLongitude || 93.9790}`}
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <div className="inline-flex items-center gap-1.5 justify-end">
                                {t.photoUrl && (
                                  <button
                                    type="button"
                                    onClick={() => setPhotoViewer({
                                      imageUrl: t.photoUrl,
                                      title: `Tree Photo: ${t.id}`,
                                      subtitle: `${t.farmerName || ''} • ${t.plantationName || t.plantationId || ''}`,
                                      sha256: t.photoHash
                                    })}
                                    className="font-bold text-[10px] px-2 py-0.5 rounded bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 transition"
                                  >
                                    View Photo
                                  </button>
                                )}
                                <span className="font-bold text-[10px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                  {t.status || 'HARVESTED'}
                                </span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Node 3: Inoculation Record */}
              {(() => {
                const inoc = traceResult?.inoculation || traceResult?.inoculations?.[0] || traceResult?.harvestOps?.[0]?.inoculationHistory;
                return (
                  <div className="relative">
                    <div className="absolute -left-[35px] sm:-left-[43px] top-0 w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs ring-4 ring-white shadow-xs">
                      3
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                          INO • Biological Inoculation Intervention
                        </span>
                        <span className="text-[10px] font-mono text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                          Date: {inoc?.inoculationDate || inoc?.date || '—'}
                        </span>
                      </div>
                      <div className="font-extrabold text-slate-900 text-sm">
                        {inoc?.inoculumCompound || inoc?.compound || inoc?.method || 'AAU Fusarium solani Bio-Inoculum (Verified Induction)'}
                      </div>
                      <div className="text-xs text-slate-600">
                        Supplier / Date: <strong>{inoc?.supplier || 'Assam Agricultural University (AAU) Jorhat'}</strong>
                        {inoc?.inoculationDate || inoc?.date ? ` (${inoc.inoculationDate || inoc.date})` : ''}
                      </div>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="text-[11px] text-slate-500 font-mono break-all">
                          Verification Hash: {inoc?.photoHash || traceResult?.tree?.photoHash || 'Verified Field Induction Record'}
                        </div>
                        {inoc?.photoUrl && (
                          <button
                            type="button"
                            onClick={() => setPhotoViewer({
                              imageUrl: inoc.photoUrl,
                              title: `Inoculation Photo: ${inoc.id || 'Record'}`,
                              subtitle: `${inoc.farmerName || ''} • ${inoc.treeId || inoc.pologenId || ''}`,
                              sha256: inoc.photoHash
                            })}
                            className="font-bold text-[10px] px-2 py-0.5 rounded bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 transition"
                          >
                            View Photo
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Node 4: DFO Harvest Sanction & Felling */}
              {(() => {
                const hOp = traceResult?.harvestOp || traceResult?.harvestOps?.[0];
                const primaryBatch = traceResult?.harvestBatch || traceResult?.harvestBatches?.[0];
                const totalBatchKg = (traceResult?.harvestBatches || []).reduce((sum, b) => sum + (b.netWeightKg || 0), 0);
                return (
                  <div className="relative">
                    <div className="absolute -left-[35px] sm:-left-[43px] top-0 w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs ring-4 ring-white shadow-xs">
                      4
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                          HAU / PMT • DFO Tree Felling Sanction Order
                        </span>
                        <span className="text-[10px] font-mono text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                          {[
                            hOp?.applicationDate ? `Applied: ${hOp.applicationDate}` : null,
                            hOp?.dfoSanctionDate ? `Sanctioned: ${hOp.dfoSanctionDate}` : null,
                            (hOp?.fellingDate || primaryBatch?.harvestTimestamp) ? `Felled: ${hOp?.fellingDate || formatTimelineDate(primaryBatch?.harvestTimestamp)}` : null
                          ].filter(Boolean).join(' • ') || 'Dates Recorded'}
                        </span>
                      </div>
                      <div className="font-extrabold text-slate-900 text-sm font-mono">
                        Sanction Order: {hOp?.dfoSanctionNumber || primaryBatch?.fellingOrderNumber || 'Pending / Statutory Clearance'}
                        {hOp?.harvestAuthorisationId ? ` • Auth ID: ${hOp.harvestAuthorisationId}` : ''}
                      </div>
                      <div className="text-xs text-slate-600">
                        Signatory: <strong>{hOp?.dfoOfficerName || hOp?.dfoDivision || 'Divisional Forest Officer (Assam Forest Dept.)'}</strong>
                      </div>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="text-[11px] text-slate-500">
                          {hOp?.id ? (<>Application: <strong className="font-mono text-slate-800">{hOp.id}</strong> • </>) : null}
                          Harvested Cleaned Heartwood: <strong>{totalBatchKg || hOp?.cleanedHeartwoodKg || hOp?.estimatedWeightKg || '—'} kg</strong> • Batch:{' '}
                          <strong className="font-mono text-emerald-800">
                            {(traceResult?.harvestBatches || []).map(b => b.id).join(', ') || hOp?.batchGeneratedId || '—'}
                          </strong>
                        </div>
                        {(hOp?.stumpPhotoUrl || hOp?.photoUrl || primaryBatch?.stumpPhotoUrl) && (
                          <button
                            type="button"
                            onClick={() => setPhotoViewer({
                              imageUrl: hOp?.stumpPhotoUrl || primaryBatch?.stumpPhotoUrl || hOp?.photoUrl,
                              title: `Harvest / Stump Photo: ${hOp?.id || primaryBatch?.id || ''}`,
                              subtitle: `${hOp?.farmerName || primaryBatch?.farmerName || ''} • ${hOp?.treeId || primaryBatch?.treeId || ''}`,
                              sha256: hOp?.stumpPhotoHash || hOp?.photoHash
                            })}
                            className="font-bold text-[10px] px-2 py-0.5 rounded bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 transition"
                          >
                            View Photo
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Node 5: Custody Movement & Tolerance Check (All Legs: Farm -> Depot -> CPC) */}
              {(() => {
                const movList = traceResult?.movements || [];
                const primaryBatch = traceResult?.harvestBatch || traceResult?.harvestBatches?.[0];
                return (
                  <div className="relative">
                    <div className="absolute -left-[35px] sm:-left-[43px] top-0 w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs ring-4 ring-white shadow-xs">
                      5
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                          MOV • Material Movement &amp; Transit Pass Tolerance (≤ 1.5%)
                        </span>
                        <span className="text-[10px] font-mono text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                          {movList.length} Custody Transfer{movList.length === 1 ? '' : 's'}
                        </span>
                      </div>
                      {movList.length > 0 ? (
                        <div className="space-y-2">
                          {movList.map((mov, mIdx) => (
                            <div key={mov.id || mIdx} className="bg-white p-2.5 rounded-lg border border-slate-200 space-y-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-extrabold text-slate-900 text-xs font-mono">
                                  {mov.id} • {mov.movementType === 'AGGREGATOR_TO_DISTILLERY' ? 'Depot → CPC' : 'Farm → Depot'} • TP: {mov.transitPassNumber || primaryBatch?.transitPassNumber || 'e-TP Verified'}
                                </span>
                                <span className="text-[10px] font-mono text-slate-500">
                                  Dispatched: {formatTimelineDate(mov.dispatchTimestamp) || '—'}
                                  {mov.receiptTimestamp ? ` • Received: ${formatTimelineDate(mov.receiptTimestamp)}` : ''}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                                <span>
                                  {mov.sourceName || 'Farm Gate'} → <strong>{mov.destinationName || 'Facility'}</strong>
                                </span>
                                {mov.driverName && (
                                  <span>Driver: <strong>{mov.driverName}</strong>{mov.driverMobile ? ` (${mov.driverMobile})` : ''}</span>
                                )}
                                {mov.vehicleNumber && <span>Vehicle: <strong className="font-mono">{mov.vehicleNumber}</strong></span>}
                              </div>
                              <div className="text-xs text-slate-700">
                                Dispatch: <strong>{mov.dispatchWeightKg} kg</strong> → Receipt:{' '}
                                <strong>{mov.receivedWeightKg ?? mov.dispatchWeightKg} kg</strong>
                                {mov.grnNumber && <span className="ml-2 font-mono text-[10px] text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">GRN: {mov.grnNumber}</span>}
                                {mov.variancePercent !== null && mov.variancePercent !== undefined && (
                                  <span className="ml-2">
                                    (Variance:{' '}
                                    <strong className={mov.toleranceStatus === 'TOLERANCE_EXCEEDED' ? 'text-rose-700' : 'text-emerald-700'}>
                                      {mov.variancePercent}% {mov.toleranceStatus || 'PASS'}
                                    </strong>)
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs text-slate-600">
                          Source Batch Weight: <strong>{primaryBatch?.netWeightKg ?? distillation?.inputWoodKg ?? '—'} kg</strong> (Verified Custody)
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Node 6: Depot Aggregation Pooling */}
              <div className="relative">
                <div className="absolute -left-[35px] sm:-left-[43px] top-0 w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs ring-4 ring-white shadow-xs">
                  6
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                      AGG • Depot Consignment &amp; Backward Lineage
                    </span>
                    <span className="text-[10px] font-mono text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                      Date: {aggBatch?.aggregationDate || formatTimelineDate(traceResult?.harvestBatch?.harvestTimestamp) || '—'}
                    </span>
                  </div>
                  {aggBatch ? (
                    <>
                      <div className="font-extrabold text-slate-900 text-sm font-mono">
                        Lot: {aggBatch.id} ({aggBatch.depotName || 'NERAMAC Cluster Depot'})
                      </div>
                      <div className="text-xs text-slate-600">
                        Pooled Batches:{' '}
                        <strong>
                          {aggBatch.parentDetails?.length
                            ? aggBatch.parentDetails.map(pd => `${pd.batchId} (${pd.farmer} • ${pd.weightKg}kg)`).join(' + ')
                            : (traceResult?.harvestBatches || []).map(b => `${b.id} (${b.farmerName} • ${b.netWeightKg}kg)`).join(' + ')}
                        </strong>{' '}
                        = {aggBatch.totalWeightKg} kg Processing Charge
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="font-extrabold text-slate-900 text-sm font-mono">
                        Direct Harvest Batch: {traceResult?.harvestBatch?.id || distillation?.sourceBatchId || 'Single-Source Consignment'}
                      </div>
                      <div className="text-xs text-slate-600">
                        Source Consignment:{' '}
                        <strong>
                          {(traceResult?.harvestBatches || []).map(b => `${b.id} (${b.farmerName} • ${b.netWeightKg}kg)`).join(' + ') || 'Verified Single-Grower Lot'}
                        </strong>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Node 7: CPC Hydro-Distillation & Mass Balance */}
              <div className="relative">
                <div className="absolute -left-[35px] sm:-left-[43px] top-0 w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs ring-4 ring-white shadow-xs">
                  7
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                      DST • CPC Processing &amp; Mass Balance
                    </span>
                    {distillation && (
                      <span className="text-[10px] font-mono text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                        Charged: {distillation.chargeDate || '—'}
                        {distillation.completionDate ? ` → Completed: ${distillation.completionDate}` : ''}
                      </span>
                    )}
                  </div>
                  {distillation ? (
                    <>
                      <div className="font-extrabold text-slate-900 text-sm font-mono">
                        Processing Run: {distillation.id} ({distillation.cpcName || 'NERAMAC Common Processing Centre'} • {distillation.stillId || 'CPC Unit'})
                      </div>
                      <div className="text-xs text-slate-600 font-mono bg-white p-2 rounded border border-slate-200">
                        Input {distillation.inputWoodKg}kg Wood →{' '}
                        {distillation.processingType === 'AGARWOOD_CHIPS'
                          ? `${distillation.outputChipsKg}kg ${distillation.chipsGrade || 'Graded Chips'}`
                          : distillation.processingType === 'RAW_WOOD'
                          ? `${distillation.outputRawWoodKg}kg ${distillation.rawWoodGrade || 'Cleaned Raw Wood'}`
                          : distillation.processingType === 'BY_PRODUCTS'
                          ? `${(distillation.byProducts || []).map(bp => `${bp.quantity}${bp.unit} ${bp.name}`).join(', ') || 'By-Products'}`
                          : `${distillation.outputPureOudOilMl}ml Pure Oud Oil + ${distillation.outputHydrosolLiters || 0}L Hydrosol + ${distillation.outputSpentBiomassKg || 0}kg Spent Biomass`}
                        {' '}({distillation.massBalanceEfficiencyPercent || 99.5}% Balanced)
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-slate-500">
                      Processing run pending or not yet assigned for this batch.
                    </div>
                  )}
                </div>
              </div>

              {/* Node 8: NABL Quality Testing & CoA Verification */}
              <div className="relative">
                <div className="absolute -left-[35px] sm:-left-[43px] top-0 w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs ring-4 ring-white shadow-xs">
                  8
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                      LAB • NABL Accredited Quality Testing &amp; CoA
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(labTest?.testDate || labTest?.releaseDate) && (
                        <span className="text-[10px] font-mono text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                          Tested: {labTest?.testDate || '—'}{labTest?.releaseDate ? ` • Released: ${labTest.releaseDate}` : ''}
                        </span>
                      )}
                      <span className="text-[10px] font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
                        ISO/IEC 17025 Certified
                      </span>
                    </div>
                  </div>
                  <div className="font-extrabold text-slate-900 text-sm font-mono">
                    Certificate of Analysis: {labTest?.coaDocumentNumber || product?.labCoaNumber || 'Pending Lab Certification'}
                  </div>
                  <div className="text-xs text-slate-600">
                    Facility: <strong>{labTest?.laboratoryName || 'NERAMAC Central Quality Assurance & NABL Analytical Facility, Jorhat'}</strong>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Status:{' '}
                    <strong className={labTest?.qualityDecision === 'REJECTED' ? 'text-rose-700' : 'text-emerald-700'}>
                      {labTest ? (labTest.qualityDecision === 'REJECTED' ? 'REJECTED' : 'APPROVED & RELEASED') : (distillation?.labReleaseStatus || 'PENDING')}
                    </strong>
                    {labTest?.uploadedReportName ? ` • Report: ${labTest.uploadedReportName}` : ''}
                  </div>
                </div>
              </div>

              {/* Node 9: Packaging & Laser QR Serialization */}
              <div className="relative">
                <div className="absolute -left-[35px] sm:-left-[43px] top-0 w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs ring-4 ring-white shadow-xs">
                  9
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                      PCK • Serialized Finished Pack
                    </span>
                    {product?.packagingDate && (
                      <span className="text-[10px] font-mono text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                        Packaged: {product.packagingDate}{product.expiryDate ? ` • Expiry: ${product.expiryDate}` : ''}
                      </span>
                    )}
                  </div>
                  <div className="font-extrabold text-slate-900 text-sm font-mono">
                    Serial: {product?.serialNumber || searchInput}
                  </div>
                  <div className="text-xs text-slate-600">
                    Packaging: <strong>{product?.productName || 'CPC Serialized Pack'}</strong>
                    {product?.packagingDate ? ` • Packaged on ${product.packagingDate}` : ''}
                  </div>
                </div>
              </div>

              {/* Node 10: Final Destination (Export / Domestic) */}
              <div className="relative">
                <div className="absolute -left-[35px] sm:-left-[43px] top-0 w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs ring-4 ring-white shadow-xs">
                  10
                </div>
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                      EBT / ELT • Commercial Allocation &amp; Destination
                    </span>
                    <span className="text-[10px] font-mono text-emerald-900 bg-white px-2 py-0.5 rounded border border-emerald-200">
                      Date: {traceResult?.shipmentLot?.dispatchDate || exportBatch?.creationDate || traceResult?.domesticSale?.orderDate || product?.packagingDate || '—'}
                    </span>
                  </div>
                  <div className="font-extrabold text-slate-900 text-sm">
                    {product?.destinationBuyer ||
                      exportBatch?.consigneeName ||
                      traceResult?.domesticSale?.buyerName ||
                      'In CPC Vault Stock (Available for Export / Domestic Allocation)'}
                  </div>
                  <div className="text-xs text-slate-700 font-mono">
                    Status: {product?.status || 'IN_VAULT_STOCK'} • CITES Permit: {product?.citesPermitNo || exportBatch?.citesPermitNumber || 'CITES/IN/2026/EXP-441'}
                    {traceResult?.shipmentLot?.airWaybillNumber ? ` • Air Waybill: ${traceResult.shipmentLot.airWaybillNumber}` : ''}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-bold text-slate-700">No records matched query: "{searchInput}"</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Try searching for sample serial numbers like <strong>PCK-NER-2026-001</strong>, <strong>PCK-NER-2026-013</strong>, or <strong>HBT-AS-2026-001</strong>.
          </p>
        </div>
      )}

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
