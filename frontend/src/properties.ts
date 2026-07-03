// Presentation metadata for listed properties. On-chain data (name, price,
// shares) is the source of truth; this only adds photos and context, keyed by
// the property's on-chain id. Add an entry here when you list a new property.

export type PropertyMeta = {
  image: string;
  city: string;
  blurb: string;
  /** Projected annual rental yield, shown as a target on the listing. */
  targetYield: number;
};

export const PROPERTY_META: Record<number, PropertyMeta> = {
  0: {
    image:
      "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=900&q=80",
    city: "Miami, FL",
    blurb:
      "Waterfront residential tower in Brickell with strong long-term rental demand.",
    targetYield: 7.5,
  },
  1: {
    image:
      "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=900&q=80",
    city: "Napa Valley, CA",
    blurb: "Boutique vineyard estate generating seasonal hospitality income.",
    targetYield: 9.0,
  },
  2: {
    image:
      "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=900&q=80",
    city: "Aspen, CO",
    blurb: "Alpine chalet with premium winter short-term rental yields.",
    targetYield: 11.0,
  },
  3: {
    image:
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=900&q=80",
    city: "Austin, TX",
    blurb: "Downtown loft in a high-growth market with steady occupancy.",
    targetYield: 8.0,
  },
};

export const DEFAULT_META: PropertyMeta = {
  image: "",
  city: "—",
  blurb: "Tokenized real-estate property.",
  targetYield: 8.0,
};

export const metaFor = (id: number): PropertyMeta =>
  PROPERTY_META[id] ?? DEFAULT_META;
