const normalizeLabel = (value) => String(value || '').trim().toLowerCase();

const productTypePalette = {
  bread: {
    bg: '#FEF3E2',
    text: '#B86A00',
    border: 'rgba(184, 106, 0, 0.16)',
  },
  pastry: {
    bg: '#FDF0F5',
    text: '#9B3D6A',
    border: 'rgba(155, 61, 106, 0.16)',
  },
  pastries: {
    bg: '#FDF0F5',
    text: '#9B3D6A',
    border: 'rgba(155, 61, 106, 0.16)',
  },
  savory: {
    bg: '#F5EDE4',
    text: '#7A4F2E',
    border: 'rgba(122, 79, 46, 0.16)',
  },
  sweet: {
    bg: '#FEF0EC',
    text: '#C05030',
    border: 'rgba(192, 80, 48, 0.16)',
  },
  drink: {
    bg: '#EDF5EF',
    text: '#3A6B4C',
    border: 'rgba(58, 107, 76, 0.16)',
  },
  beverages: {
    bg: '#EDF5EF',
    text: '#3A6B4C',
    border: 'rgba(58, 107, 76, 0.16)',
  },
  cakes: {
    bg: '#FDF5E4',
    text: '#9B7820',
    border: 'rgba(155, 120, 32, 0.16)',
  },
  cookies: {
    bg: '#FEF3E2',
    text: '#B86A00',
    border: 'rgba(184, 106, 0, 0.16)',
  },
  neutral: {
    bg: '#F0E8DC',
    text: '#6B4C35',
    border: 'rgba(107, 76, 53, 0.16)',
  },
};

const rolePalette = {
  admin: {
    bg: '#EEE8E1',
    text: '#2D1F14',
    border: 'rgba(45, 31, 20, 0.20)',
  },
  manager: {
    bg: '#FBF0E4',
    text: '#B87333',
    border: 'rgba(184, 115, 51, 0.20)',
  },
  cashier: {
    bg: '#EBF3EF',
    text: '#3D6B4F',
    border: 'rgba(61, 107, 79, 0.20)',
  },
  neutral: {
    bg: '#F0E8DC',
    text: '#6B4C35',
    border: 'rgba(107, 76, 53, 0.16)',
  },
};

export const getProductTypeColors = (label) => {
  const key = normalizeLabel(label);
  return productTypePalette[key] || productTypePalette.neutral;
};

export const getRoleColors = (templateKey, roleLabel) => {
  const template = normalizeLabel(templateKey);
  if (rolePalette[template]) {
    return rolePalette[template];
  }

  const derived = normalizeLabel(roleLabel);
  if (rolePalette[derived]) {
    return rolePalette[derived];
  }

  return rolePalette.neutral;
};

