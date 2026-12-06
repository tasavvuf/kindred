import { DATING_INTENTIONS, FAMILY_PLANS, GENDERS, YES_SOMETIMES_NO } from '../constants/profileOptions';

export const getAgeFromDob = (dob) => {
  if (!dob) return '';
  const birth = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
};

export const formatLabel = (list, value) => {
  if (!value) return null;
  return list.find((item) => item.value === value)?.label || value;
};

export const formatGender = (v) => formatLabel(GENDERS, v);
export const formatIntention = (v) => formatLabel(DATING_INTENTIONS, v);
export const formatFamilyPlans = (v) => formatLabel(FAMILY_PLANS, v);
export const formatHabit = (v) => formatLabel(YES_SOMETIMES_NO, v);

export const formatHeight = (cm) => {
  if (!cm) return null;
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${inches}" (${cm} cm)`;
};
