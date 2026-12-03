export const LOYALTY_TIER_LIST = [
  {
    key: "dong",
    name: "Thành viên Đồng",
    shortName: "Đồng",
    icon: "military_tech",
    min_points: 0,
    color: "#b45309",
    bg: "#fef3c7",
    border: "#fcd34d",
  },
  {
    key: "bac",
    name: "Thành viên Bạc",
    shortName: "Bạc",
    icon: "verified",
    min_points: 100,
    color: "#475569",
    bg: "#f1f5f9",
    border: "#cbd5e1",
  },
  {
    key: "vang",
    name: "Thành viên Vàng",
    shortName: "Vàng",
    icon: "emoji_events",
    min_points: 300,
    color: "#a16207",
    bg: "#fef9c3",
    border: "#fde047",
  },
  {
    key: "kim_cuong",
    name: "Thành viên Kim Cương",
    shortName: "Kim Cương",
    icon: "diamond",
    min_points: 700,
    color: "#0284c7",
    bg: "#e0f2fe",
    border: "#7dd3fc",
  },
];

export function getLoyaltyTierBadge(lifetimePoints = 0, serverTier = null) {
  if (serverTier && serverTier.key) {
    const matched = LOYALTY_TIER_LIST.find((t) => t.key === serverTier.key);
    return { ...(matched || LOYALTY_TIER_LIST[0]), ...serverTier };
  }
  const pts = Number(lifetimePoints || 0);
  let current = LOYALTY_TIER_LIST[0];
  for (const t of LOYALTY_TIER_LIST) {
    if (pts >= t.min_points) current = t;
  }
  return current;
}
