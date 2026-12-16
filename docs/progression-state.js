// Forma guardada del progreso de misiones, logros y pistas. Sin dependencias
// para que el motor pueda restaurarla al cargar la partida.
const natural = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const LIFETIME = ["daysPlayed", "dayStreak", "bestDayStreak", "missionsDone", "perfectDays", "flawless", "quick", "hardWins", "tactics"];

export function emptyProgress(seed = 0) {
  return { seed, achievements: {}, daily: null, hints: { tokens: 0, revealed: [] },
    lifetime: { ...Object.fromEntries(LIFETIME.map(key => [key, 0])), lastDay: null } };
}

export function restoreProgress(saved) {
  const base = emptyProgress(natural(saved?.seed));
  if (!saved || typeof saved !== "object") return base;
  const achievements = Object.fromEntries(Object.entries(saved.achievements ?? {})
    .filter(([id, at]) => typeof id === "string" && Number.isFinite(at)));
  const daily = saved.daily && DAY.test(saved.daily.day) && Array.isArray(saved.daily.missions) ? {
    day: saved.daily.day,
    missions: saved.daily.missions.filter(id => typeof id === "string").slice(0, 8),
    counts: Object.fromEntries(Object.entries(saved.daily.counts ?? {}).map(([key, value]) => [key, natural(value)])),
    claimed: Array.isArray(saved.daily.claimed) ? [...new Set(saved.daily.claimed.filter(id => typeof id === "string"))] : [],
    bonus: saved.daily.bonus === true
  } : null;
  const revealed = Array.isArray(saved.hints?.revealed) ? [...new Set(saved.hints.revealed.filter(key => typeof key === "string" && key.includes("|")))] : [];
  const lifetime = { ...Object.fromEntries(LIFETIME.map(key => [key, natural(saved.lifetime?.[key])])),
    lastDay: DAY.test(saved.lifetime?.lastDay ?? "") ? saved.lifetime.lastDay : null };
  return { ...base, achievements, daily, hints: { tokens: natural(saved.hints?.tokens), revealed }, lifetime };
}
