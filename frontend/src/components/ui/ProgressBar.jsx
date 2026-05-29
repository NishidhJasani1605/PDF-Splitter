function ProgressBar({ value = 0, tone = "#184e4b" }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ backgroundColor: tone, width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

export default ProgressBar;
