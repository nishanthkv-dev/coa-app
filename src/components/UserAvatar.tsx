import React, { useEffect, useState } from 'react';
import { UserCircle2 } from 'lucide-react';

interface UserAvatarProps {
  photoUrl?: string | null;
  name?: string | null;
  signedIn: boolean;
  size?: 'sm' | 'md' | 'lg';
  showVerifiedDot?: boolean;
  activeRing?: boolean;
}

function getInitials(name?: string | null): string {
  const cleaned = (name ?? '').trim();
  if (!cleaned) return 'S';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  photoUrl,
  name,
  signedIn,
  size = 'md',
  showVerifiedDot = false,
  activeRing = false,
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [photoUrl]);

  const sizeClass =
    size === 'lg'
      ? 'h-20 w-20 text-2xl'
      : size === 'sm'
        ? 'h-9 w-9 text-xs'
        : 'h-10 w-10 text-sm';

  const ringClass = signedIn
    ? activeRing
      ? 'border-2 border-amber-300 shadow-sm'
      : 'border-2 border-amber-400/90 shadow-xs'
    : 'border-2 border-white/35 bg-white/15';

  const dotClass =
    size === 'lg'
      ? 'h-4.5 w-4.5 border-2 bottom-0.5 right-0.5'
      : 'h-3 w-3 border-[1.5px] -bottom-0.5 -right-0.5';

  const showImg = signedIn && Boolean(photoUrl) && !imgError;

  return (
    <div className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${sizeClass}`}>
      <div
        className={`flex h-full w-full items-center justify-center overflow-hidden rounded-full ${ringClass} ${
          signedIn && !showImg
            ? 'bg-gradient-to-br from-[#05166E] to-[#1D4ED8] font-black text-white'
            : ''
        }`}
      >
        {!signedIn ? (
          <UserCircle2 className={size === 'lg' ? 'h-11 w-11 text-white' : 'h-6 w-6 text-white'} />
        ) : showImg ? (
          <img
            src={photoUrl!}
            alt={name || 'Student Profile'}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="select-none tracking-tight">{getInitials(name)}</span>
        )}
      </div>

      {signedIn && showVerifiedDot && (
        <span
          aria-hidden="true"
          className={`absolute rounded-full border-white bg-emerald-500 ${dotClass}`}
        />
      )}
    </div>
  );
};
