export default function AmbientBackground() {
  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      {/* Subtle drifting dot-matrix blueprint grid */}
      <div className="absolute inset-0 bg-editorial-dots opacity-70" />

      {/* Warm accent ambient orb (top-right) */}
      <div
        className="absolute -top-32 -right-24 w-[460px] h-[460px] rounded-full blur-3xl animate-float-orb-a"
        style={{
          background:
            'radial-gradient(circle, rgba(217, 93, 57, 0.11) 0%, rgba(217, 93, 57, 0) 70%)',
        }}
      />

      {/* Soft signal-green / paper ambient orb (bottom-left) */}
      <div
        className="absolute -bottom-40 -left-28 w-[520px] h-[520px] rounded-full blur-3xl animate-float-orb-b"
        style={{
          background:
            'radial-gradient(circle, rgba(71, 255, 143, 0.09) 0%, rgba(232, 229, 222, 0.35) 45%, rgba(245, 244, 240, 0) 72%)',
        }}
      />

      {/* Subtle horizontal verification scan line */}
      <div
        className="absolute inset-x-0 top-0 h-px animate-scan-sweep"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(217, 93, 57, 0.22) 50%, transparent 100%)',
        }}
      />
    </div>
  );
}
