import React from 'react';
import Modal from './Modal';
import { Download, ShieldCheck, Camera } from 'lucide-react';

export default function PhotoViewerModal({
  isOpen,
  onClose,
  imageUrl,
  title = 'Captured Field Photograph',
  subtitle = '',
  sha256 = ''
}) {
  if (!isOpen || !imageUrl) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-3">
        <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 flex items-center justify-center">
          <img
            src={imageUrl}
            alt={title}
            className="w-full max-h-[68vh] object-contain"
          />
          {sha256 && (
            <div className="absolute top-2.5 right-2.5 bg-emerald-700/95 text-white text-[10px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 shadow">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>SHA-256 Sealed</span>
            </div>
          )}
        </div>

        {sha256 && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 text-[11px] font-mono text-emerald-900 break-all">
            <span className="font-bold">SHA-256: </span>
            {sha256}
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <Camera className="w-3.5 h-3.5 text-emerald-700" />
            <span>Forensic Field / KYC Image Preview</span>
          </span>
          <a
            href={imageUrl}
            download={`${(title || 'photo').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Image</span>
          </a>
        </div>
      </div>
    </Modal>
  );
}
