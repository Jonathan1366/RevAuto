export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand-lockup${compact ? " compact" : ""}`}>
      <div className="brand-mark" aria-hidden="true"><span /><span /></div>
      <div className="brand-copy" aria-hidden={compact}>
        <strong>RevAuto</strong>
        <small>FLEET COMMAND</small>
      </div>
    </div>
  );
}
