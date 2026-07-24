const HOUR_MS = 60 * 60 * 1000;

export const PET_CARE_ACTIONS = Object.freeze({
  pat: Object.freeze({ label: "摸摸", xp: 6, cooldownMs: 8_000, metrics: { mood: 8 } }),
  feed: Object.freeze({ label: "喂食", xp: 10, cooldownMs: 20_000, metrics: { fullness: 22, energy: 2, cleanliness: -2 } }),
  clean: Object.freeze({ label: "清洁", xp: 10, cooldownMs: 20_000, metrics: { cleanliness: 26, mood: -1 } }),
  play: Object.freeze({ label: "玩耍", xp: 14, cooldownMs: 25_000, metrics: { mood: 16, energy: -9, fullness: -6, cleanliness: -4 } }),
  rest: Object.freeze({ label: "休息", xp: 8, cooldownMs: 30_000, metrics: { energy: 24, fullness: -3 } }),
  visit: Object.freeze({ label: "陪伴访客", xp: 7, cooldownMs: 10_000, metrics: { mood: 6, energy: -2 } }),
});

function clamp(value, minimum = 0, maximum = 100) {
  return Math.min(maximum, Math.max(minimum, value));
}

function finiteInteger(value, fallback, minimum = 0, maximum = Number.MAX_SAFE_INTEGER) {
  const number = Number(value);
  return Number.isFinite(number) ? clamp(Math.round(number), minimum, maximum) : fallback;
}

