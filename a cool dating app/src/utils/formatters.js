import {
  DATING_INTENTIONS,
  EDUCATION_LEVELS,
  FAMILY_PLANS,
  GENDERS,
  YES_SOMETIMES_NO,
} from '../constants/profileOptions';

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
export const formatEducationLevel = (v) => formatLabel(EDUCATION_LEVELS, v);

export const formatHeight = (cm) => {
  if (!cm) return null;
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${inches}" (${cm} cm)`;
};

// Work string helper per specification
export const formatWork = (work) => {
  if (!work || work.isVisible === false) return null;
  const title = work.jobTitle?.trim();
  const company = work.company?.trim();
  if (title && company) return `${title} at ${company}`;
  if (title) return title;
  if (company) return `Works at ${company}`;
  return null;
};

// Education string helper per specification
export const formatEducation = (education) => {
  if (!education || education.isVisible === false) return null;
  const degree = education.degreeTitle?.trim();
  const institution = education.institution?.trim();
  if (degree && institution) return `${degree} at ${institution}`;
  if (degree) return degree;
  if (institution) return institution;
  return null;
};
