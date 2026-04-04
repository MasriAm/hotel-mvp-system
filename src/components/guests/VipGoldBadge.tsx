import { MaterialIcon } from "@/components/MaterialIcon";

/**
 * D1 - DESCRIBE: Compact VIP pill with Material Rounded star and Grand Oryx gold (#D4AF37).
 * D2 - DECIDE: Shown only when `is_vip` is true so clearing the flag removes all VIP chrome.
 * D3 - DESIGN: Border + soft gold wash; Poppins inherits from layout.
 */
export function VipGoldBadge({
  className = "",
  title = "VIP guest",
}: {
  className?: string;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/60 bg-[#D4AF37]/12 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#8a7220] shadow-sm ring-1 ring-[#D4AF37]/25 ${className}`}
    >
      <MaterialIcon
        name="star"
        className="!text-base text-[#D4AF37]"
        aria-hidden
      />
      VIP
    </span>
  );
}
