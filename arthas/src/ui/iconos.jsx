const Base = ({ tam = 28, children }) => (
  <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
export const IconoMicrofono = (p) => <Base {...p}><rect x="9" y="2.5" width="6" height="12" rx="3" /><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22" /></Base>;
export const IconoDetener = (p) => <Base {...p}><rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" /></Base>;
export const IconoEnviar = (p) => <Base {...p}><path d="M5 12h14M13 6l6 6-6 6" /></Base>;
