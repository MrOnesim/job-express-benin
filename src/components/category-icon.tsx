import {
  BriefcaseBusiness,
  GraduationCap,
  Hammer,
  HeartPulse,
  Laptop,
  Scissors,
  ShoppingBag,
  Tractor,
  Truck,
  type LucideIcon,
} from "lucide-react";

/** Clés d'icônes stockées en base (Category.icon) → composants lucide. */
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  hammer: Hammer,
  code: Laptop,
  commerce: ShoppingBag,
  agriculture: Tractor,
  education: GraduationCap,
  health: HeartPulse,
  transport: Truck,
  beauty: Scissors,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = CATEGORY_ICONS[name] ?? BriefcaseBusiness;
  return <Icon className={className} aria-hidden />;
}

export const CATEGORY_ICON_KEYS = Object.keys(CATEGORY_ICONS);
