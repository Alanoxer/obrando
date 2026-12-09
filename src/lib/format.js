import { PRICING_SUFFIX, PRICING_TYPES, PAY_FREQUENCIES, SITE } from "@/config/site";

const money = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: SITE.currency,
  maximumFractionDigits: 0,
});

export function formatMoney(value) {
  if (value === null || value === undefined || value === "") return "";
  return money.format(Number(value));
}

export function formatPrice(pricingType, priceFrom) {
  if (!priceFrom) return PRICING_TYPES[pricingType] ?? "A convenir";
  const prefix = pricingType === "desde" ? "Desde " : "";
  return `${prefix}${formatMoney(priceFrom)}${PRICING_SUFFIX[pricingType] ?? ""}`;
}

export function formatPayRange(min, max, frequency) {
  const suffix = frequency && frequency !== "a_convenir" ? ` / ${PAY_FREQUENCIES[frequency]}` : "";
  if (min && max) return `${formatMoney(min)} – ${formatMoney(max)}${suffix}`;
  if (min) return `Desde ${formatMoney(min)}${suffix}`;
  if (max) return `Hasta ${formatMoney(max)}${suffix}`;
  return "A convenir";
}

export function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}

export function timeAgo(value) {
  const diff = Date.now() - new Date(value).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "ahora";
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 30) return `hace ${d} d`;
  return formatDate(value);
}

export function initials(name) {
  return String(name ?? "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}
