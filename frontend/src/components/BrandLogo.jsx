import React from 'react';

/**
 * Unified DWARKESH CLOTHING & SHOES Brand Logo
 * Renders the official crest emblem with optional subtitle lockup.
 */
export default function BrandLogo({
  variant = 'dark', // 'dark' (for light bg) | 'light' (for dark navy bg)
  size = 'md',      // 'sm' | 'md' | 'lg'
  subtitle = null,
  showWordmark = false,
}) {
  const isLight = variant === 'light';
  const primaryColor = isLight ? '#F5F1E8' : '#0F2A47';
  const accentColor = isLight ? '#D4B46A' : '#8E6E2F';

  const dims = {
    sm: { height: 36, titleSize: 13, subSize: 8, gap: 3 },
    md: { height: 44, titleSize: 15, subSize: 9, gap: 4 },
    lg: { height: 58, titleSize: 19, subSize: 10, gap: 5 },
  }[size] || { height: 44, titleSize: 15, subSize: 9, gap: 4 };

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, userSelect: 'none' }}>
      <img
        src={isLight ? '/logo-light.png' : '/logo-dark.png'}
        alt="Dwarkesh Clothing & Shoes"
        style={{
          height: dims.height,
          width: dims.height,
          objectFit: 'contain',
          borderRadius: 6,
          display: 'block',
          flexShrink: 0,
        }}
      />
      {(showWordmark || subtitle) && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
          {showWordmark && (
            <span
              style={{
                fontFamily: "'Cormorant Garamond', 'Playfair Display', Georgia, serif",
                fontWeight: 700,
                fontSize: dims.titleSize,
                color: primaryColor,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
                lineHeight: 1.05,
              }}
            >
              DWARKESH
            </span>
          )}
          <span
            style={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 600,
              fontSize: dims.subSize,
              color: accentColor,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
              lineHeight: 1.1,
            }}
          >
            {subtitle || 'CLOTHING & SHOES'}
          </span>
        </div>
      )}
    </div>
  );
}
