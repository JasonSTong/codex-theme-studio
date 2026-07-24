export function buildPetVisitRuntimeSource() {
  return String.raw`
      const petVisits = (() => {
        const historyKey = "codex-theme-studio:pet-visits:v1:" + String(payload.id || "default");
        const blankVisit = () => ({ status: "away", startedAt: null, interactions: 0 });
        const normalizeVisit = (value) => {
          const status = ["away", "arriving", "visiting", "departing"].includes(value?.status) ? value.status : "away";
          return {
            status,
            startedAt: Number.isFinite(value?.startedAt) ? value.startedAt : null,
            interactions: Number.isInteger(value?.interactions) && value.interactions > 0 ? value.interactions : 0,
          };
        };
        const current = () => {
          const state = getState();
          state.visit = normalizeVisit(state.visit);
          return state.visit;
        };
        const readHistory = () => {
          try {
            const value = JSON.parse(localStorage.getItem(historyKey) || "[]");
            if (!Array.isArray(value)) return [];
            return value
              .filter((entry) => entry && typeof entry === "object")
              .map((entry) => ({
                visitor: typeof entry.visitor === "string" ? entry.visitor.slice(0, 32) : "访客宠物",
                arrivedAt: typeof entry.arrivedAt === "string" ? entry.arrivedAt : "",
                durationSeconds: Number.isFinite(entry.durationSeconds) ? Math.max(0, Math.round(entry.durationSeconds)) : 0,
                interactions: Number.isInteger(entry.interactions) ? Math.max(0, entry.interactions) : 0,
              }))
              .slice(0, 8);
          } catch {
            return [];
          }
        };
        const writeHistory = (history) => {
          try {
            localStorage.setItem(historyKey, JSON.stringify(history.slice(0, 8)));
          } catch {
            // Visit history is optional and remains local when storage is available.
          }
        };
        const available = () => Boolean(payload.pet.buddy?.enabled);
        const active = () => available() && current().status !== "away";
        const invite = () => {
          if (!available()) return { ok: false, reason: "visitor-not-configured" };
          const visit = current();
          if (visit.status !== "away") return { ok: true, alreadyActive: true };
          const state = getState();
          state.visit = { status: "arriving", startedAt: Date.now(), interactions: 0 };
          return { ok: true, alreadyActive: false };
        };
        const settleArrival = () => {
          const visit = current();
          if (visit.status === "arriving") visit.status = "visiting";
          return visit;
        };
        const interact = () => {
          const visit = current();
          if (visit.status === "away" || visit.status === "departing") return false;
          visit.interactions += 1;
          return true;
        };
        const beginDeparture = () => {
          const visit = current();
          if (visit.status === "away") return false;
          visit.status = "departing";
          return true;
        };
        const finishDeparture = () => {
          const state = getState();
          const visit = current();
          if (visit.status === "away") return null;
          const endedAt = Date.now();
          const entry = {
            visitor: payload.pet.buddy?.name || "访客宠物",
            arrivedAt: new Date(visit.startedAt || endedAt).toISOString(),
            durationSeconds: Math.max(0, Math.round((endedAt - (visit.startedAt || endedAt)) / 1000)),
            interactions: visit.interactions,
          };
          writeHistory([entry, ...readHistory()]);
          state.visit = blankVisit();
          return entry;
        };
        const lastVisit = () => readHistory()[0] || null;
        const statusText = () => {
          if (!available()) return "尚未配置访客宠物，请先在 Studio 上传访客形象。";
          const visit = current();
          const name = payload.pet.buddy?.name || "访客宠物";
          if (visit.status === "arriving") return name + " 正在到访。";
          if (visit.status === "visiting") return name + " 正在串门，已互动 " + visit.interactions + " 次。";
          if (visit.status === "departing") return name + " 正在回家。";
          const previous = lastVisit();
          return previous
            ? "等待下次串门。上次互动 " + previous.interactions + " 次，停留 " + previous.durationSeconds + " 秒。"
            : name + " 已准备好，随时可以邀请串门。";
        };
        const resume = () => {
          if (!available()) {
            getState().visit = blankVisit();
            return current();
          }
          const visit = current();
          if (visit.status === "arriving") visit.status = "visiting";
          else if (visit.status === "departing") finishDeparture();
          return current();
        };
        return { active, available, beginDeparture, current, finishDeparture, history: readHistory, interact, invite, lastVisit, resume, settleArrival, statusText };
      })();
  `;
}
