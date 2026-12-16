import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useEnterprise } from '../../context/EnterpriseContext';
import { USER_ROLES } from '../../data/mockEnterpriseData';
import { ChevronDown, Sparkles, Building2, LogOut, Menu, Database, Trash2 } from 'lucide-react';
import FacilityRegistryModal from '../common/FacilityRegistryModal';

export default function EnterpriseNavbar({ activeModule, onSelectModule, onToggleSidebar }) {
  const {
    activeRole,
    logout,
    resetToInitialData,
    clearAllData,
    farmers,
    harvestBatches,
    finishedProducts
  } = useEnterprise();
  const navigate = useNavigate();
  const [showFacilitiesModal, setShowFacilitiesModal] = useState(false);
  const [dbMenuOpen, setDbMenuOpen] = useState(false);
  const dbMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dbMenuRef.current && !dbMenuRef.current.contains(e.target)) {
        setDbMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentRole = USER_ROLES.find(r => r.id === activeRole) || USER_ROLES[1];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Mobile Menu + Brand Identity & Active Perspective */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition flex-shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => {
              if (onSelectModule) onSelectModule('HOME');
              navigate({ to: '/overview' });
            }}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-emerald-800 to-emerald-600 text-white flex items-center justify-center font-black text-sm sm:text-base shadow-sm ring-2 ring-emerald-500/20 hover:scale-105 transition flex-shrink-0"
            title="Open Supply Chain Overview"
          >
            N
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                onClick={() => {
                  if (onSelectModule) onSelectModule('HOME');
                  navigate({ to: '/overview' });
                }}
                className="text-xs sm:text-sm font-extrabold text-slate-900 tracking-tight hover:text-emerald-700 transition text-left truncate"
              >
                NERAMAC ASCTS
              </button>
              <button
                onClick={() => {
                  if (onSelectModule) onSelectModule('HOME');
                  navigate({ to: '/overview' });
                }}
                className={`hidden sm:inline-flex text-[10px] font-bold px-2 py-0.5 rounded transition ${
                  activeModule === 'HOME'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                }`}
              >
                Overview
              </button>
              <span className="hidden md:inline-block text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                Assam & Tripura Clusters
              </span>
            </div>
            <p className="text-[11px] text-slate-500 hidden md:block truncate">
              Agarwood Traceability & Supply Chain Management System
            </p>
          </div>
        </div>

        {/* Right: Controls, Offline Sync, Role Switcher */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          {/* Facilities Master Registry Pill */}
          <button
            type="button"
            onClick={() => setShowFacilitiesModal(true)}
            title="View Geo-Referenced Master Facility Registry"
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition border border-slate-200 shadow-2xs"
          >
            <Building2 className="w-3.5 h-3.5 text-teal-700" />
            <span>Facilities</span>
          </button>

          {/* Database Controls Dropdown (NERAMAC_ADMIN only) */}
          {activeRole === 'NERAMAC_ADMIN' && (
            <div className="relative" ref={dbMenuRef}>
              <button
                type="button"
                onClick={() => setDbMenuOpen(prev => !prev)}
                title="Manage NERAMAC Database & Demo Data"
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition border border-slate-200 shadow-2xs"
              >
                <Database className="w-3.5 h-3.5 text-emerald-700" />
                <span className="hidden sm:inline">DB Data</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              </button>

              {dbMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-64 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-2 space-y-1.5">
                  <div className="px-2.5 py-1.5 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      NERAMAC Database Records
                    </div>
                    <div className="text-[11px] font-mono font-bold text-slate-800 mt-0.5">
                      {farmers.length} Farmers • {harvestBatches.length} Batches • {finishedProducts.length} Packs
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setDbMenuOpen(false);
                      if (window.confirm('Load the complete sample demo dataset into the NERAMAC database? Current records will be replaced.')) {
                        resetToInitialData();
                      }
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-emerald-50 text-emerald-900 transition flex items-start gap-2"
                  >
                    <Sparkles className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-extrabold">Fill Demo Data</div>
                      <div className="text-[10px] text-slate-500">Populate sample farmers, trees, batches &amp; QR packs</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDbMenuOpen(false);
                      if (window.confirm('Remove ALL operational records from the NERAMAC database? Only the NERAMAC database is affected.')) {
                        clearAllData();
                      }
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-rose-50 text-rose-800 transition flex items-start gap-2"
                  >
                    <Trash2 className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-extrabold">Clear All DB Data</div>
                      <div className="text-[10px] text-rose-600/90">Empty all NERAMAC records to start with a blank DB</div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Signed-in Role Indicator (Read-Only) */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 shadow-xs">
            <div className="w-2 h-2 rounded-full bg-emerald-600" />
            <div className="text-left hidden sm:block">
              <span className="text-[9px] uppercase tracking-wider text-slate-400 block -mb-0.5">Role</span>
              <span className="text-slate-900 font-extrabold">{currentRole.name}</span>
            </div>
          </div>

          {/* Sign Out / Exit to Login Page */}
          <button
            onClick={() => {
              logout();
              navigate({ to: '/' });
            }}
            title="Sign out and return to the login portal"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition shadow-xs"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-600" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>

      {/* Master Facility Registry Modal */}
      <FacilityRegistryModal 
        isOpen={showFacilitiesModal} 
        onClose={() => setShowFacilitiesModal(false)} 
      />
    </header>
  );
}
