import React, { useState } from 'react';
import { useEnterprise } from '../../context/EnterpriseContext';
import { ROLE_CREDENTIALS } from '../../data/mockEnterpriseData';
import {
  ShieldCheck,
  Lock,
  User,
  ArrowRight,
  Eye,
  EyeOff,
  MapPin,
  FlaskConical,
  FileBadge2,
  QrCode,
  Compass,
  ChevronDown,
  CheckCircle2
} from 'lucide-react';

export default function LoginPage({ onNavigate }) {
  const { login, farmers } = useEnterprise();

  const stakeholderOptions = React.useMemo(() => {
    const nonFarmerRoles = ROLE_CREDENTIALS.filter(r => r.role !== 'FARMER').map(r => ({
      ...r,
      optionKey: r.role
    }));
    const uniqueFarmers = Array.from(
      new Map((farmers || []).filter(f => f?.id).map(f => [f.id, f])).values()
    );
    const farmerRoles = uniqueFarmers.map(f => ({
      role: 'FARMER',
      optionKey: `FARMER:${f.id}`,
      farmerId: f.id,
      farmerName: f.name,
      roleName: `Farmer: ${f.name} (${f.id})`,
      badge: f.cluster || f.district || 'Grower',
      username: `farmer.${String(f.id).toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      password: 'Farmer@2026',
      defaultRoute: '/dashboard'
    }));
    return [...nonFarmerRoles, ...farmerRoles];
  }, [farmers]);

  const [selectedRoleKey, setSelectedRoleKey] = useState('NERAMAC_ADMIN');
  const [username, setUsername] = useState('admin.neramac');
  const [password, setPassword] = useState('Admin@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSelectRole = (cred) => {
    setSelectedRoleKey(cred.optionKey);
    setUsername(cred.username);
    setPassword(cred.password);
  };

  const currentRoleConfig =
    stakeholderOptions.find((r) => r.optionKey === selectedRoleKey) || stakeholderOptions[0];

  const handleSubmit = (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    setTimeout(() => {
      const matched =
        stakeholderOptions.find(
          (r) => r.username.toLowerCase() === username.trim().toLowerCase()
        ) || currentRoleConfig;

      const cred = login(matched.role, {
        username,
        password,
        farmerId: matched.farmerId,
        farmerName: matched.farmerName
      });
      setIsSubmitting(false);

      if (onNavigate) {
        onNavigate(cred.defaultRoute || '/dashboard');
      }
    }, 350);
  };

  const handleQuickPublicVerify = () => {
    login('BUYER_PUBLIC');
    if (onNavigate) {
      onNavigate('/traceability');
    }
  };

  const PILLARS = [
    {
      icon: MapPin,
      title: 'Geo-Referenced Origin',
      desc: 'Dag/Patta revenue verification, POLOGEN block boundaries, and tree-level QR tagging.'
    },
    {
      icon: FileBadge2,
      title: 'Statutory Forest Control',
      desc: 'DFO felling sanctions, 7-year maturity checks, and Form II e-Transit Passes.'
    },
    {
      icon: FlaskConical,
      title: 'Mass Balance & Lab QA',
      desc: 'Depot weighment reconciliation (±1.5%), distillation yields, and GC-MS certification.'
    },
    {
      icon: QrCode,
      title: 'End-to-End Provenance',
      desc: 'Serialized flacon verification tracing finished oil back to its source grower.'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between selection:bg-emerald-600 selection:text-white font-sans">
      {/* Top Institutional Bar */}
      <header className="bg-white/95 backdrop-blur-xs border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-800 to-teal-700 text-white flex items-center justify-center font-black text-lg shadow-sm shrink-0">
              N
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                  NERAMAC ASCTS
                </span>
                <span className="hidden sm:inline-flex text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Official Portal
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate">
                North Eastern Regional Agricultural Marketing Corporation Ltd. • Ministry of DoNER
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('/overview')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition"
            >
              <Compass className="w-3.5 h-3.5 text-emerald-700" />
              <span>Supply Chain Overview</span>
            </button>
            <button
              type="button"
              onClick={handleQuickPublicVerify}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Verify Product QR</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="flex-1 flex items-center py-8 sm:py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
          {/* Left Panel: Institutional Showcase */}
          <section className="lg:col-span-7 bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 rounded-3xl p-7 sm:p-10 text-white shadow-xl relative overflow-hidden flex flex-col justify-between gap-8">
            {/* Subtle Decorative Pattern */}
            <div
              className="absolute inset-0 opacity-10 pointer-events-none"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 85% 15%, rgba(255,255,255,0.45) 0%, transparent 45%), radial-gradient(circle at 15% 85%, rgba(167,243,208,0.35) 0%, transparent 45%)'
              }}
            />

            <div className="relative z-10 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold tracking-wide text-emerald-100">
                <span className="w-2 h-2 rounded-full bg-emerald-300" />
                <span>Assam &amp; Tripura Agarwood Clusters</span>
              </div>

              <div className="space-y-3">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight text-white">
                  Agarwood Supply Chain &amp; Traceability System
                </h1>
                <p className="text-sm text-emerald-100 leading-relaxed max-w-xl">
                  An integrated digital chain-of-custody platform governing cultivated{' '}
                  <em className="italic text-white font-semibold">Aquilaria malaccensis</em> — from
                  geo-referenced homestead plots and statutory forest clearances to NABL-certified
                  distillation and CITES-compliant global trade.
                </p>
              </div>

              {/* 4 Core Governance Pillars */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                {PILLARS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs space-y-1.5"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4 text-emerald-200" />
                        </div>
                        <h3 className="text-xs font-extrabold text-white tracking-tight">
                          {item.title}
                        </h3>
                      </div>
                      <p className="text-[11px] text-emerald-100 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Assurance Strip */}
            <div className="relative z-10 pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-[11px] text-emerald-100 font-semibold">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-200" />
                  9 Stakeholder Workspaces
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-200" />
                  26-Step Statutory Workflow
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-200" />
                  CITES Appendix II Aligned
                </span>
              </div>
            </div>
          </section>

          {/* Right Panel: Sign-In Form */}
          <section className="lg:col-span-5 bg-white rounded-3xl shadow-xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-6">
              {/* Card Header */}
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Stakeholder Authentication</span>
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  Sign in to your workspace
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Select your designated stakeholder role and sign in with your portal credentials.
                </p>
              </div>

              {/* Stakeholder Role Selector */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="role-select"
                    className="text-xs font-bold text-slate-700"
                  >
                    Stakeholder Role
                  </label>
                  <span className="text-[11px] font-semibold text-emerald-700">
                    {stakeholderOptions.length} Authorized Roles
                  </span>
                </div>

                <div className="relative">
                  <select
                    id="role-select"
                    value={selectedRoleKey}
                    onChange={(e) => {
                      const cred = stakeholderOptions.find(
                        (r) => r.optionKey === e.target.value
                      );
                      if (cred) handleSelectRole(cred);
                    }}
                    className="w-full px-3.5 py-2.5 pr-10 text-xs font-bold text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 shadow-2xs transition appearance-none cursor-pointer"
                  >
                    {stakeholderOptions.map((cred) => (
                      <option
                        key={cred.optionKey}
                        value={cred.optionKey}
                        className="text-xs font-semibold text-slate-900"
                      >
                        {cred.roleName} — {cred.badge}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </div>

                {/* Selected Role Scope Summary */}
                <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-emerald-950">
                      {currentRoleConfig.roleName}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white text-emerald-800 border border-emerald-200 shrink-0">
                      {currentRoleConfig.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {currentRoleConfig.desc}
                  </p>
                </div>
              </div>

              {/* Credentials Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-username"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    Stakeholder ID / Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-username"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2.5 text-xs border border-slate-300 rounded-xl bg-white font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 shadow-2xs"
                      placeholder="Enter your stakeholder ID"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 text-xs border border-slate-300 rounded-xl bg-white font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 shadow-2xs"
                      placeholder="Enter your password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600 pt-0.5">
                  <label className="flex items-center gap-2 cursor-pointer font-medium select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5"
                    />
                    <span className="text-[11px]">Keep session active on this device</span>
                  </label>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Role-Based Access
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-xl text-xs font-extrabold shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 tracking-wide disabled:opacity-50 cursor-pointer"
                >
                  <span>
                    {isSubmitting
                      ? 'Verifying Credentials...'
                      : `Sign In as ${currentRoleConfig.roleName}`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>

            {/* Card Footer */}
            <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-500 font-medium">
                New to the supply chain workflow?
              </span>
              <button
                type="button"
                onClick={() => onNavigate && onNavigate('/overview')}
                className="font-bold text-emerald-700 hover:text-emerald-900 transition inline-flex items-center gap-1 cursor-pointer"
              >
                <span>View System Overview</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>
        </div>
      </main>

      {/* Institutional Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 text-slate-500 text-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <div>
            <span className="text-slate-700 font-semibold block text-[11px]">
              &copy; 2026 North Eastern Regional Agricultural Marketing Corporation Ltd. (NERAMAC)
            </span>
            <span className="text-slate-500 text-[10px]">
              A Government of India Enterprise • Ministry of Development of North Eastern Region
            </span>
          </div>

          <div className="flex items-center gap-3 text-slate-500 font-medium text-[10px]">
            <span>Assam Forest Regulation 1891</span>
            <span>•</span>
            <span>Assam Agarwood Policy 2020</span>
            <span>•</span>
            <span>CITES Appendix II</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