function dayKey(now = Date.now()) {
  const date = new Date(now);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function previousDayKey(value) {
  const [year, month, day] = String(value).split("-").map(Number);
  if (![year, month, day].every(Number.isInteger)) return "";
  return dayKey(new Date(year, month - 1, day - 1, 12).getTime());
}

function levelForXp(totalXp) {
  return Math.min(99, Math.floor(Math.max(0, totalXp) / 100) + 1);
}

export function defaultPetCareState(now = Date.now()) {
  return {
    version: 1,
    level: 1,
    totalXp: 0,
    mood: 82,
    fullness: 82,
    cleanliness: 86,
    energy: 78,
    streakDays: 0,
    lastActiveDay: null,
    updatedAt: now,
    today: { day: dayKey(now), actions: 0, xp: 0, completed: false },
    cooldowns: {},
    history: [],
  };
}

export function normalizePetCareState(input = {}, now = Date.now()) {
  const fallback = defaultPetCareState(now);
  const value = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const today = value.today && typeof value.today === "object" ? value.today : {};
  const currentDay = dayKey(now);
  const sameDay = today.day === currentDay;
  const totalXp = finiteInteger(value.totalXp, 0, 0, 9_999_999);
  const cooldowns = {};
  if (value.cooldowns && typeof value.cooldowns === "object") {
    for (const action of Object.keys(PET_CARE_ACTIONS)) {
      const timestamp = Number(value.cooldowns[action]);
      if (Number.isFinite(timestamp) && timestamp > now - 60_000 && timestamp < now + 24 * HOUR_MS) cooldowns[action] = timestamp;
    }
  }
  const history = Array.isArray(value.history) ? value.history.slice(0, 16).map((entry) => ({
    action: Object.hasOwn(PET_CARE_ACTIONS, entry?.action) ? entry.action : "pat",
    label: String(entry?.label || "互动").slice(0, 24),
    at: finiteInteger(entry?.at, now, 0, now + HOUR_MS),
    xp: finiteInteger(entry?.xp, 0, 0, 100),
  })) : [];
  return {
    ...fallback,
    level: levelForXp(totalXp),
    totalXp,
    mood: finiteInteger(value.mood, fallback.mood, 0, 100),
    fullness: finiteInteger(value.fullness, fallback.fullness, 0, 100),
    cleanliness: finiteInteger(value.cleanliness, fallback.cleanliness, 0, 100),
    energy: finiteInteger(value.energy, fallback.energy, 0, 100),
    streakDays: finiteInteger(value.streakDays, 0, 0, 9_999),
    lastActiveDay: typeof value.lastActiveDay === "string" ? value.lastActiveDay.slice(0, 10) : null,
    updatedAt: finiteInteger(value.updatedAt, now, 0, now + HOUR_MS),
    today: sameDay ? {
      day: currentDay,
      actions: finiteInteger(today.actions, 0, 0, 9_999),
      xp: finiteInteger(today.xp, 0, 0, 99_999),
      completed: Boolean(today.completed),
    } : { day: currentDay, actions: 0, xp: 0, completed: false },
    cooldowns,
    history,
  };
}

export function settlePetCareState(input = {}, now = Date.now()) {
  const state = normalizePetCareState(input, now);
  const elapsedSteps = clamp(Math.floor(Math.max(0, now - state.updatedAt) / (2 * HOUR_MS)), 0, 12);
  if (!elapsedSteps) return state;
  return {
    ...state,
    mood: clamp(state.mood - Math.floor(elapsedSteps / 3)),
    fullness: clamp(state.fullness - elapsedSteps * 2),
    cleanliness: clamp(state.cleanliness - elapsedSteps),
    energy: clamp(state.energy - Math.floor(elapsedSteps / 2)),
    updatedAt: now,
  };
}

export function petCareSummary(input = {}, now = Date.now()) {
  const state = settlePetCareState(input, now);
  const average = Math.round((state.mood + state.fullness + state.cleanliness + state.energy) / 4);
  const summary = average >= 82 ? "状态很好" : average >= 64 ? "状态稳定" : average >= 44 ? "需要陪伴" : "想休息一下";
  return {
    ...state,
    average,
    summary,
    levelXp: state.totalXp % 100,
    nextLevelXp: state.level >= 99 ? 0 : 100 - (state.totalXp % 100),
  };
}

export function applyPetCareAction(input, action, { now = Date.now(), dailyGoal = 4 } = {}) {
  const definition = PET_CARE_ACTIONS[action];
  if (!definition) throw new TypeError("不支持的宠物互动");
  const state = settlePetCareState(input, now);
  const readyAt = Number(state.cooldowns[action]) || 0;
  if (readyAt > now) return { ok: false, reason: "cooldown", remainingMs: readyAt - now, state: petCareSummary(state, now) };

  const currentDay = dayKey(now);
  const firstActionToday = state.lastActiveDay !== currentDay;
  let streakDays = state.streakDays;
  if (firstActionToday) streakDays = state.lastActiveDay === previousDayKey(currentDay) ? Math.max(1, streakDays + 1) : 1;
  const nextToday = {
    day: currentDay,
    actions: state.today.actions + 1,
    xp: state.today.xp + definition.xp,
    completed: state.today.completed,
  };
  const goal = finiteInteger(dailyGoal, 4, 1, 12);
  const goalBonus = !nextToday.completed && nextToday.actions >= goal ? 20 : 0;
  if (goalBonus) nextToday.completed = true;
  const gainedXp = definition.xp + goalBonus;
  const next = {
    ...state,
    mood: clamp(state.mood + (definition.metrics.mood || 0)),
    fullness: clamp(state.fullness + (definition.metrics.fullness || 0)),
    cleanliness: clamp(state.cleanliness + (definition.metrics.cleanliness || 0)),
    energy: clamp(state.energy + (definition.metrics.energy || 0)),
    totalXp: state.totalXp + gainedXp,
    streakDays,
    lastActiveDay: currentDay,
    updatedAt: now,
    today: { ...nextToday, xp: nextToday.xp + goalBonus },
    cooldowns: { ...state.cooldowns, [action]: now + definition.cooldownMs },
    history: [{ action, label: definition.label, at: now, xp: gainedXp }, ...state.history].slice(0, 16),
  };
  next.level = levelForXp(next.totalXp);
  return {
    ok: true,
    action,
    label: definition.label,
    gainedXp,
    goalCompleted: Boolean(goalBonus),
    state: petCareSummary(next, now),
  };
}

function runtimeFunctions() {
  return [clamp, finiteInteger, dayKey, previousDayKey, levelForXp, defaultPetCareState, normalizePetCareState, settlePetCareState, petCareSummary, applyPetCareAction]
    .map((fn) => fn.toString())
    .join("\n");
}

export function buildPetCareRuntimeSource() {
  const actions = JSON.stringify(PET_CARE_ACTIONS);
  return String.raw`
      const PET_CARE_ACTIONS = ${actions};
      const HOUR_MS = 60 * 60 * 1000;
      ${runtimeFunctions()}
      const petCare = (() => {
        const storageKey = "codex-theme-studio:pet-care:v1";
        const settings = {
          enabled: payload.pet.care?.enabled !== false,
          showStatus: payload.pet.care?.showStatus !== false,
          dailyGoal: Math.max(1, Math.min(12, Number(payload.pet.care?.dailyGoal) || 4)),
        };
        let current = null;

        const read = () => {
          if (current) return petCareSummary(current);
          try { current = petCareSummary(JSON.parse(localStorage.getItem(storageKey) || "null")); }
          catch { current = petCareSummary(null); }
          return current;
        };
        const save = (state) => {
          current = petCareSummary(state);
          try { localStorage.setItem(storageKey, JSON.stringify(current)); } catch {}
          return current;
        };
        const act = (action) => {
          if (!settings.enabled) return { ok: false, reason: "disabled", state: read() };
          const result = applyPetCareAction(read(), action, { dailyGoal: settings.dailyGoal });
          if (result.ok) save(result.state);
          return result;
        };
        const reset = () => save(defaultPetCareState());
        return { actions: PET_CARE_ACTIONS, act, enabled: () => settings.enabled, read, reset, settings };
      })();
  `;
}
