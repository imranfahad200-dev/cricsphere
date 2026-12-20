import React, { useEffect, useState } from 'react';

interface PlayerAvatarProps {
  src?: string;
  name?: string;
  className?: string;
  textClassName?: string;
}

function getInitials(name?: string): string {
  const cleaned = (name || '').trim();
  if (!cleaned) return 'P';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  src,
  name,
  className = 'w-10 h-10 rounded-full',
  textClassName = 'text-xs',
}) => {
  const [hasError, setHasError] = useState(false);
  const trimmedSrc = (src || '').trim();

  useEffect(() => {
    setHasError(false);
  }, [trimmedSrc]);

  if (trimmedSrc && !hasError) {
    return (
      <img
        src={trimmedSrc}
        alt={name || 'Player'}
        referrerPolicy="no-referrer"
        className={`object-cover ${className}`}
        onError={() => setHasError(true)}
      />
    );
  }

  return (
    <div
      aria-label={name || 'Player'}
      className={`flex items-center justify-center bg-gradient-to-br from-emerald-800 via-teal-900 to-slate-900 text-emerald-100 font-black tracking-wider select-none shrink-0 ${className}`}
    >
      <span className={textClassName}>{getInitials(name)}</span>
    </div>
  );
};
