import { buildPetVisitRuntimeSource } from "./pet-visit.mjs";
import { buildPetSocialRuntimeSource } from "./pet-social.mjs";
import { buildPetCareRuntimeSource } from "./pet-care.mjs";

export function buildPetRuntimeSource() {
  return String.raw`
    const petRuntime = (() => {
      const motionLabels = { none: "静止", float: "漂浮", breathe: "呼吸" };
      const motionOrder = ["none", "float", "breathe"];
      const preferenceKey = "codex-theme-studio:pet-preferences:v1:" + String(payload.id || "default");
      const nativeSidecarStateKey = "codex-theme-studio:native-pet-sidecar:v1";
      const nativeSidecarCommandKey = "codex-theme-studio:native-pet-command:v1";
      const quips = [
        "收到，精神拉满。",
        "我在旁边盯着进度。",
        "先别急，慢慢把问题拆开。",
        "今天这段代码会很顺。",
        "休息十秒也算推进。",
      ];

      const readPreferences = () => {
        try {
          const value = JSON.parse(localStorage.getItem(preferenceKey) || "null");
          if (!value || typeof value !== "object") return {};
          return {
            motion: value.motion && typeof value.motion === "object" ? value.motion : {},
          };
        } catch {
          return {};
        }
      };

      const getState = () => {
        const current = window.__codexThemeManagerPetState;
        if (!current || typeof current !== "object" || current.themeId !== payload.id) {
          const stored = readPreferences();
          window.__codexThemeManagerPetState = {
            themeId: payload.id,
            hidden: {},
            motion: stored.motion || {},
            summonedPrimary: false,
            selectedPet: "primary",
            nativeGesture: null,
            visit: { status: "away", startedAt: null, interactions: 0 },
          };
        }
        const state = window.__codexThemeManagerPetState;
        if (!state.hidden || typeof state.hidden !== "object") state.hidden = {};
        if (!state.motion || typeof state.motion !== "object") state.motion = {};
        state.summonedPrimary = Boolean(state.summonedPrimary);
        state.selectedPet = state.selectedPet === "buddy" ? "buddy" : "primary";
        if (state.nativeGesture && typeof state.nativeGesture !== "object") state.nativeGesture = null;
        return state;
      };

      ${buildPetVisitRuntimeSource()}
      petVisits.resume();
      ${buildPetSocialRuntimeSource()}
      ${buildPetCareRuntimeSource()}

      const savePreferences = () => {
        const state = getState();
        try {
          localStorage.setItem(preferenceKey, JSON.stringify({ motion: state.motion }));
        } catch {
          // Codex may disable storage in a future renderer; pet controls should still work for this session.
        }
      };

      const configuredPets = () => {
        const remoteVisitor = petSocial.visitorPet();
        return [
          remoteVisitor || { key: "buddy", ...payload.pet.buddy, enabled: petVisits.active() },
        ].filter((pet) => pet.enabled);
      };

      const publishNativeSidecar = () => {
        const visitor = configuredPets()[0] || null;
        const notifications = petSocial.incomingInvites().length + petSocial.state().requests.incoming.length;
        const care = petCare.read();
        const snapshot = {
          themeId: payload.id,
          notifications,
          selfUserId: petSocial.state().profile?.id || null,
          skin: payload.pet.preset && payload.pet.preset !== "native" && payload.pet.dataUrl ? {
            preset: payload.pet.preset,
            name: payload.pet.name || "我的宠物",
            imageDataUrl: payload.pet.dataUrl,
          } : null,
          care: petCare.enabled() && petCare.settings.showStatus ? {
            enabled: true,
            level: care.level,
            summary: care.summary,
            mood: care.mood,
            todayActions: care.today.actions,
            dailyGoal: petCare.settings.dailyGoal,
          } : null,
          gesture: getState().nativeGesture || null,
          visitor: visitor ? {
            preset: visitor.preset || "native",
            name: visitor.name || "好友宠物",
            speech: visitor.speech || "我来串门啦。",
            imageDataUrl: visitor.dataUrl || null,
            nativeAsset: Boolean(visitor.nativeAsset),
            direction: visitor.direction || "incoming",
            interactions: visitor.interactions || 0,
            lastInteraction: visitor.lastInteraction || null,
            visitId: visitor.visitId || (petVisits.active() ? "local" : ""),
          } : null,
          updatedAt: Date.now(),
        };
        try {
          localStorage.setItem(nativeSidecarStateKey, JSON.stringify(snapshot));
        } catch {
          // The friend panel remains usable if the overlay storage channel is unavailable.
        }
        return snapshot;
      };

      const queueNativeGesture = (action) => {
        const motion = {
          pat: "pat",
          feed: "feed",
          clean: "ready",
          play: "play",
          rest: "resting",
        }[action] || action || "pat";
        const durationMs = {
          pat: 6000,
          feed: 7000,
          clean: 6000,
          play: 8000,
          rest: 10000,
        }[action] || 6000;
        getState().nativeGesture = {
          id: crypto.randomUUID?.() || String(Date.now()) + "-" + Math.random().toString(36).slice(2),
          action,
          motion,
          durationMs,
          at: Date.now(),
        };
        publishNativeSidecar();
      };

      const closeMenu = () => {
        const menu = document.getElementById("ctm-pet-context-menu");
        if (menu) {
          menu.hidden = true;
          menu.dataset.ctmOpen = "false";
        }
        for (const figure of document.querySelectorAll("#ctm-native-pet-slot [data-ctm-pet-selected]")) {
          delete figure.dataset.ctmPetSelected;
        }
        const dismiss = window.__codexThemeManagerPetMenuDismiss;
        if (dismiss) {
          delete window.__codexThemeManagerPetMenuDismiss;
          dismiss();
        }
      };

      const bindMenuDismiss = (menu) => {
        window.__codexThemeManagerPetMenuDismiss?.();
        const onPointerDown = (event) => { if (!menu.contains(event.target)) closeMenu(); };
        const onKeyDown = (event) => { if (event.key === "Escape") closeMenu(); };
        document.addEventListener("pointerdown", onPointerDown, true);
        document.addEventListener("keydown", onKeyDown, true);
        window.__codexThemeManagerPetMenuDismiss = () => {
          document.removeEventListener("pointerdown", onPointerDown, true);
          document.removeEventListener("keydown", onKeyDown, true);
        };
      };

      const selectPet = (petSlot, targetKey) => {
        if (!petSlot) return null;
        const figure = petSlot.querySelector('[data-ctm-pet="' + targetKey + '"]')
          || petSlot.querySelector("[data-ctm-pet]");
        if (!figure) return null;
        const state = getState();
        state.selectedPet = figure.dataset.ctmPet;
        for (const candidate of petSlot.querySelectorAll("[data-ctm-pet-selected]")) {
          delete candidate.dataset.ctmPetSelected;
        }
        figure.dataset.ctmPetSelected = "true";
        return figure;
      };

      const speak = (petSlot, text, options = {}) => {
        if (!petSlot) return;
        const speech = petSlot.querySelector(".ctm-pet-speech");
        if (speech) speech.textContent = text;
        const target = options.target || null;
        if (target) selectPet(petSlot, target.dataset.ctmPet || "primary");
        petSlot.dataset.ctmSpeaking = "true";
        petSlot.dataset.ctmInteracting = String(Boolean(options.interacting));
        petSlot.dataset.ctmPetting = String(Boolean(options.petting));
        clearTimeout(window.__codexThemeManagerPetSpeechTimer);
        window.__codexThemeManagerPetSpeechTimer = setTimeout(() => {
          if (!petSlot.isConnected) return;
          petSlot.dataset.ctmSpeaking = "false";
          petSlot.dataset.ctmInteracting = "false";
          petSlot.dataset.ctmPetting = "false";
        }, options.duration ?? (options.interacting ? 2400 : 1800));
      };

      const applyState = (petSlot) => {
        publishNativeSidecar();
        if (!petSlot) return;
        const state = getState();
        petSlot.dataset.ctmVisitStatus = petSocial.activeVisit() ? "visiting" : petVisits.current().status;
        for (const figure of petSlot.querySelectorAll("[data-ctm-pet]")) {
          const key = figure.dataset.ctmPet;
          const override = state.motion[key];
          if (override && motionLabels[override]) figure.dataset.ctmPetMotion = override;
          figure.dataset.ctmPetSessionHidden = String(Boolean(state.hidden[key]));
          if (key === state.selectedPet) figure.dataset.ctmPetSelected = "true";
          else delete figure.dataset.ctmPetSelected;
        }
        const visit = petSlot.querySelector('[data-ctm-pet-action="visit"]');
        if (visit) visit.textContent = petSocial.activeVisit() || petVisits.active() ? "互动" : "串门";
      };

      const closeFriendPanel = () => {
        const panel = document.getElementById("ctm-friend-panel");
        const entry = document.getElementById("ctm-friend-entry");
        if (panel) {
          panel.hidden = true;
          panel.dataset.ctmOpen = "false";
        }
        if (entry) {
          entry.dataset.ctmOpen = "false";
          entry.setAttribute("aria-expanded", "false");
        }
      };

      const friendButton = (action, label, data = {}, disabled = false) => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.ctmFriendAction = action;
        for (const [key, value] of Object.entries(data)) button.dataset[key] = value;
        button.textContent = label;
        button.disabled = disabled;
        return button;
      };

      const socialRow = (title, detail, actions = []) => {
        const row = document.createElement("div");
        row.className = "ctm-social-row";
        const copy = document.createElement("span");
        const strong = document.createElement("strong");
        strong.textContent = title;
        const small = document.createElement("small");
        small.textContent = detail;
        copy.append(strong, small);
        const controls = document.createElement("div");
        controls.append(...actions);
        row.append(copy, controls);
        return row;
      };

      const socialSection = (label, items) => {
        const section = document.createElement("section");
        section.className = "ctm-social-section";
        const heading = document.createElement("span");
        heading.textContent = label;
        section.append(heading, ...items);
        return section;
      };

      const careMetric = (label, key, value) => {
        const row = document.createElement("div");
        row.className = "ctm-care-metric";
        row.dataset.metric = key;
        const copy = document.createElement("span");
        copy.textContent = label;
        const output = document.createElement("strong");
        output.textContent = String(value);
        const track = document.createElement("i");
        const fill = document.createElement("b");
        fill.style.width = Math.max(0, Math.min(100, value)) + "%";
        track.append(fill);
        row.append(copy, output, track);
        return row;
      };

      const renderCarePanel = (host) => {
        host.replaceChildren();
        clearTimeout(window.__codexThemeManagerPetCareTimer);
        if (!petCare.enabled()) {
          const note = document.createElement("p");
          note.textContent = "成长记录已关闭，原生宠物和好友功能仍可独立使用。";
          host.append(note);
          return;
        }
        const care = petCare.read();
        const heading = document.createElement("div");
        heading.className = "ctm-care-heading";
        const identity = document.createElement("span");
        const level = document.createElement("strong");
        level.textContent = "Lv." + care.level;
        const summary = document.createElement("small");
        summary.textContent = care.summary + " · 连续陪伴 " + care.streakDays + " 天";
        identity.append(level, summary);
        const daily = document.createElement("em");
        daily.textContent = "今日 " + Math.min(care.today.actions, petCare.settings.dailyGoal) + "/" + petCare.settings.dailyGoal;
        daily.dataset.complete = String(care.today.completed);
        heading.append(identity, daily);

        const progress = document.createElement("div");
        progress.className = "ctm-care-level-progress";
        progress.setAttribute("aria-label", "等级经验 " + care.levelXp + "%");
        const progressFill = document.createElement("i");
        progressFill.style.width = (care.level >= 99 ? 100 : care.levelXp) + "%";
        progress.append(progressFill);

        const metrics = document.createElement("div");
        metrics.className = "ctm-care-metrics";
        metrics.append(
          careMetric("心情", "mood", care.mood),
          careMetric("饱腹", "fullness", care.fullness),
          careMetric("清洁", "cleanliness", care.cleanliness),
          careMetric("活力", "energy", care.energy),
        );

        const feedback = document.createElement("p");
        feedback.className = "ctm-care-feedback";
        feedback.textContent = getState().careMessage || "点击原生宠物会记为摸摸；其他照顾动作在这里完成。";

        const actions = document.createElement("div");
        actions.className = "ctm-care-actions";
        let shortestCooldown = Infinity;
        for (const key of ["feed", "clean", "play", "rest"]) {
          const definition = petCare.actions[key];
          const remaining = Math.max(0, (care.cooldowns[key] || 0) - Date.now());
          const label = remaining > 0 ? definition.label + " " + Math.ceil(remaining / 1000) + "s" : definition.label;
          actions.append(friendButton("care-" + key, label, {}, remaining > 0));
          if (remaining > 0) shortestCooldown = Math.min(shortestCooldown, remaining);
        }
        if (Number.isFinite(shortestCooldown)) {
          window.__codexThemeManagerPetCareTimer = setTimeout(() => {
            if (document.getElementById("ctm-friend-panel")?.dataset.ctmOpen === "true") ensureFriendPanel();
          }, Math.min(shortestCooldown + 40, 30_100));
        }

        const recent = care.history.slice(0, 3);
        host.append(heading, progress, metrics, feedback, actions);
        if (recent.length) {
          host.append(socialSection("最近互动", recent.map((entry) => socialRow(
            entry.label,
            "+" + entry.xp + " XP · " + new Date(entry.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          ))));
        }
      };

      const renderSocialPanel = (host) => {
        host.replaceChildren();
        if (!petSocial.enabled()) {
          const note = document.createElement("p");
          note.textContent = "当前主题未启用好友服务，仍可使用下方本地访客预览。";
          host.append(note);
          return;
        }
        const social = petSocial.state();
        if (!petSocial.connected()) {
          const intro = document.createElement("p");
          intro.textContent = social.error || "创建本机身份后即可添加好友并发送串门邀请。";
          const connect = document.createElement("div");
          connect.className = "ctm-social-connect";
          const name = document.createElement("input");
          name.type = "text";
          name.maxLength = 32;
          name.placeholder = "你的显示名称";
          name.value = payload.pet.name || "Codex 用户";
          name.dataset.ctmSocialName = "true";
          connect.append(name, friendButton("social-register", "创建身份"));
          host.append(intro, connect);
          return;
        }

        const profile = social.profile;
        const profileActions = [friendButton("social-copy-code", "复制好友码")];
        host.append(socialRow(profile?.displayName || "Codex 用户", (social.online ? "在线 · " : "连接中 · ") + (profile?.friendCode || ""), profileActions));
        if (social.error) {
          const error = document.createElement("p");
          error.className = "ctm-social-error";
          error.textContent = social.error;
          host.append(error);
        }

        const add = document.createElement("div");
        add.className = "ctm-social-connect";
        const code = document.createElement("input");
        code.type = "text";
        code.maxLength = 16;
        code.placeholder = "输入好友码 · 官方 CODEXPET";
        if (!social.friends.length && !social.requests.outgoing.length) code.value = "CODEXPET";
        code.autocapitalize = "characters";
        code.dataset.ctmFriendCode = "true";
        add.append(code, friendButton("social-add-friend", "添加好友"));
        host.append(add);

        if (social.requests.incoming.length) {
          host.append(socialSection("好友申请", social.requests.incoming.map((request) => socialRow(
            request.user.displayName,
            "请求添加你为好友",
            [
              friendButton("social-accept-friend", "接受", { requestId: request.id }),
              friendButton("social-decline-friend", "忽略", { requestId: request.id }),
            ],
          ))));
        }

        const incomingInvites = petSocial.incomingInvites();
        if (incomingInvites.length) {
          host.append(socialSection("串门邀请", incomingInvites.map((visit) => socialRow(
            visit.user.displayName,
            (visit.pet?.name || "好友宠物") + " 想来串门",
            [
              friendButton("social-accept-visit", "接待", { visitId: visit.id }),
              friendButton("social-decline-visit", "婉拒", { visitId: visit.id }),
            ],
          ))));
        }

        const incomingActive = petSocial.incomingActive();
        if (incomingActive) {
          host.append(socialSection("正在串门", [socialRow(
            incomingActive.pet?.name || incomingActive.user.displayName,
            incomingActive.user.displayName + " · 已互动 " + incomingActive.interactions + " 次"
              + (incomingActive.lastInteraction?.action ? " · 最近“" + incomingActive.lastInteraction.action + "”" : ""),
            [
              friendButton("social-interact-visit", "互动", { visitId: incomingActive.id }),
              friendButton("social-end-visit", "送客", { visitId: incomingActive.id }),
            ],
          )]));
        }

        const outgoing = petSocial.outgoingActive();
        if (outgoing) {
          host.append(socialSection("我的宠物", [socialRow(
            "正在拜访 " + outgoing.user.displayName,
            outgoing.status === "pending"
              ? "等待对方接待"
              : (outgoing.user.official ? "官方已接待 · " : "") + "已互动 " + outgoing.interactions + " 次"
                + (outgoing.lastInteraction?.action ? " · 最近“" + outgoing.lastInteraction.action + "”" : ""),
            outgoing.status === "pending"
              ? [friendButton("social-end-visit", "取消", { visitId: outgoing.id })]
              : [
                  friendButton("social-interact-visit", "互动", { visitId: outgoing.id }),
                  friendButton("social-end-visit", "回家", { visitId: outgoing.id }),
                ],
          )]));
        }

        const visitBusy = Boolean(incomingActive || outgoing || incomingInvites.length);
        if (social.friends.length) {
          host.append(socialSection("好友", social.friends.map((friend) => socialRow(
            friend.displayName + (friend.official ? " · 官方" : ""),
            (friend.online ? "在线" : "离线") + " · " + (friend.pet?.name || "Codex 小伙伴"),
            [
              friendButton("social-invite", "串门", { friendId: friend.id }, visitBusy),
              friendButton("social-remove-friend", "删除", { friendId: friend.id, friendName: friend.displayName }),
            ],
          ))));
        } else {
          const empty = document.createElement("p");
          empty.textContent = "还没有好友。官方好友码 CODEXPET，可直接添加体验。";
          host.append(empty);
        }

        const history = petSocial.history().slice(0, 3);
        if (history.length) {
          host.append(socialSection("最近串门", history.map((visit) => socialRow(
            visit.user.displayName,
            "互动 " + visit.interactions + " 次 · " + (visit.durationSeconds || 0) + " 秒",
          ))));
        }
        const accountActions = document.createElement("div");
        accountActions.className = "ctm-social-account-actions";
        accountActions.append(
          friendButton("social-refresh", "刷新"),
          friendButton("social-disconnect", "忘记本机身份"),
          friendButton("social-delete-account", "删除身份"),
        );
        host.append(accountActions);
      };

      const renderLocalVisitPanel = (host) => {
        host.replaceChildren();
        const status = document.createElement("p");
        status.textContent = petVisits.statusText();
        host.append(status);
        const history = petVisits.history().slice(0, 3);
        if (history.length) {
          const list = document.createElement("ol");
          for (const entry of history) {
            const item = document.createElement("li");
            item.textContent = "互动 " + entry.interactions + " 次 · 停留 " + entry.durationSeconds + " 秒";
            list.append(item);
          }
          host.append(socialSection("本地记录", [list]));
        }
        const actions = document.createElement("div");
        actions.className = "ctm-friend-actions";
        actions.append(
          friendButton("visit", petVisits.available() ? (petVisits.active() ? "访客已到访" : "本地访客到访") : "未配置本地访客", {}, !petVisits.available() || petVisits.active()),
          friendButton("meet", "本地互动", {}, !petVisits.available()),
          friendButton("send", "本地送客", {}, !petVisits.active()),
          friendButton("close", "关闭"),
        );
        host.append(actions);
      };

      const ensureFriendPanel = () => {
        let panel = document.getElementById("ctm-friend-panel");
        if (!panel) {
          panel = document.createElement("aside");
          panel.id = "ctm-friend-panel";
          panel.hidden = true;
          panel.setAttribute("role", "dialog");
          panel.setAttribute("aria-label", "宠物中心");
          panel.innerHTML = '<header><strong>宠物中心</strong><span data-ctm-social-status></span></header><section class="ctm-care-body" data-ctm-care-body></section><details class="ctm-social-details"><summary>好友与串门</summary><div class="ctm-social-body" data-ctm-social-body></div></details><details class="ctm-local-visit"><summary>本地访客预览</summary><div data-ctm-local-visit-body></div></details>';
          document.body.append(panel);
        }
        const social = petSocial.state();
        const status = panel.querySelector("[data-ctm-social-status]");
        if (status) {
          status.textContent = !petSocial.enabled() ? "本地模式" : !petSocial.connected() ? "未连接" : social.online ? "在线" : "离线";
          status.dataset.online = String(Boolean(petSocial.connected() && social.online));
        }
        renderCarePanel(panel.querySelector("[data-ctm-care-body]"));
        renderSocialPanel(panel.querySelector("[data-ctm-social-body]"));
        renderLocalVisitPanel(panel.querySelector("[data-ctm-local-visit-body]"));
        return panel;
      };

      const toggleFriendPanel = () => {
        const entry = document.getElementById("ctm-friend-entry");
        const panel = ensureFriendPanel();
        const open = panel.dataset.ctmOpen !== "true";
        panel.hidden = !open;
        panel.dataset.ctmOpen = String(open);
        if (entry) {
          entry.dataset.ctmOpen = String(open);
          entry.setAttribute("aria-expanded", String(open));
        }
      };

      const inviteVisitor = () => {
        const result = petVisits.invite();
        if (!result.ok) {
          const slot = document.getElementById("ctm-native-pet-slot");
          speak(slot, "先在 Studio 配置访客宠物，再邀请它来串门。", { duration: 2400 });
          ensureFriendPanel();
          return false;
        }
        if (result.alreadyActive) return true;
        applyShell();
        requestAnimationFrame(() => {
          const slot = document.getElementById("ctm-native-pet-slot");
          applyState(slot);
          const visitor = slot?.querySelector('[data-ctm-pet="buddy"]') || null;
          speak(slot, (payload.pet.buddy?.name || "访客宠物") + " 来串门了。", { target: visitor, interacting: true, duration: 2400 });
        });
        clearTimeout(window.__codexThemeManagerPetVisitTimer);
        window.__codexThemeManagerPetVisitTimer = setTimeout(() => {
          petVisits.settleArrival();
          applyState(document.getElementById("ctm-native-pet-slot"));
          ensureFriendPanel();
        }, 720);
        return true;
      };

      const interactWithVisitor = () => {
        if (!petVisits.active() && !inviteVisitor()) return;
        petVisits.interact();
        petCare.act("visit");
        publishNativeSidecar();
        const slot = document.getElementById("ctm-native-pet-slot");
        const visitor = slot?.querySelector('[data-ctm-pet="buddy"]') || null;
        speak(slot, payload.pet.interaction.speech || "碰个面，继续开工。", { target: visitor, interacting: true, duration: 2500 });
        ensureFriendPanel();
      };

      const sendVisitorHome = () => {
        if (!petVisits.beginDeparture()) return;
        const slot = document.getElementById("ctm-native-pet-slot");
        applyState(slot);
        const visitorName = payload.pet.buddy?.name || "访客宠物";
        speak(slot, visitorName + "：下次再来串门。", { target: slot?.querySelector('[data-ctm-pet="buddy"]') || null, duration: 1600 });
        clearTimeout(window.__codexThemeManagerPetVisitTimer);
        window.__codexThemeManagerPetVisitTimer = setTimeout(() => {
          petVisits.finishDeparture();
          applyShell();
          ensureFriendPanel();
        }, 760);
      };

      const interactWithSocialPet = async (action = "打招呼") => {
        const visit = petSocial.activeVisit();
        if (!visit) return false;
        await petSocial.interactVisit(visit.id, action);
        petCare.act("visit");
        publishNativeSidecar();
        const slot = document.getElementById("ctm-native-pet-slot");
        const visitor = slot?.querySelector('[data-ctm-pet="buddy"]') || null;
        speak(slot, payload.pet.interaction.speech || "碰个面，继续开工。", { target: visitor, interacting: true, duration: 2500 });
        ensureFriendPanel();
        return true;
      };

      const runCareAction = (action, { refreshPanel = false } = {}) => {
        const result = petCare.act(action);
        const state = getState();
        if (!result.ok && result.reason === "disabled") state.careMessage = "成长记录已在 Studio 中关闭。";
        else if (!result.ok && result.reason === "cooldown") state.careMessage = PET_CARE_ACTIONS[action].label + "还要等 " + Math.ceil(result.remainingMs / 1000) + " 秒。";
        else if (result.ok) state.careMessage = result.goalCompleted
          ? result.label + "完成，获得 " + result.gainedXp + " XP；今日陪伴目标已达成。"
          : result.label + "完成，获得 " + result.gainedXp + " XP。";
        queueNativeGesture(action);
        if (refreshPanel || document.getElementById("ctm-friend-panel")?.dataset.ctmOpen === "true") ensureFriendPanel();
        return result;
      };

      const sendRemoteVisitorHome = async () => {
        const visit = petSocial.incomingActive();
        if (!visit) return false;
        const slot = document.getElementById("ctm-native-pet-slot");
        if (slot) slot.dataset.ctmVisitStatus = "departing";
        speak(slot, (visit.pet?.name || "好友宠物") + "：下次再来串门。", { target: slot?.querySelector('[data-ctm-pet="buddy"]') || null, duration: 1600 });
        await new Promise((resolve) => setTimeout(resolve, 720));
        await petSocial.endVisit(visit.id);
        applyShell();
        ensureFriendPanel();
        return true;
      };

      const runAction = (action, targetKey = null) => {
        const petSlot = document.getElementById("ctm-native-pet-slot");
        const state = getState();
        const resolvedKey = targetKey || state.selectedPet || "primary";
        const figure = petSlot?.querySelector('[data-ctm-pet="' + resolvedKey + '"]')
          || petSlot?.querySelector("[data-ctm-pet]") || null;
        const actualKey = figure?.dataset.ctmPet || resolvedKey;
        const name = figure?.dataset.ctmPetName || "小伙伴";
        if (action === "friend") {
          toggleFriendPanel();
          return;
        }
        if (action === "visit") {
          if (petSocial.activeVisit()) interactWithSocialPet().catch(() => ensureFriendPanel());
          else if (petSocial.enabled()) toggleFriendPanel();
          else if (petVisits.active()) interactWithVisitor();
          else inviteVisitor();
          return;
        }
        if (action === "send") {
          if (petSocial.incomingActive()) sendRemoteVisitorHome().catch(() => ensureFriendPanel());
          else sendVisitorHome();
          return;
        }
        if (action === "pat") {
          runCareAction("pat");
          if (petSlot) speak(petSlot, name + "：摸到了，继续开工。", { target: figure, petting: true });
          if (actualKey === "buddy" && petSocial.activeVisit()) interactWithSocialPet("摸摸").catch(() => ensureFriendPanel());
          return;
        }
        if (!petSlot) return;
        if (action === "say") {
          const pool = [figure?.dataset.ctmPetSpeech, petSlot.dataset.ctmInteractionSpeech, ...quips].filter(Boolean);
          speak(petSlot, pool[Math.floor(Math.random() * pool.length)] || "我在。", { target: figure });
          return;
        }
        if (action === "motion" && figure) {
          const current = state.motion[actualKey] || figure.dataset.ctmPetMotion || "none";
          const next = motionOrder[(Math.max(0, motionOrder.indexOf(current)) + 1) % motionOrder.length];
          state.motion[actualKey] = next;
          savePreferences();
          applyState(petSlot);
          speak(petSlot, name + " 切到" + motionLabels[next] + "模式。", { target: figure });
          return;
        }
        if (action === "hide" && figure) {
          state.hidden[actualKey] = true;
          applyState(petSlot);
          speak(petSlot, name + " 先躲一下，马上回来。", { duration: 1800 });
          if (!window.__codexThemeManagerPetHideTimers) window.__codexThemeManagerPetHideTimers = {};
          clearTimeout(window.__codexThemeManagerPetHideTimers[actualKey]);
          window.__codexThemeManagerPetHideTimers[actualKey] = setTimeout(() => {
            const nextState = getState();
            nextState.hidden[actualKey] = false;
            const nextSlot = document.getElementById("ctm-native-pet-slot");
            applyState(nextSlot);
            speak(nextSlot, name + " 回来了。", { duration: 1500 });
          }, 8000);
        }
      };

      const ensureMenu = () => {
        let menu = document.getElementById("ctm-pet-context-menu");
        if (!menu) {
          menu = document.createElement("div");
          menu.id = "ctm-pet-context-menu";
          menu.hidden = true;
          menu.tabIndex = -1;
          menu.setAttribute("role", "menu");
          document.body.append(menu);
        }
        if (menu.dataset.ctmBound !== "true") {
          menu.addEventListener("click", (event) => {
            const button = event.target?.closest?.("button[data-ctm-pet-action]");
            if (!button || button.disabled) return;
            runAction(button.dataset.ctmPetAction, menu.dataset.ctmPetTarget || "primary");
            closeMenu();
          });
          menu.addEventListener("contextmenu", (event) => event.preventDefault());
          menu.dataset.ctmBound = "true";
        }
        return menu;
      };

      const showMenu = (event, petSlot) => {
        event.preventDefault();
        event.stopPropagation();
        closeFriendPanel();
        const directFigure = event.target?.closest?.("[data-ctm-pet]");
        const figure = directFigure && petSlot.contains(directFigure)
          ? directFigure
          : petSlot.querySelector('[data-ctm-pet]:not([data-ctm-pet-session-hidden="true"])');
        if (!figure) return;
        const name = figure.dataset.ctmPetName || "小伙伴";
        const menu = ensureMenu();
        const button = (action, label, disabled = false) => {
          const item = document.createElement("button");
          item.type = "button";
          item.dataset.ctmPetAction = action;
          item.setAttribute("role", "menuitem");
          item.textContent = label;
          item.disabled = disabled;
          return item;
        };
        menu.dataset.ctmPetTarget = figure.dataset.ctmPet;
        const remoteVisit = petSocial.activeVisit();
        menu.replaceChildren(
          button("pat", "摸摸 " + name),
          button("friend", "打开串门面板"),
          button("visit", remoteVisit || petVisits.active() ? "和访客一起互动" : "选择好友串门", !remoteVisit && !petSocial.enabled() && !petVisits.available()),
          button("send", "送访客回家", !remoteVisit && !petVisits.active()),
          button("say", "换一句话"),
          button("motion", "切换动作"),
          button("hide", "暂时隐藏（8 秒）"),
        );
        menu.hidden = false;
        menu.dataset.ctmOpen = "true";
        menu.style.left = "0px";
        menu.style.top = "0px";
        const margin = 8;
        const rect = menu.getBoundingClientRect();
        menu.style.left = Math.max(margin, Math.min(event.clientX, window.innerWidth - rect.width - margin)) + "px";
        menu.style.top = Math.max(margin, Math.min(event.clientY, window.innerHeight - rect.height - margin)) + "px";
        selectPet(petSlot, figure.dataset.ctmPet);
        menu.focus?.({ preventScroll: true });
        bindMenuDismiss(menu);
      };

      const contextMenuHandler = (event) => showMenu(event, event.currentTarget);

      const runFriendAction = async (action, data = {}) => {
        if (action === "close") {
          closeFriendPanel();
          return;
        }
        try {
          if (action.startsWith("care-")) runCareAction(action.slice(5), { refreshPanel: true });
          else if (action === "visit") inviteVisitor();
          else if (action === "meet") interactWithVisitor();
          else if (action === "send") sendVisitorHome();
          else if (action === "social-register") {
            const value = document.querySelector("[data-ctm-social-name]")?.value?.trim();
            if (!value) throw new Error("请输入显示名称");
            await petSocial.register(value);
          } else if (action === "social-copy-code") {
            const code = petSocial.state().profile?.friendCode;
            if (!code) throw new Error("好友码尚未生成");
            await navigator.clipboard.writeText(code);
          } else if (action === "social-add-friend") {
            const code = document.querySelector("[data-ctm-friend-code]")?.value?.trim();
            if (!code) throw new Error("请输入好友码");
            await petSocial.addFriend(code);
          } else if (action === "social-accept-friend") await petSocial.acceptFriend(data.requestId);
          else if (action === "social-decline-friend") await petSocial.declineFriend(data.requestId);
          else if (action === "social-invite") await petSocial.invite(data.friendId);
          else if (action === "social-remove-friend") {
            const accepted = window.confirm("确定删除好友“" + (data.friendName || "该好友") + "”吗？进行中的串门也会结束。");
            if (accepted) await petSocial.removeFriend(data.friendId);
          }
          else if (action === "social-accept-visit") {
            await petSocial.acceptVisit(data.visitId);
            applyShell();
            const slot = document.getElementById("ctm-native-pet-slot");
            if (slot) slot.dataset.ctmVisitStatus = "arriving";
            clearTimeout(window.__codexThemeManagerPetVisitTimer);
            window.__codexThemeManagerPetVisitTimer = setTimeout(() => applyState(document.getElementById("ctm-native-pet-slot")), 720);
          } else if (action === "social-decline-visit") await petSocial.declineVisit(data.visitId);
          else if (action === "social-interact-visit") await interactWithSocialPet();
          else if (action === "social-end-visit") {
            const incoming = petSocial.incomingActive();
            if (incoming?.id === data.visitId) await sendRemoteVisitorHome();
            else await petSocial.endVisit(data.visitId);
          } else if (action === "social-refresh") await petSocial.refresh();
          else if (action === "social-delete-account") {
            const accepted = window.confirm("确定删除服务端身份吗？好友、申请和串门记录都会被清理，且无法恢复。");
            if (accepted) {
              await petSocial.deleteAccount();
              applyShell();
            }
          }
          else if (action === "social-disconnect") {
            petSocial.disconnect();
            applyShell();
          }
          petSocial.state().error = null;
        } catch (error) {
          petSocial.state().error = error.message || "好友服务操作失败";
        }
        ensureFriendPanel();
      };

      const mountFriendEntry = ({ controlsHost, visibleControls, enabled }) => {
        let entry = document.getElementById("ctm-friend-entry");
        if (!enabled) {
          entry?.remove();
          closeFriendPanel();
          return null;
        }
        if (!entry) {
          entry = document.createElement("button");
          entry.id = "ctm-friend-entry";
          entry.type = "button";
          entry.textContent = "串门";
          entry.setAttribute("aria-haspopup", "dialog");
          entry.setAttribute("title", "邀请访客宠物串门");
        }
        const parent = controlsHost || document.body;
        if (entry.parentElement !== parent) {
          if (controlsHost && visibleControls[0]?.parentElement === controlsHost) controlsHost.insertBefore(entry, visibleControls[0]);
          else parent.append(entry);
        }
        entry.hidden = false;
        const inviteCount = petSocial.incomingInvites().length + petSocial.state().requests.incoming.length;
        entry.textContent = inviteCount ? "好友 " + inviteCount : petSocial.enabled() ? "好友" : "串门";
        entry.dataset.ctmOnline = String(Boolean(petSocial.connected() && petSocial.state().online));
        entry.dataset.ctmInline = String(Boolean(controlsHost));
        entry.setAttribute("aria-expanded", String(document.getElementById("ctm-friend-panel")?.dataset.ctmOpen === "true"));
        return entry;
      };

      const createSlot = () => {
        const slot = document.createElement("section");
        slot.id = "ctm-native-pet-slot";
        slot.setAttribute("aria-label", "Codex 宠物");
        const title = document.createElement("strong");
        title.className = "ctm-pet-title";
        const dropzone = document.createElement("div");
        dropzone.className = "ctm-pet-dropzone";
        const speech = document.createElement("span");
        speech.className = "ctm-pet-speech";
        const stage = document.createElement("div");
        stage.className = "ctm-pet-stage";
        const actions = document.createElement("div");
        actions.className = "ctm-pet-actions";
        actions.setAttribute("aria-label", "宠物操作");
        for (const [action, label] of [["pat", "摸摸"], ["say", "对话"], ["visit", "串门"], ["motion", "动作"]]) {
          const button = document.createElement("button");
          button.type = "button";
          button.dataset.ctmPetAction = action;
          button.textContent = label;
          actions.append(button);
        }
        dropzone.append(speech, stage);
        slot.append(title, dropzone, actions);
        slot.addEventListener("click", (event) => {
          const action = event.target?.closest?.("button[data-ctm-pet-action]");
          if (action && slot.contains(action)) {
            event.preventDefault();
            event.stopPropagation();
            runAction(action.dataset.ctmPetAction, getState().selectedPet);
            return;
          }
          const figure = event.target?.closest?.("[data-ctm-pet]");
          if (!figure || !slot.contains(figure)) return;
          const interactive = slot.dataset.ctmDuo === "true" && slot.dataset.ctmInteractionEnabled === "true";
          speak(slot, interactive ? slot.dataset.ctmInteractionSpeech : figure.dataset.ctmPetSpeech, {
            target: figure,
            interacting: interactive,
          });
          if (figure.dataset.ctmPet === "buddy" && petSocial.activeVisit()) {
            interactWithSocialPet("点击互动").catch(() => ensureFriendPanel());
          }
        });
        slot.addEventListener("keydown", (event) => {
          const figure = event.target?.closest?.("[data-ctm-pet]");
          if (!figure || !slot.contains(figure) || !["Enter", " "].includes(event.key)) return;
          event.preventDefault();
          runAction("pat", figure.dataset.ctmPet);
        });
        slot.addEventListener("contextmenu", contextMenuHandler);
        slot.__codexThemeManagerPetContextMenuHandler = contextMenuHandler;
        return slot;
      };

      const mountSlot = ({ rightSidebarActive, rightSidebar, scrollHost }) => {
        let slot = document.getElementById("ctm-native-pet-slot");
        slot?.remove();
        closeMenu();
        publishNativeSidecar();
        return null;
        /* Legacy renderer retained for theme-file compatibility; visitors now render beside the native avatar overlay.
        const visiblePets = configuredPets();
        if (!rightSidebarActive || !visiblePets.length || !rightSidebar || !scrollHost) {
          slot?.remove();
          closeMenu();
          return null;
        }
        if (!slot) slot = createSlot();
        const state = getState();
        if (!visiblePets.some((pet) => pet.key === state.selectedPet)) state.selectedPet = visiblePets[0].key;
        slot.dataset.ctmDuo = String(visiblePets.length > 1);
        slot.dataset.ctmInteractionEnabled = String(payload.pet.interaction.enabled);
        slot.dataset.ctmInteractionSpeech = payload.pet.interaction.speech;
        const visibleVisitor = visiblePets.find((pet) => pet.key === "buddy");
        slot.querySelector(".ctm-pet-title").textContent = visiblePets.length > 1
          ? (visibleVisitor?.name || "访客宠物") + "来串门"
          : visiblePets[0].name;
        const dropzone = slot.querySelector(".ctm-pet-dropzone");
        const stage = dropzone.querySelector(".ctm-pet-stage");
        dropzone.setAttribute("aria-label", visiblePets.map((pet) => pet.speech).join(" / "));
        dropzone.title = "点击互动，右键查看更多操作";
        dropzone.querySelector(".ctm-pet-speech").textContent = visiblePets.length > 1 && payload.pet.interaction.enabled
          ? payload.pet.interaction.speech
          : visiblePets[0].speech;
        const expected = new Set(visiblePets.map((pet) => pet.key));
        for (const figure of stage.querySelectorAll(":scope > [data-ctm-pet]")) {
          if (!expected.has(figure.dataset.ctmPet)) figure.remove();
        }
        const alignFor = (position) => position === "top" ? "flex-start" : position === "center" ? "center" : "flex-end";
        for (const pet of visiblePets) {
          let figure = stage.querySelector(':scope > [data-ctm-pet="' + pet.key + '"]');
          if (!figure) {
            figure = document.createElement("figure");
            figure.className = "ctm-pet-figure";
            figure.dataset.ctmPet = pet.key;
            figure.tabIndex = 0;
            figure.setAttribute("role", "button");
            stage.append(figure);
          }
          figure.setAttribute("aria-label", "与" + pet.name + "互动");
          figure.dataset.ctmPetName = pet.name;
          figure.dataset.ctmPetMotion = state.motion[pet.key] || pet.motion;
          figure.dataset.ctmPetSpeech = pet.speech;
          figure.style.setProperty("--ctm-pet-scale", pet.scale);
          figure.style.setProperty("--ctm-pet-align", alignFor(pet.position));
          let image = figure.querySelector(".ctm-pet-image");
          let placeholder = figure.querySelector(".ctm-pet-placeholder");
          if (pet.dataUrl) {
            placeholder?.remove();
            if (!image) {
              image = document.createElement("img");
              image.className = "ctm-pet-image";
              image.draggable = false;
              figure.append(image);
            }
            image.alt = pet.name;
            if (image.src !== pet.dataUrl) image.src = pet.dataUrl;
          } else {
            image?.remove();
            if (!placeholder) {
              placeholder = document.createElement("span");
              placeholder.className = "ctm-pet-placeholder";
              figure.append(placeholder);
            }
            placeholder.textContent = pet.name;
          }
        }
        applyState(slot);
        if (slot.parentElement !== scrollHost) scrollHost.prepend(slot);
        const header = document.getElementById("ctm-right-sidebar-header");
        if (header?.parentElement === scrollHost) header.after(slot);
        return slot;
        */
      };

      window.__codexThemeManagerNativePetCommandListener && window.removeEventListener("storage", window.__codexThemeManagerNativePetCommandListener);
      window.__codexThemeManagerNativePetCommandListener = (event) => {
        if (event.key !== nativeSidecarCommandKey || !event.newValue) return;
        try {
          const command = JSON.parse(event.newValue);
          if (command.action === "open-care") {
            toggleFriendPanel();
            return;
          }
          if (command.action === "care") {
            runCareAction(command.careAction || "pat");
            return;
          }
          if (command.action === "end-visit") {
            const active = petSocial.activeVisit();
            if (!active) return;
            if (active.direction === "incoming") sendRemoteVisitorHome().catch(() => ensureFriendPanel());
            else petSocial.endVisit(active.id).then(() => ensureFriendPanel()).catch(() => ensureFriendPanel());
            return;
          }
          if (command.action !== "interact") return;
          if (petSocial.activeVisit()) interactWithSocialPet(command.interactionAction || "点击互动").catch(() => ensureFriendPanel());
          else if (petVisits.active()) interactWithVisitor();
        } catch {
          // Ignore malformed or stale sidecar commands.
        }
      };
      window.addEventListener("storage", window.__codexThemeManagerNativePetCommandListener);

      let socialVisitSignature = petSocial.activeVisit()?.id || "";
      petSocial.setOnChange(() => {
        publishNativeSidecar();
        const nextSignature = petSocial.activeVisit()?.id || "";
        if (nextSignature !== socialVisitSignature) {
          socialVisitSignature = nextSignature;
          applyShell();
        } else {
          const entry = document.getElementById("ctm-friend-entry");
          if (entry) {
            const inviteCount = petSocial.incomingInvites().length + petSocial.state().requests.incoming.length;
            entry.textContent = inviteCount ? "好友 " + inviteCount : petSocial.enabled() ? "好友" : "串门";
            entry.dataset.ctmOnline = String(Boolean(petSocial.connected() && petSocial.state().online));
          }
        }
        if (document.getElementById("ctm-friend-panel")?.dataset.ctmOpen === "true") ensureFriendPanel();
      });
      window.__codexThemeManagerPetSocialStop = petSocial.stop;
      petSocial.start();
      publishNativeSidecar();

      return {
        applyState,
        closeFriendPanel,
        closeMenu,
        configuredPets,
        mountFriendEntry,
        mountSlot,
        runFriendAction,
        toggleFriendPanel,
      };
    })();
  `;
}

