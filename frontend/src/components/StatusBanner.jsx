import { AlertCircle, CheckCircle2, X } from "lucide-react";

import Card from "./ui/Card";
import { joinClasses } from "../utils/classes";

const toneMap = {
  error: {
    icon: AlertCircle,
    classes: "border-rose-200/80 bg-rose-50/90 text-rose-900",
    iconClasses: "bg-rose-100 text-rose-700",
  },
  success: {
    icon: CheckCircle2,
    classes: "border-emerald-200/80 bg-emerald-50/90 text-emerald-900",
    iconClasses: "bg-emerald-100 text-emerald-700",
  },
};

function StatusBanner({ tone = "success", message, onDismiss }) {
  const config = toneMap[tone];
  const Icon = config.icon;

  return (
    <Card className={joinClasses("flex items-start gap-4 border p-4", config.classes)}>
      <span className={joinClasses("rounded-2xl p-2", config.iconClasses)}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="flex-1">
        <p className="text-sm font-medium leading-6">{message}</p>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-xl p-1 text-current/70 transition hover:bg-black/5 hover:text-current"
          aria-label="Dismiss status message"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </Card>
  );
}

export default StatusBanner;
