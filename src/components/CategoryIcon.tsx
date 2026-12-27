import {
  Cookie,
  Drumstick,
  Fish,
  Flame,
  Package,
  Snowflake,
  UtensilsCrossed,
} from 'lucide-react';

interface CategoryIconProps {
  iconName: string;
  className?: string;
}

export function CategoryIcon({ iconName, className = 'w-5 h-5' }: CategoryIconProps) {
  switch (iconName) {
    case 'Fish':
      return <Fish className={className} />;
    case 'Drumstick':
      return <Drumstick className={className} />;
    case 'Flame':
      return <Flame className={className} />;
    case 'Snowflake':
      return <Snowflake className={className} />;
    case 'Cookie':
      return <Cookie className={className} />;
    case 'Package':
      return <Package className={className} />;
    case 'UtensilsCrossed':
    default:
      return <UtensilsCrossed className={className} />;
  }
}
