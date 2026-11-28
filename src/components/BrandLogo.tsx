import React from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 36, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Grain Guard Logo"
    >
      {/* Protective Shield Frame */}
      <path
        d="M20 3L34 8.5V19.5C34 28.2 28.1 34.9 20 37.5C11.9 34.9 6 28.2 6 19.5V8.5L20 3Z"
        fill="#0F1C33"
        stroke="#10B981"
        strokeWidth="1.75"
      />
      {/* Subtle AI Circuit Trace Lines */}
      <path
        d="M12 14H15.5M28 14H24.5M11.5 22H15M28.5 22H25"
        stroke="#10B981"
        strokeOpacity="0.45"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <circle cx="11.5" cy="14" r="1.2" fill="#34D399" />
      <circle cx="28.5" cy="14" r="1.2" fill="#34D399" />
      <circle cx="11.5" cy="22" r="1.2" fill="#34D399" />
      <circle cx="28.5" cy="22" r="1.2" fill="#34D399" />

      {/* Central Wheat / Grain Stalk */}
      <path
        d="M20 30V11"
        stroke="#F8FAFC"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      {/* Left Grain Kernels */}
      <path
        d="M20 26C17.2 25.7 15.3 23.6 15.5 20.8C18.2 21.1 20 23.2 20 26Z"
        fill="#10B981"
      />
      <path
        d="M20 20.5C17.2 20.2 15.3 18.1 15.5 15.3C18.2 15.6 20 17.7 20 20.5Z"
        fill="#34D399"
      />
      {/* Right Grain Kernels */}
      <path
        d="M20 26C22.8 25.7 24.7 23.6 24.5 20.8C21.8 21.1 20 23.2 20 26Z"
        fill="#10B981"
      />
      <path
        d="M20 20.5C22.8 20.2 24.7 18.1 24.5 15.3C21.8 15.6 20 17.7 20 20.5Z"
        fill="#34D399"
      />
      {/* Top Apex Kernel / AI Sensor Node */}
      <path
        d="M20 9.5C21.7 11.4 21.7 13.7 20 15.4C18.3 13.7 18.3 11.4 20 9.5Z"
        fill="#F8FAFC"
      />
    </svg>
  );
};