export function buildPetCleanupSource() {
  return String.raw`
    if (window.__codexThemeManagerPetSpeechTimer) clearTimeout(window.__codexThemeManagerPetSpeechTimer);
    delete window.__codexThemeManagerPetSpeechTimer;
    for (const timer of Object.values(window.__codexThemeManagerPetHideTimers || {})) clearTimeout(timer);
    delete window.__codexThemeManagerPetHideTimers;
    if (window.__codexThemeManagerPetVisitTimer) clearTimeout(window.__codexThemeManagerPetVisitTimer);
    delete window.__codexThemeManagerPetVisitTimer;
    if (window.__codexThemeManagerPetCareTimer) clearTimeout(window.__codexThemeManagerPetCareTimer);
    delete window.__codexThemeManagerPetCareTimer;
    window.__codexThemeManagerPetSocialStop?.();
    delete window.__codexThemeManagerPetSocialStop;
    delete window.__codexThemeManagerPetSocialState;
    window.__codexThemeManagerPetMenuDismiss?.();
    delete window.__codexThemeManagerPetMenuDismiss;
    delete window.__codexThemeManagerPetState;
    if (window.__codexThemeManagerNativePetCommandListener) window.removeEventListener("storage", window.__codexThemeManagerNativePetCommandListener);
    delete window.__codexThemeManagerNativePetCommandListener;
    try {
      localStorage.removeItem("codex-theme-studio:native-pet-sidecar:v1");
      localStorage.removeItem("codex-theme-studio:native-pet-command:v1");
    } catch {}
    document.getElementById("ctm-native-pet-slot")?.remove();
    document.getElementById("ctm-pet-context-menu")?.remove();
    document.getElementById("ctm-friend-entry")?.remove();
    document.getElementById("ctm-friend-panel")?.remove();
  `;
}

