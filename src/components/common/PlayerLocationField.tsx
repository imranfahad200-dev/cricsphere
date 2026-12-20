import React, { useState } from 'react';
import { MapPin, Navigation, ExternalLink, Loader2, CheckCircle2, X } from 'lucide-react';
import { buildGoogleMapsUrl, isHttpUrl, parseLatLngFromInput } from '../../utils/locationUtils';

export interface PlayerLocationValue {
  homeLocationLabel: string;
  homeLocationMapUrl: string;
  homeLat?: number;
  homeLng?: number;
}

interface PlayerLocationFieldProps {
  value: PlayerLocationValue;
  onChange: (next: PlayerLocationValue) => void;
  required?: boolean;
  defaultCity?: string;
}

export const PlayerLocationField: React.FC<PlayerLocationFieldProps> = ({
  value,
  onChange,
  required = true,
  defaultCity,
}) => {
  const [isLocating, setIsLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const previewUrl = buildGoogleMapsUrl(
    value.homeLocationMapUrl || value.homeLocationLabel,
    value.homeLat,
    value.homeLng
  );

  const handleLabelChange = (raw: string) => {
    setGeoError(null);
    const trimmed = raw.trim();
    if (isHttpUrl(trimmed) && !value.homeLocationMapUrl.trim()) {
      const coords = parseLatLngFromInput(trimmed);
      onChange({
        homeLocationLabel: value.homeLocationLabel && !isHttpUrl(value.homeLocationLabel) ? value.homeLocationLabel : '',
        homeLocationMapUrl: trimmed,
        homeLat: coords?.lat,
        homeLng: coords?.lng,
      });
      return;
    }

    const coords = parseLatLngFromInput(trimmed);
    onChange({
      ...value,
      homeLocationLabel: raw,
      ...(coords ? { homeLat: coords.lat, homeLng: coords.lng } : {}),
    });
  };

  const handleMapUrlChange = (raw: string) => {
    setGeoError(null);
    const coords = parseLatLngFromInput(raw);
    onChange({
      ...value,
      homeLocationMapUrl: raw,
      homeLat: coords?.lat ?? value.homeLat,
      homeLng: coords?.lng ?? value.homeLng,
    });
  };

  const handleUseCurrentLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('GPS location is not available on this device. Paste a WhatsApp / Google Maps link instead.');
      return;
    }

    setIsLocating(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const mapUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
        onChange({
          homeLocationLabel: value.homeLocationLabel.trim() || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
          homeLocationMapUrl: mapUrl,
          homeLat: lat,
          homeLng: lng,
        });
        setIsLocating(false);
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError('Location permission denied. Allow GPS or paste a WhatsApp / Google Maps link below.');
        } else {
          setGeoError('Unable to detect current GPS location. You can paste a WhatsApp / Google Maps link below.');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleClearPin = () => {
    onChange({
      homeLocationLabel: '',
      homeLocationMapUrl: '',
      homeLat: undefined,
      homeLng: undefined,
    });
    setGeoError(null);
  };

  return (
    <div className="p-3.5 rounded-2xl bg-slate-950 border border-emerald-500/30 space-y-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <label className="text-xs font-black text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>
            Home Location &amp; Map Pin {required && <span className="text-rose-400">*</span>}
          </span>
        </label>

        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={isLocating}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold transition active:scale-95 disabled:opacity-60"
        >
          {isLocating ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Detecting GPS...</span>
            </>
          ) : (
            <>
              <Navigation className="w-3 h-3" />
              <span>Use Current Location</span>
            </>
          )}
        </button>
      </div>

      {/* Area / Home Address */}
      <input
        type="text"
        value={value.homeLocationLabel}
        onChange={(e) => handleLabelChange(e.target.value)}
        placeholder={
          defaultCity
            ? `Home area / address (e.g. Model Town, ${defaultCity})`
            : 'Home area / street / city (e.g. Satellite Town, Rawalpindi)'
        }
        className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-750 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
      />

      {/* WhatsApp / Google Maps Share Link */}
      <div className="relative">
        <input
          type="text"
          value={value.homeLocationMapUrl}
          onChange={(e) => handleMapUrlChange(e.target.value)}
          placeholder="Paste WhatsApp / Google Maps location link (optional if address entered)"
          className="w-full pl-3.5 pr-9 py-2 bg-slate-900 border border-slate-750 rounded-xl text-xs text-cyan-200 placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
        />
        {(value.homeLocationMapUrl || value.homeLocationLabel) && (
          <button
            type="button"
            onClick={handleClearPin}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5"
            title="Clear location"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {geoError && (
        <p className="text-[11px] text-amber-300 font-medium">{geoError}</p>
      )}

      {/* Status + Direct Google Maps Verification Link */}
      <div className="flex items-center justify-between gap-2 flex-wrap text-[11px]">
        {value.homeLat !== undefined && value.homeLng !== undefined ? (
          <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>
              Exact GPS pin saved ({value.homeLat.toFixed(4)}, {value.homeLng.toFixed(4)})
            </span>
          </span>
        ) : (
          <span className="text-slate-400">
            Works like WhatsApp location share — opens directly in Google Maps on the club page.
          </span>
        )}

        {previewUrl && (
          <a
            href={previewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 font-bold transition shrink-0"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Open in Google Maps</span>
          </a>
        )}
      </div>
    </div>
  );
};
