export function isEffectiveMember(personId, { membershipDefault, adminIds, memberIds }) {
  if (!personId) return false;
  if (adminIds.includes(personId)) return true;
  if (membershipDefault === 'all_participants') return true;
  return memberIds.includes(personId);
}
