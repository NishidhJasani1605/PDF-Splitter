import { joinClasses } from "../../utils/classes";

const variantClasses = {
  primary:
    "bg-pine text-white hover:bg-pine/90 disabled:bg-pine/50 disabled:text-white/80",
  secondary:
    "bg-slate-900 text-white hover:bg-slate-800 disabled:bg-slate-400 disabled:text-white/80",
  ghost:
    "bg-transparent text-slate-700 hover:bg-slate-100 disabled:text-slate-400",
  danger:
    "bg-ember text-white hover:bg-ember/90 disabled:bg-ember/50 disabled:text-white/80",
};

function Button({
  type = "button",
  variant = "primary",
  loading = false,
  disabled = false,
  className = "",
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={joinClasses(
        "inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-pine/30 disabled:cursor-not-allowed",
        variantClasses[variant],
        className,
      )}
      {...props}
    >
      {loading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
      ) : null}
      {children}
    </button>
  );
}

export default Button;
