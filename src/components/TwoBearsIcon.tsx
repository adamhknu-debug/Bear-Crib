/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import twoBearsBadge from '../assets/images/two_bears_badge_1797557858652.jpg';

interface TwoBearsIconProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const TwoBearsIcon: React.FC<TwoBearsIconProps> = ({
  className = '',
  size = 'md',
}) => {
  const [imageError, setImageError] = useState(false);

  const dimensionClasses = {
    sm: 'w-7 h-7',
    md: 'w-10 h-10',
    lg: 'w-16 h-16',
    xl: 'w-32 h-32 sm:w-40 sm:h-40',
  }[size];

  // If the generated illustration loads, show the circular woodcut illustration
  if (!imageError) {
    return (
      <div
        className={`relative rounded-full overflow-hidden shrink-0 border-2 border-amber-600/70 shadow-md bg-[#23180f] ${dimensionClasses} ${className}`}
      >
        <img
          src={twoBearsBadge}
          alt="2 Bears Cribbage - Cozy & Loving Bears Established 2011"
          className="w-full h-full object-cover select-none"
          onError={() => setImageError(true)}
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  // Graceful SVG Fallback of a male and female bear cuddling together
  return (
    <div
      className={`relative rounded-full overflow-hidden shrink-0 border-2 border-amber-600/80 shadow-md bg-gradient-to-b from-[#3b2413] to-[#1e1108] flex items-center justify-center p-1 ${dimensionClasses} ${className}`}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full select-none" fill="none">
        {/* Male Bear (Left, slightly larger, warmer brown) */}
        <circle cx="40" cy="50" r="28" fill="#5c381c" />
        {/* Left Bear Ears */}
        <circle cx="22" cy="30" r="9" fill="#5c381c" />
        <circle cx="22" cy="30" r="5" fill="#8c582c" />
        <circle cx="44" cy="26" r="9" fill="#5c381c" />
        <circle cx="44" cy="26" r="5" fill="#8c582c" />
        {/* Left Bear Snout */}
        <ellipse cx="36" cy="55" rx="12" ry="9" fill="#d99859" />
        <ellipse cx="34" cy="51" rx="4.5" ry="3.5" fill="#1c0f07" />
        {/* Left Bear Eye */}
        <circle cx="30" cy="44" r="2.8" fill="#1c0f07" />
        <circle cx="29" cy="43" r="1" fill="#ffffff" />

        {/* Female Bear (Right, cuddling close, darker glossy coat with sweet eyelashes) */}
        <circle cx="65" cy="55" r="24" fill="#382110" />
        {/* Right Bear Ears */}
        <circle cx="58" cy="36" r="8" fill="#382110" />
        <circle cx="58" cy="36" r="4.5" fill="#6e4222" />
        <circle cx="78" cy="38" r="8" fill="#382110" />
        <circle cx="78" cy="38" r="4.5" fill="#6e4222" />
        {/* Right Bear Snout */}
        <ellipse cx="62" cy="60" rx="10" ry="7.5" fill="#c4884d" />
        <ellipse cx="60" cy="57" rx="3.8" ry="3" fill="#1c0f07" />
        {/* Right Bear Eye with gentle closed-smile curve */}
        <path d="M 67 49 Q 70 46 73 49" stroke="#1c0f07" strokeWidth="2" strokeLinecap="round" />
        <circle cx="68" cy="46" r="1.5" fill="#f472b6" opacity="0.6" />

        {/* Heart between ears */}
        <path
          d="M 51 24 C 51 21, 48 19, 46 21 C 44 19, 41 21, 41 24 C 41 28, 46 32, 46 32 C 46 32, 51 28, 51 24 Z"
          fill="#e11d48"
        />
      </svg>
    </div>
  );
};
