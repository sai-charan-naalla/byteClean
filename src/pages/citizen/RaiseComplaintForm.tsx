import React, { useState } from 'react';
import {
  MapPin,
  Send,
  AlertCircle,
  Loader2,
  FileText,
  Building,
  Navigation,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ComplaintCategory, EvidenceFile } from '../../types';
import { createComplaint } from '../../services/complaintService';
import { DEFAULT_WARDS } from '../../services/staffService';
import { EvidenceUploader } from '../../components/EvidenceUploader';
import { GoogleMapLocationPicker, LocationPickerValue } from '../../components/maps/GoogleMapLocationPicker';
import { DEFAULT_MUNICIPAL_CENTER } from '../../services/mapsConfig';

interface RaiseComplaintFormProps {
  onSuccess: (complaintId: string) => void;
  onCancel?: () => void;
}

const CATEGORIES: ComplaintCategory[] = [
  'Garbage Dump',
  'Overflowing Dustbin',
  'Waste Collection Not Done',
  'Roadside Garbage',
  'Plastic Waste',
  'Drainage/Waste Issue',
  'Others',
];

export const RaiseComplaintForm: React.FC<RaiseComplaintFormProps> = ({
  onSuccess,
  onCancel,
}) => {
  const { profile, user } = useAuth();

  const [category, setCategory] = useState<ComplaintCategory>('Garbage Dump');
  const [otherIssue, setOtherIssue] = useState('');
  const [description, setDescription] = useState('');
  const [selectedWard, setSelectedWard] = useState<string>(DEFAULT_WARDS[0].name);
  const [address, setAddress] = useState('');
  const [placeId, setPlaceId] = useState<string | undefined>(undefined);
  const [latitude, setLatitude] = useState<number>(DEFAULT_MUNICIPAL_CENTER.lat);
  const [longitude, setLongitude] = useState<number>(DEFAULT_MUNICIPAL_CENTER.lng);
  const [evidenceFiles, setEvidenceFiles] = useState<EvidenceFile[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Administrative ward change does NOT overwrite real geocoded street address
  const handleWardChange = (wardName: string) => {
    setSelectedWard(wardName);
  };

  const handleLocationPickerChange = (val: LocationPickerValue) => {
    setLatitude(val.latitude);
    setLongitude(val.longitude);
    setAddress(val.address);
    setPlaceId(val.placeId);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if ((category === 'Others' || category === 'Other') && !otherIssue.trim()) {
      setErrorMessage('Please specify the issue.');
      return;
    }

    if (!description.trim()) {
      setErrorMessage('Please describe the garbage or sanitation grievance.');
      return;
    }
    if (!address.trim()) {
      setErrorMessage('Please provide or select a location from Google Maps.');
      return;
    }

    setSubmitting(true);
    try {
      const isOthers = category === 'Others' || category === 'Other';
      const created = await createComplaint({
        citizenId: profile?.uid || user?.uid || 'anonymous',
        citizenName: profile?.name || 'Citizen',
        citizenPhone: profile?.phone || '',
        citizenEmail: profile?.email || user?.email || '',
        category: isOthers ? 'Others' : category,
        otherIssue: isOthers ? otherIssue.trim() : undefined,
        description: description.trim(),
        address: address.trim(),
        placeId,
        ward: selectedWard,
        latitude,
        longitude,
        citizenEvidence: evidenceFiles,
      });

      onSuccess(created.complaintId);
    } catch (err: any) {
      console.warn('Complaint submission note:', err);
      setErrorMessage(err.message || 'Failed to lodge complaint. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-5 sm:p-7 max-w-4xl mx-auto">
      <div className="border-b border-gray-100 pb-4 mb-6">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
            +
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">Raise Sanitation Complaint</h2>
            <p className="text-xs text-gray-500">
              Select incident location on Google Maps and submit photographic proof for municipal dispatch
            </p>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="mb-6 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Category & Ward */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="select-complaint-category"
              className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5"
            >
              Complaint Category *
            </label>
            <select
              id="select-complaint-category"
              value={category}
              onChange={(e) => {
                const val = e.target.value as ComplaintCategory;
                setCategory(val);
                if (val !== 'Others' && val !== 'Other') {
                  setOtherIssue('');
                }
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none bg-white font-medium text-gray-800"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {(category === 'Others' || category === 'Other') && (
              <div className="mt-3">
                <label
                  htmlFor="input-specify-issue"
                  className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5"
                >
                  Please Specify the Issue
                </label>
                <input
                  type="text"
                  id="input-specify-issue"
                  value={otherIssue}
                  onChange={(e) => setOtherIssue(e.target.value)}
                  placeholder="Enter your issue here..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none bg-white font-medium text-gray-800"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
              Administrative Municipal Ward / Zone *
            </label>
            <select
              id="select-complaint-ward"
              value={selectedWard}
              onChange={(e) => handleWardChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none bg-white font-medium text-gray-800"
            >
              {DEFAULT_WARDS.map((w) => (
                <option key={w.id} value={w.name}>
                  {w.code}: {w.name} ({w.zone} Zone)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
            Complaint Description *
          </label>
          <textarea
            id="textarea-complaint-description"
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Garbage has not been cleared for 3 days and waste is overflowing across the sidewalk near the corner market..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none leading-relaxed"
          />
        </div>

        {/* Real Google Maps Location Picker */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-700" />
              <span>Google Maps Incident Location *</span>
            </label>
            <span className="text-[11px] text-gray-500">
              Search place, use GPS, or click on map
            </span>
          </div>

          <GoogleMapLocationPicker
            latitude={latitude}
            longitude={longitude}
            address={address}
            placeId={placeId}
            onChange={handleLocationPickerChange}
            heightClass="h-72"
            disabled={submitting}
          />
        </div>

        {/* Evidence Photo Upload */}
        <div className="pt-2 border-t border-gray-100">
          <EvidenceUploader
            label="Upload Garbage Photo / Document Evidence"
            helperText="Photographic proof speeds up field sanitation worker dispatch"
            files={evidenceFiles}
            onChange={setEvidenceFiles}
            storageBasePath={`evidence/citizens/${profile?.uid || 'anon'}`}
            uploadedBy={profile?.name || 'Citizen'}
            disabled={submitting}
          />
        </div>

        {/* Form Actions */}
        <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 rounded-xl border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition"
            >
              Cancel
            </button>
          )}

          <button
            id="btn-submit-complaint"
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs transition disabled:opacity-50 flex items-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Lodging Complaint to Ward Team...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Submit Complaint</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
