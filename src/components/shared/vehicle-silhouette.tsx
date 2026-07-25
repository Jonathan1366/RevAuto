export function VehicleSilhouette({ className = "" }: { className?: string }) {
  return <svg className={className} viewBox="0 0 640 260" fill="none" role="img" aria-label="Ilustrasi kendaraan listrik RevAuto">
    <defs><linearGradient id="carFill" x1="120" y1="20" x2="500" y2="240"><stop stopColor="#f6fbff" /><stop offset=".58" stopColor="#9eacb9" /><stop offset="1" stopColor="#3c4652" /></linearGradient><linearGradient id="glass" x1="200" y1="40" x2="420" y2="150"><stop stopColor="#30465e" /><stop offset="1" stopColor="#101820" /></linearGradient><filter id="glow"><feGaussianBlur stdDeviation="8" /></filter></defs>
    <ellipse cx="320" cy="224" rx="245" ry="22" fill="#1688ff" opacity=".2" filter="url(#glow)" />
    <path d="M80 174 122 153l57-75c17-22 38-33 64-33h164c31 0 58 11 80 34l67 70 39 14c19 7 29 22 29 44v12H53v-17c0-13 9-23 27-28Z" fill="url(#carFill)" />
    <path d="m190 81-48 69h345l-58-68c-10-12-24-19-42-19H234c-19 0-33 6-44 18Z" fill="url(#glass)" stroke="#7995ad" strokeWidth="3" />
    <path d="M311 61v90M139 151h350M83 175c78 11 135 16 171 16h162c65 0 113-8 144-24" stroke="#d9e6ef" strokeOpacity=".7" strokeWidth="3" />
    <path d="M92 169h62l-15 26H69c4-12 12-21 23-26ZM540 161h42c14 5 22 14 26 27h-79l11-27Z" fill="#dff4ff" />
    <circle cx="167" cy="205" r="39" fill="#10151b" stroke="#566574" strokeWidth="8" /><circle cx="167" cy="205" r="17" fill="#bfcbd5" /><circle cx="487" cy="205" r="39" fill="#10151b" stroke="#566574" strokeWidth="8" /><circle cx="487" cy="205" r="17" fill="#bfcbd5" />
  </svg>;
}
