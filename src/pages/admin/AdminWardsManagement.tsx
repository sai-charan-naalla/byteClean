import React from 'react';
import { Layers, MapPin, Building, ShieldCheck } from 'lucide-react';
import { DEFAULT_WARDS } from '../../services/staffService';

export const AdminWardsManagement: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
        <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
          <Layers className="w-5 h-5 text-emerald-700" />
          Municipal Wards & Sanitation Zones
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Standard jurisdictional boundaries configured for automatic complaint dispatch and route mapping
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {DEFAULT_WARDS.map((ward) => (
          <div
            key={ward.id}
            className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs hover:border-emerald-300 transition-all space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
                {ward.code}
              </span>
              <span className="text-xs font-semibold text-gray-500">
                Zone: <strong className="text-gray-800">{ward.zone}</strong>
              </span>
            </div>

            <div>
              <h3 className="text-sm font-bold text-gray-900">{ward.name}</h3>
              <p className="text-xs text-gray-500 mt-1">{ward.description}</p>
            </div>

            <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500 font-mono">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                {ward.lat.toFixed(4)}° N, {ward.lng.toFixed(4)}° E
              </span>
              <span className="text-emerald-700 font-semibold">Active Dispatch</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