export function buildPetResetSource() {
  return String.raw`
    if (window.__codexThemeManagerPetSpeechTimer) clearTimeout(window.__codexThemeManagerPetSpeechTimer);
    delete window.__codexThemeManagerPetSpeechTimer;
    for (const timer of Object.values(window.__codexThemeManagerPetHideTimers || {})) clearTimeout(timer);
    delete window.__codexThemeManagerPetHideTimers;
    if (window.__codexThemeManagerPetVisitTimer) clearTimeout(window.__codexThemeManagerPetVisitTimer);
    delete window.__codexThemeManagerPetVisitTimer;
    if (window.__codexThemeManagerPetCareTimer) clearTimeout(window.__codexThemeManagerPetCareTimer);
    delete window.__codexThemeManagerPetCareTimer;
    window.__codexThemeManagerPetSocialStop?.();
    delete window.__codexThemeManagerPetSocialStop;
    window.__codexThemeManagerPetMenuDismiss?.();
    delete window.__codexThemeManagerPetMenuDismiss;
    if (window.__codexThemeManagerNativePetCommandListener) window.removeEventListener("storage", window.__codexThemeManagerNativePetCommandListener);
    delete window.__codexThemeManagerNativePetCommandListener;
    try { localStorage.removeItem("codex-theme-studio:native-pet-sidecar:v1"); } catch {}
    document.getElementById("ctm-pet-context-menu")?.remove();
    document.getElementById("ctm-friend-entry")?.remove();
    document.getElementById("ctm-friend-panel")?.remove();
  `;
}
