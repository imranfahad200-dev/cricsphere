import React, { useState } from 'react';
import { TournamentTeam, CricketBoard, UserAccount } from '../types';
import { boardService } from '../services/boardService';
import { isAppAdmin } from '../utils/rbac';
import { buildGoogleMapsUrl, isHttpUrl, isValidLatLng, parseLatLngFromInput } from '../utils/locationUtils';
import { X, Users, Shield, MapPin, Phone, CheckCircle2, UserCheck, Navigation, ExternalLink, Loader2 } from 'lucide-react';

interface RegisterBoardTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  board: CricketBoard;
  user: UserAccount | null;
  onTeamRegistered: (team: TournamentTeam) => void;
  initialData?: TournamentTeam;
}

export const RegisterBoardTeamModal: React.FC<RegisterBoardTeamModalProps> = ({
  isOpen,
  onClose,
  board,
  user,
  onTeamRegistered,
  initialData,
}) => {
  const [clubName, setClubName] = useState(initialData?.name || initialData?.clubName || '');
  const [captainName, setCaptainName] = useState(initialData?.captainName || '');
  const [captainMobile, setCaptainMobile] = useState(
    initialData?.captainMobile || initialData?.contactNumber || ''
  );
  const [location, setLocation] = useState(
    initialData?.location || `${board.city}${board.region ? `, ${board.region}` : ''}`
  );
  const [locationMapUrl, setLocationMapUrl] = useState(initialData?.locationMapUrl || '');
  const [locationLat, setLocationLat] = useState<number | undefined>(initialData?.locationLat);
  const [locationLng, setLocationLng] = useState<number | undefined>(initialData?.locationLng);
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('GPS is not supported on this device/browser.');
      return;
    }
    setLocatingGps(true);
    setGpsStatus(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setLocationLat(lat);
        setLocationLng(lng);
        setLocationMapUrl(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`);
        setGpsStatus(`Exact GPS captured: ${lat.toFixed(5)}, ${lng.toFixed(5)}`);
        setLocatingGps(false);
      },
      (err) => {
        setGpsStatus(err.message || 'Unable to fetch GPS location. Allow location permission.');
        setLocatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleMapLinkChange = (value: string) => {
    setLocationMapUrl(value);
    const parsed = parseLatLngFromInput(value);
    if (parsed) {
      setLocationLat(parsed.lat);
      setLocationLng(parsed.lng);
      setGpsStatus(`Pin coordinates detected: ${parsed.lat.toFixed(5)}, ${parsed.lng.toFixed(5)}`);
    } else if (!value.trim()) {
      setLocationLat(undefined);
      setLocationLng(undefined);
      setGpsStatus(null);
    } else {
      setGpsStatus(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanClub = clubName.trim();
    const cleanCaptain = captainName.trim();
    const cleanMobile = captainMobile.trim();
    const cleanLocation = location.trim();

    if (!cleanClub) {
      setError('Club Name is required.');
      return;
    }
    if (!cleanCaptain) {
      setError('Captain Name is required.');
      return;
    }
    if (!cleanMobile) {
      setError('Captain Mobile Number is required.');
      return;
    }
    if (!cleanLocation) {
      setError('Club Location is required.');
      return;
    }

    if (!boardService.getUserBoardPermissions(board.id, user).canManageTeams) {
      setError('Your board role does not have permission to register or update board teams.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    let resolvedUrl = locationMapUrl.trim();
    let resolvedLat = isValidLatLng(locationLat, locationLng) ? locationLat : undefined;
    let resolvedLng = isValidLatLng(locationLat, locationLng) ? locationLng : undefined;

    if (resolvedLat === undefined || resolvedLng === undefined) {
      const parsed = parseLatLngFromInput(resolvedUrl) || parseLatLngFromInput(cleanLocation);
      if (parsed) {
        resolvedLat = parsed.lat;
        resolvedLng = parsed.lng;
      }
    }
    if (!resolvedUrl && isHttpUrl(cleanLocation)) {
      resolvedUrl = cleanLocation;
    }
    const finalMapUrl =
      buildGoogleMapsUrl(resolvedUrl || undefined, resolvedLat, resolvedLng) || undefined;

    const shortCode = cleanClub
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .substring(0, 4)
      .toUpperCase() || cleanClub.substring(0, 4).toUpperCase();

    try {
      if (initialData) {
        const updated = boardService.updateTeam(
          initialData.id,
          {
            name: cleanClub,
            clubName: cleanClub,
            shortName: initialData.shortName || shortCode,
            captainName: cleanCaptain,
            captainMobile: cleanMobile,
            contactNumber: cleanMobile,
            location: cleanLocation,
            locationMapUrl: finalMapUrl,
            locationLat: resolvedLat,
            locationLng: resolvedLng,
            managerName: undefined,
            coachName: undefined,
          },
          user
        );
        onTeamRegistered(updated);
      } else {
        const registered = boardService.registerTeamToBoard(
          board.id,
          {
            name: cleanClub,
            clubName: cleanClub,
            shortName: shortCode,
            captainName: cleanCaptain,
            captainMobile: cleanMobile,
            contactNumber: cleanMobile,
            location: cleanLocation,
            locationMapUrl: finalMapUrl,
            locationLat: resolvedLat,
            locationLng: resolvedLng,
            registrationNumber: `TM-REG-${Math.floor(100 + Math.random() * 900)}`,
            registrationDate: new Date().toISOString().split('T')[0],
            status: 'ACTIVE',
          },
          user
        );
        onTeamRegistered(registered);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to register club.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const previewMapUrl =
    buildGoogleMapsUrl(locationMapUrl.trim() || undefined, locationLat, locationLng) || null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl my-auto">
        {/* Header */}
        <div className="bg-slate-950/80 p-5 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-white truncate">
                {initialData ? 'Update Registered Club' : 'Register Club to Board'}
              </h3>
              <p className="text-xs text-emerald-400 truncate">{board.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[38px] min-h-[38px] rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form (App Admin & Authorized Executive Officials) */}
        {!boardService.getUserBoardPermissions(board.id, user).canManageTeams ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
              <Shield className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-white">Authorized Role Required</h4>
              <p className="text-xs text-slate-400">
                Only App Administrators or authorized officials (e.g. General Secretary, President) can register or update board teams.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl text-sm font-bold text-slate-200 bg-slate-800 hover:bg-slate-700"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold">
                {error}
              </div>
            )}

            {/* Club Name */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 mb-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-400" />
                <span>Club Name <span className="text-rose-400">*</span></span>
              </label>
              <input
                type="text"
                required
                value={clubName}
                onChange={(e) => setClubName(e.target.value)}
                placeholder="e.g. Ghafoor Cricket Club"
                className="w-full min-h-[42px] px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
              />
            </div>

            {/* Captain Name */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 mb-1.5">
                <UserCheck className="w-3.5 h-3.5 text-cyan-400" />
                <span>Captain Name <span className="text-rose-400">*</span></span>
              </label>
              <input
                type="text"
                required
                value={captainName}
                onChange={(e) => setCaptainName(e.target.value)}
                placeholder="e.g. Imran Fahad"
                className="w-full min-h-[42px] px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
              />
            </div>

            {/* Captain Mobile Number */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 mb-1.5">
                <Phone className="w-3.5 h-3.5 text-amber-400" />
                <span>Captain Mobile Number <span className="text-rose-400">*</span></span>
              </label>
              <input
                type="tel"
                required
                value={captainMobile}
                onChange={(e) => setCaptainMobile(e.target.value)}
                placeholder="e.g. 0300 1234567"
                className="w-full min-h-[42px] px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white font-mono placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
              />
            </div>

            {/* Club Location / Area */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 mb-1.5">
                <MapPin className="w-3.5 h-3.5 text-sky-400" />
                <span>Club Location / City <span className="text-rose-400">*</span></span>
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Mailsi, Vehari"
                className="w-full min-h-[42px] px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
              />
            </div>

            {/* Optional Exact Club Ground / Map Pin */}
            <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5 text-emerald-400" />
                  Exact Ground Pin <span className="text-slate-500 font-normal">(Optional)</span>
                </span>
                <button
                  type="button"
                  onClick={handleUseCurrentGps}
                  disabled={locatingGps}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold flex items-center gap-1 transition disabled:opacity-60"
                >
                  {locatingGps ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Navigation className="w-3 h-3" />
                  )}
                  <span>{locatingGps ? 'Locating...' : 'Use GPS'}</span>
                </button>
              </div>
              <input
                type="text"
                value={locationMapUrl}
                onChange={(e) => handleMapLinkChange(e.target.value)}
                placeholder="Paste Google Maps / WhatsApp link or lat, lng"
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700/80 rounded-lg text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
              />
              {gpsStatus && (
                <p className="text-[11px] text-emerald-300/90 leading-snug">{gpsStatus}</p>
              )}
              {isValidLatLng(locationLat, locationLng) && !gpsStatus && (
                <p className="text-[11px] text-emerald-300/90">
                  Saved GPS: {locationLat!.toFixed(5)}, {locationLng!.toFixed(5)}
                </p>
              )}
              {previewMapUrl && (
                <a
                  href={previewMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 hover:text-cyan-200"
                >
                  <span>Preview in Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* Actions */}
            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="min-h-[40px] px-5 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 flex items-center gap-2 transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{initialData ? 'Update Club' : 'Register Club'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

