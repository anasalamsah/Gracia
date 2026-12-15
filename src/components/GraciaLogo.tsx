interface GraciaLogoProps {
  compact?: boolean;
}

export function GraciaLogo({ compact = false }: GraciaLogoProps) {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="w-10 h-10 rounded-xl bg-[#10213B] dark:bg-[#0E1B30] border border-[#0077B6]/40 flex items-center justify-center shrink-0 shadow-sm">
        <svg
          width="26"
          height="26"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Speech bubble + document outline */}
          <path
            d="M6 7C6 5.34315 7.34315 4 9 4H23C24.6569 4 26 5.34315 26 7V19C26 20.6569 24.6569 22 23 22H13.5L8 27V22H9C7.34315 22 6 20.6569 6 19V7Z"
            stroke="#00B4D8"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Stylized letter G */}
          <path
            d="M19.5 10.2C18.5 9.2 17.1 8.8 15.6 9C13.2 9.3 11.5 11.2 11.5 13.5C11.5 16 13.4 17.8 16 17.8C18.2 17.8 19.7 16.6 20 14.7H16.2"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Document/Insight Gold Spark Dot */}
          <rect x="20" y="6.8" width="3.2" height="3.2" rx="0.8" fill="#F5B942" />
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-bold tracking-tight text-[#10213B] dark:text-white leading-none">
              GRACIA
            </span>
          </div>
          <p className="text-[11px] font-medium text-[#0077B6] dark:text-[#00B4D8] mt-1 truncate">
            AI-Powered Meeting Intelligence
          </p>
        </div>
      )}
    </div>
  );
}
