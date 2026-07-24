export function buildPetSocialRuntimeSource() {
  return String.raw`
      const petSocial = (() => {
        const config = payload.pet.social || { enabled: false, serviceUrl: "https://pet.unreal.ink" };
        const enabled = Boolean(config.enabled && config.serviceUrl);
        const baseUrl = String(config.serviceUrl || "").replace(/\/+$/, "");
        const credentialKey = "codex-theme-studio:pet-social:v1:" + encodeURIComponent(baseUrl);
        let onChange = () => {};

        const initialState = () => ({
          baseUrl,
          profile: null,
          friends: [],
          requests: { incoming: [], outgoing: [] },
          visits: [],
          cursor: 0,
          online: false,
          error: null,
          polling: false,
          syncing: false,
          syncPromise: null,
          lastSyncAt: null,
        });

        const state = () => {
          const current = window.__codexThemeManagerPetSocialState;
          if (!current || current.baseUrl !== baseUrl) window.__codexThemeManagerPetSocialState = initialState();
          return window.__codexThemeManagerPetSocialState;
        };

        const credentials = () => {
          if (!enabled) return null;
          try {
            const value = JSON.parse(localStorage.getItem(credentialKey) || "null");
            return value && typeof value.token === "string" ? value : null;
          } catch {
            return null;
          }
        };

        const saveCredentials = (value) => {
          try {
            if (value) localStorage.setItem(credentialKey, JSON.stringify(value));
            else localStorage.removeItem(credentialKey);
          } catch {
            // Social mode can still work for this session when persistent storage is unavailable.
          }
        };

        const petSnapshot = () => ({
          preset: payload.pet.preset || "native",
          name: payload.pet.name || "Codex 小伙伴",
          speech: payload.pet.speech || "我来串门啦。",
          imageDataUrl: typeof payload.pet.dataUrl === "string" && payload.pet.dataUrl.length <= 1150000 ? payload.pet.dataUrl : null,
        });

        const request = async (path, options = {}) => {
          if (!enabled) throw new Error("当前主题未启用好友服务");
          const auth = credentials();
          const bridge = window.__codexThemeManagerSocialRequest;
          if (typeof bridge !== "function") throw new Error("好友桥接未就绪，请在 Studio 重新应用宠物功能");
          const response = await bridge({
            path,
            method: options.method || "GET",
            token: auth?.token,
            ...(options.body !== undefined ? { body: options.body } : {}),
          }, options.signal);
          const body = response?.body ?? {};
          if (!Number.isInteger(response?.status) || response.status < 200 || response.status >= 300) {
            const error = new Error(body.error || "好友服务请求失败（" + (response?.status || 0) + "）");
            error.status = response?.status || 0;
            error.code = body.code;
            throw error;
          }
          return body;
        };

        const connected = () => Boolean(enabled && credentials());
        const notify = () => {
          try { onChange(state()); } catch { /* UI updates must not stop event polling. */ }
        };

        const refresh = async ({ force = false } = {}) => {
          if (!connected()) return state();
          const current = state();
          if (current.syncing) {
            try { await current.syncPromise; } catch { /* The completed request already recorded its error. */ }
            if (!force) return current;
          }
          current.syncing = true;
          current.syncPromise = (async () => {
            try {
              const [profile, friends, requests, visits] = await Promise.all([
                request("/v1/me"), request("/v1/friends"), request("/v1/friend-requests"), request("/v1/visits"),
              ]);
              Object.assign(current, { profile, friends, requests, visits, online: true, error: null, lastSyncAt: new Date().toISOString() });
            } catch (error) {
              current.online = false;
              current.error = error.message;
              if (error.status === 401) saveCredentials(null);
            } finally {
              current.syncing = false;
              notify();
            }
          })();
          await current.syncPromise;
          current.syncPromise = null;
          return current;
        };

        const heartbeat = async () => {
          if (!connected()) return;
          try {
            const profile = await request("/v1/heartbeat", { method: "POST", body: { pet: petSnapshot() } });
            Object.assign(state(), { profile, online: true, error: null });
          } catch (error) {
            state().online = false;
            state().error = error.message;
          }
          notify();
        };

        const poll = async () => {
          const current = state();
          if (current.polling || !connected()) return;
          current.polling = true;
          while (current.polling && connected()) {
            const controller = new AbortController();
            window.__codexThemeManagerPetSocialAbort = controller;
            try {
              const result = await request("/v1/events?cursor=" + current.cursor + "&timeout=20000", { signal: controller.signal });
              current.cursor = result.cursor || current.cursor;
              current.online = true;
              current.error = null;
              if (result.events?.length) await refresh();
            } catch (error) {
              if (error.name === "AbortError" || !current.polling) break;
              current.online = false;
              current.error = error.message;
              notify();
              await new Promise((resolve) => setTimeout(resolve, 3000));
            }
          }
          current.polling = false;
        };

        const start = async () => {
          if (!enabled || !connected()) {
            notify();
            return;
          }
          await refresh();
          if (!connected()) return;
          clearInterval(window.__codexThemeManagerPetSocialHeartbeat);
          window.__codexThemeManagerPetSocialHeartbeat = setInterval(heartbeat, 30000);
          poll();
        };

        const stop = () => {
          state().polling = false;
          window.__codexThemeManagerPetSocialAbort?.abort();
          delete window.__codexThemeManagerPetSocialAbort;
          clearInterval(window.__codexThemeManagerPetSocialHeartbeat);
          delete window.__codexThemeManagerPetSocialHeartbeat;
        };

        const register = async (displayName) => {
          const result = await request("/v1/register", { method: "POST", body: { displayName, pet: petSnapshot() } });
          saveCredentials({ token: result.token });
          Object.assign(state(), { profile: result.profile, online: true, error: null, cursor: 0 });
          await start();
          notify();
          return result.profile;
        };

        const disconnect = () => {
          stop();
          saveCredentials(null);
          window.__codexThemeManagerPetSocialState = initialState();
          notify();
        };

        const deleteAccount = async () => {
          await request("/v1/me", { method: "DELETE" });
          disconnect();
          return { deleted: true };
        };

        const mutate = async (path, body = {}) => {
          const result = await request(path, { method: "POST", body });
          await refresh({ force: true });
          return result;
        };

        const removeFriend = async (friendId) => {
          const result = await request("/v1/friends/" + encodeURIComponent(friendId), { method: "DELETE" });
          await refresh();
          return result;
        };

        const addFriend = (friendCode) => mutate("/v1/friend-requests", { friendCode });
        const acceptFriend = (id) => mutate("/v1/friend-requests/" + encodeURIComponent(id) + "/accept");
        const declineFriend = (id) => mutate("/v1/friend-requests/" + encodeURIComponent(id) + "/decline");
        const invite = (friendId) => mutate("/v1/visits", { friendId, pet: petSnapshot() });
        const acceptVisit = (id) => mutate("/v1/visits/" + encodeURIComponent(id) + "/accept");
        const declineVisit = (id) => mutate("/v1/visits/" + encodeURIComponent(id) + "/decline");
        const interactVisit = (id, action = "打招呼") => mutate("/v1/visits/" + encodeURIComponent(id) + "/interact", { action });
        const endVisit = (id) => mutate("/v1/visits/" + encodeURIComponent(id) + "/end");

        const incomingActive = () => state().visits.find((visit) => visit.direction === "incoming" && visit.status === "active") || null;
        const outgoingActive = () => state().visits.find((visit) => visit.direction === "outgoing" && ["pending", "active"].includes(visit.status)) || null;
        const activeVisit = () => incomingActive() || state().visits.find((visit) => visit.direction === "outgoing" && visit.status === "active") || null;
        const incomingInvites = () => state().visits.filter((visit) => visit.direction === "incoming" && visit.status === "pending");
        const history = () => state().visits.filter((visit) => ["ended", "declined", "cancelled"].includes(visit.status)).slice(0, 8);
        const visitorPet = () => {
          const incoming = incomingActive();
          const visit = incoming || state().visits.find((item) => item.direction === "outgoing" && item.status === "active") || null;
          if (!visit) return null;
          const pet = incoming ? visit.pet : visit.user?.pet;
          const official = Boolean(!incoming && visit.user?.official);
          const configuredOfficial = official && payload.pet.buddy?.preset && payload.pet.buddy.preset !== "native"
            && payload.pet.buddy?.dataUrl;
          return {
            key: "buddy",
            enabled: true,
            preset: configuredOfficial ? payload.pet.buddy.preset : pet?.preset || "native",
            name: configuredOfficial ? payload.pet.buddy.name : pet?.name || visit.user?.displayName || "好友宠物",
            dataUrl: configuredOfficial ? payload.pet.buddy.dataUrl : pet?.imageDataUrl || null,
            sprite: configuredOfficial ? payload.pet.buddy.sprite || null : null,
            nativeAsset: Boolean(official && !configuredOfficial),
            scale: payload.pet.buddy?.scale ?? 0.74,
            position: payload.pet.buddy?.position || "center",
            motion: payload.pet.buddy?.motion || "breathe",
            speech: configuredOfficial ? payload.pet.buddy.speech : pet?.speech || "我来串门啦。",
            remote: true,
            visitId: visit.id,
            ownerName: visit.user?.displayName || "好友",
            direction: visit.direction,
            interactions: visit.interactions || 0,
            lastInteraction: visit.lastInteraction || null,
          };
        };

        const setOnChange = (callback) => { onChange = typeof callback === "function" ? callback : () => {}; };
        if (typeof window.__codexThemeManagerSocialRequest === "function") state().error = null;
        return {
          acceptFriend, acceptVisit, addFriend, connected, declineFriend, declineVisit, deleteAccount, disconnect, enabled: () => enabled,
          activeVisit, endVisit, history, incomingActive, incomingInvites, interactVisit, invite, outgoingActive, refresh, register,
          removeFriend, setOnChange, start, state, stop, visitorPet,
        };
      })();
  `;
}
