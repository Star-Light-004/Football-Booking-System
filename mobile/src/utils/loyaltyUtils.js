export const LOYALTY_TIERS = {
  dong: {
    key: 'dong',
    name: 'Thành viên Đồng',
    shortName: 'Đồng',
    icon: 'ribbon-outline',
    color: '#9a3412',
    bg: '#ffedd5',
    border: '#fdba74',
  },
  bac: {
    key: 'bac',
    name: 'Thành viên Bạc',
    shortName: 'Bạc',
    icon: 'shield-checkmark-outline',
    color: '#334155',
    bg: '#f1f5f9',
    border: '#cbd5e1',
  },
  vang: {
    key: 'vang',
    name: 'Thành viên Vàng',
    shortName: 'Vàng',
    icon: 'trophy-outline',
    color: '#a16207',
    bg: '#fef9c3',
    border: '#fde047',
  },
  kim_cuong: {
    key: 'kim_cuong',
    name: 'Thành viên Kim Cương',
    shortName: 'Kim Cương',
    icon: 'diamond-outline',
    color: '#0369a1',
    bg: '#e0f2fe',
    border: '#7dd3fc',
  },
};

export function getLoyaltyTierBadge(lifetimePoints = 0, serverTier = null) {
  if (serverTier?.key && LOYALTY_TIERS[serverTier.key]) {
    return { ...LOYALTY_TIERS[serverTier.key], ...serverTier, icon: LOYALTY_TIERS[serverTier.key].icon };
  }
  const pts = Number(lifetimePoints || 0);
  if (pts >= 600) return LOYALTY_TIERS.kim_cuong;
  if (pts >= 300) return LOYALTY_TIERS.vang;
  if (pts >= 100) return LOYALTY_TIERS.bac;
  return LOYALTY_TIERS.dong;
}
