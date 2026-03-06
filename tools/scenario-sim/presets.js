export const DEFAULT_SLOTS = [
  ['00:30', '02:00'],
  ['06:30', '07:30'],
  ['08:00', '09:30'],
  ['10:00', '11:30'],
  ['12:00', '13:30'],
  ['14:00', '15:30'],
  ['16:00', '17:30'],
  ['18:00', '19:30'],
  ['20:00', '21:30'],
  ['22:00', '23:30'],
];

export const PRESETS = {
  stress: {
    profile: 'stress',
    days: 5,
    peopleTotal: 200,
    dailyAttendance: [100, 130, 160, 200, 200],
    spaces: 5,
    scheduleSlots: DEFAULT_SLOTS,
    slotFillRate: 0.78,
    gapRate: 0.18,
    postsPerActivePersonPerDay: 20,
    publicPostRatio: 0.88,
    replyMax: 10,
    replyMean: 1.8,
    referencesPerRootMean: 0.9,
    chatPeersPerPerson: 8,
    messagesPerConversationMean: 50,
    tagsTotal: 120,
    tagsPerPersonMean: 7,
    activityInterestsPerActivePersonPerDayMean: 3.5,
    nodesTotal: 30,
    withNodes: true,
    withPostedIn: true,
    postMix: { note: 0.56, moment: 0.18, idea: 0.16, announce: 0.10 },
  },
  projected: {
    profile: 'projected',
    days: 5,
    peopleTotal: 200,
    dailyAttendance: [100, 130, 160, 200, 200],
    spaces: 5,
    scheduleSlots: DEFAULT_SLOTS,
    slotFillRate: 0.45,
    gapRate: 0.15,
    postsPerActivePersonPerDay: 2.5,
    publicPostRatio: 0.90,
    replyMax: 6,
    replyMean: 0.35,
    referencesPerRootMean: 0.55,
    chatPeersPerPerson: 4,
    messagesPerConversationMean: 6,
    tagsTotal: 90,
    tagsPerPersonMean: 5,
    activityInterestsPerActivePersonPerDayMean: 2.3,
    nodesTotal: 30,
    withNodes: true,
    withPostedIn: true,
    postMix: { note: 0.60, moment: 0.15, idea: 0.15, announce: 0.10 },
  },
};

export function getPreset(name = 'stress') {
  const preset = PRESETS[name];
  if (!preset) throw new Error(`Unknown preset: ${name}`);
  return structuredClone(preset);
}
