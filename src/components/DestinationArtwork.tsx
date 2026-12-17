import { useState } from 'react';
import type { ArtworkTheme } from '../types/travel';
import { isSafeImageUrl } from '../utils/tripLogic';

interface DestinationArtworkProps {
  name: string;
  region: string;
  imageUrl: string;
  artworkTheme?: ArtworkTheme;
  className?: string;
}

const THEME_PALETTES: Record<
  ArtworkTheme,
  { skyTop: string; skyBottom: string; ridgeFar: string; ridgeMid: string; ridgeNear: string; accent: string }
> = {
  meghalaya: {
    skyTop: '#DCEAE7',
    skyBottom: '#EEF5F3',
    ridgeFar: '#8BB3AA',
    ridgeMid: '#4A8277',
    ridgeNear: '#1E4D45',
    accent: '#0F5C5C',
  },
  himachal: {
    skyTop: '#DDE6EE',
    skyBottom: '#F1F5F8',
    ridgeFar: '#94A8BA',
    ridgeMid: '#4E6B84',
    ridgeNear: '#1F3549',
    accent: '#2B4C6B',
  },
  desert: {
    skyTop: '#E4E9F0',
    skyBottom: '#F4F1EA',
    ridgeFar: '#C5B8A5',
    ridgeMid: '#9B8972',
    ridgeNear: '#5C4F3E',
    accent: '#7A6348',
  },
  coastal: {
    skyTop: '#DAEBF0',
    skyBottom: '#F0F7F9',
    ridgeFar: '#7AA8B8',
    ridgeMid: '#377285',
    ridgeNear: '#164251',
    accent: '#0F5C5C',
  },
  mountain: {
    skyTop: '#DFE6EE',
    skyBottom: '#F2F5F8',
    ridgeFar: '#8FA3B5',
    ridgeMid: '#516B82',
    ridgeNear: '#213547',
    accent: '#24425C',
  },
  heritage: {
    skyTop: '#E5E7EB',
    skyBottom: '#F5F4F0',
    ridgeFar: '#B4A999',
    ridgeMid: '#7C7060',
    ridgeNear: '#3B342C',
    accent: '#574C3E',
  },
};

export function DestinationArtwork({
  name,
  region,
  imageUrl,
  artworkTheme = 'heritage',
  className = '',
}: DestinationArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const canRenderImage = Boolean(imageUrl && isSafeImageUrl(imageUrl) && !imgFailed);

  if (canRenderImage) {
    return (
      <div className={`relative overflow-hidden bg-slate-200 ${className}`}>
        <img
          src={imageUrl}
          alt={`${name}, ${region}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const palette = THEME_PALETTES[artworkTheme] ?? THEME_PALETTES.heritage;
  const gradId = `sky-${name.replace(/[^a-zA-Z0-9]/g, '')}-${artworkTheme}`;

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      role="img"
      aria-label={`${name}, ${region} editorial landscape illustration`}
    >
      <svg
        viewBox="0 0 400 300"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.03]"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.skyTop} />
            <stop offset="100%" stopColor={palette.skyBottom} />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill={`url(#${gradId})`} />

        {/* Subtle cartographic contour rings */}
        <circle cx="310" cy="78" r="34" fill="none" stroke={palette.ridgeFar} strokeOpacity="0.35" strokeWidth="1" />
        <circle cx="310" cy="78" r="18" fill={palette.skyBottom} fillOpacity="0.65" />

        {/* Layered topographic ridges */}
        <path
          d="M0 175 C65 142, 130 132, 200 158 C275 186, 335 128, 400 148 L400 300 L0 300 Z"
          fill={palette.ridgeFar}
        />
        <path
          d="M0 208 C80 182, 155 215, 240 185 C315 158, 360 188, 400 176 L400 300 L0 300 Z"
          fill={palette.ridgeMid}
        />
        <path
          d="M0 245 C95 224, 180 256, 285 228 C340 214, 375 230, 400 222 L400 300 L0 300 Z"
          fill={palette.ridgeNear}
        />

        {/* Delicate horizon grid lines */}
        <line x1="24" y1="268" x2="112" y2="268" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1" />
        <text
          x="24"
          y="256"
          fill="#FFFFFF"
          fillOpacity="0.88"
          fontSize="11"
          fontFamily="IBM Plex Mono, monospace"
          letterSpacing="0.06em"
        >
          {region}
        </text>
      </svg>
    </div>
  );
}
