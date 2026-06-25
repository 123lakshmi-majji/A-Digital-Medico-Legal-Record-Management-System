// src/utils/roleUtils.js

export const getBaseRole = (roleName) => {
  const name = roleName.toLowerCase();
  if (name.includes('patient')) return 'patient';
  if (name.includes('doctor')) return 'doctor';
  if (name.includes('admin')) return 'admin';
  if (name.includes('legal') || name.includes('police')) return 'legal_authority';
  if (name.includes('forensic')) return 'forensic';
  if (name.includes('lab')) return 'lab_specialist';
  if (name.includes('court')) return 'court';
  return 'custom';
};