(() => {
  "use strict";

  const SUPABASE_URL = "https://gzfomoeyeqaeaubwmbmd.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_AzL6ANRZT1oj-tJAN81hIQ_2ZXanCIc";
  const ROOMS = "sierra_speaking_rooms";
  const MEMBERS = "sierra_speaking_room_members";
  const REPORTS = "sierra_speaking_room_reports";
  const MAX_ROOM_MEMBERS = 3;
  const STALE_AFTER_MS = 3 * 60 * 1000;
  const HEARTBEAT_MS = 45 * 1000;
  const ROOM_REFRESH_MS = 15 * 1000;
  const ROOM_TOPIC_PREFIX = "sierra-speaking-room:";
  const ICE_SERVERS = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" }
  ];

  const $ = (id) => document.getElementById(id);
  const ui = {
    memberPill: $("memberPill"),
    authGate: $("authGate"),
    lobbyView: $("lobbyView"),
    roomView: $("roomView"),
    displayNameInput: $("displayNameInput"),
    roomTitleInput: $("roomTitleInput"),
    roomLevelSelect: $("roomLevelSelect"),
    createRoomForm: $("createRoomForm"),
    createRoomButton: $("createRoomButton"),
    lobbyStatus: $("lobbyStatus"),
    refreshRoomsButton: $("refreshRoomsButton"),
    levelFilter: $("levelFilter"),
    roomList: $("roomList"),
    roomCountLabel: $("roomCountLabel"),
    backToLobbyButton: $("backToLobbyButton"),
    roomLevelBadge: $("roomLevelBadge"),
    roomTitle: $("roomTitle"),
    roomSubtitle: $("roomSubtitle"),
    participantCount: $("participantCount"),
    participantList: $("participantList"),
    voiceStatus: $("voiceStatus"),
    micButton: $("micButton"),
    leaveRoomButton: $("leaveRoomButton"),
    chatMessages: $("chatMessages"),
    chatLiveStatus: $("chatLiveStatus"),
    chatForm: $("chatForm"),
    correctionMode: $("correctionMode"),
    chatInput: $("chatInput"),
    sendChatButton: $("sendChatButton"),
    roomStatus: $("roomStatus"),
    audioSink: $("audioSink"),
    reportDialog: $("reportDialog"),
    reportForm: $("reportForm"),
    reportTargetLabel: $("reportTargetLabel"),
    reportReason: $("reportReason"),
    reportStatus: $("reportStatus"),
    submitReportButton: $("submitReportButton"),
    cancelReportButton: $("cancelReportButton")
  };

  let supabase = null;
  let currentUser = null;
  let currentRoom = null;
  let currentDisplayName = "";
  let roomChannel = null;
  let localStream = null;
  let micEnabled = false;
  let heartbeatTimer = null;
  let refreshTimer = null;
  let lastStaleCleanupAt = 0;
  let roomUserId = null;
  let isLeaving = false;
  let reportTarget = null;
  let presenceMembers = [];
  const peerConnections = new Map();
  const remoteAudioElements = new Map();
  const mutedPeers = new Set();
  const pendingIceCandidates = new Map();
  const seenChatMessageIds = new Set();
  const sentChatMessages = new Map();

  function setInlineStatus(element, message, type) {
    element.textContent = message || "";
    element.className = "inline-status" + (type ? " " + type : "");
  }

  function setRoomStatus(message, state) {
    ui.roomStatus.textContent = message || "";
    ui.roomStatus.dataset.state = state || "info";
  }

  function setChatConnectionStatus(state, message) {
    const labels = {
      connecting: "Đang kết nối",
      connected: "Đang trực tuyến",
      error: "Mất kết nối"
    };
    ui.chatLiveStatus.dataset.state = state;
    ui.chatLiveStatus.textContent = labels[state] || "Không rõ trạng thái";
    if (message) setRoomStatus(message, state === "connected" ? "success" : "warning");
  }

  function markChatMessageDelivered(payload) {
    if (!payload || payload.to !== currentUser.id || !payload.message_id) return;
    const sent = sentChatMessages.get(payload.message_id);
    if (!sent) return;
    const name = String(payload.display_name || "Thành viên khác");
    sent.receipt.textContent = "Đã nhận bởi " + name;
    sent.receipt.dataset.state = "delivered";
    setRoomStatus("Tin nhắn đã được " + name + " nhận trên thiết bị của họ.", "success");
  }

  function createChatMessageId() {
    return window.crypto && typeof window.crypto.randomUUID === "function"
      ? window.crypto.randomUUID()
      : String(Date.now()) + "-" + Math.random().toString(16).slice(2);
  }

  async function acknowledgeChatMessage(message) {
    if (!message || !message.id || !message.sender_id || message.sender_id === currentUser.id) return;
    await sendBroadcast("chat-message", {
      id: createChatMessageId(),
      sender_id: currentUser.id,
      display_name: currentDisplayName,
      text: "",
      message_type: "delivery-ack",
      message_id: message.id,
      to: message.sender_id,
      sent_at: new Date().toISOString()
    });
  }

  function showLobbyStatus(message, type) {
    setInlineStatus(ui.lobbyStatus, message, type);
  }

  function savedDisplayNameKey() {
    return "sierra-speaking-display-name:" + currentUser.id;
  }

  function cleanDisplayName(value) {
    return String(value || "").normalize("NFKC").replace(/[\u0000-\u001f\u007f]/g, "").trim().replace(/\s+/g, " ");
  }

  function validateDisplayName(value) {
    const clean = cleanDisplayName(value);
    if (clean.length < 2 || clean.length > 24) {
      throw new Error("Tên hiển thị cần từ 2 đến 24 ký tự.");
    }
    return clean;
  }

  function getDisplayName() {
    const value = validateDisplayName(ui.displayNameInput.value);
    currentDisplayName = value;
    try { localStorage.setItem(savedDisplayNameKey(), value); } catch (_) {}
    return value;
  }

  function showView(view) {
    ui.authGate.hidden = view !== "auth";
    ui.lobbyView.hidden = view !== "lobby";
    ui.roomView.hidden = view !== "room";
  }

  function getSavedOrSuggestedName() {
    let saved = "";
    try { saved = localStorage.getItem(savedDisplayNameKey()) || ""; } catch (_) {}
    const meta = currentUser && currentUser.user_metadata ? currentUser.user_metadata.username : "";
    const suggestion = /^[\p{L}\p{N}._ -]{2,24}$/u.test(String(meta || "")) ? meta : "";
    return saved || suggestion || "Deutsch Lernende";
  }

  function formatClock(value) {
    try {
      return new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
    } catch (_) {
      return "";
    }
  }

  function setButtonBusy(button, busy, label) {
    button.disabled = !!busy;
    if (label) {
      if (busy) {
        button.dataset.originalHtml = button.innerHTML;
        button.textContent = label;
      } else if (button.dataset.originalHtml) {
        button.innerHTML = button.dataset.originalHtml;
        delete button.dataset.originalHtml;
      }
    }
  }

  function syncLobbyRefreshTimer() {
    if (currentUser && !refreshTimer) {
      refreshTimer = window.setInterval(() => refreshRooms().catch(showLobbyError), ROOM_REFRESH_MS);
    } else if (!currentUser && refreshTimer) {
      window.clearInterval(refreshTimer);
      refreshTimer = null;
    }
  }

  function setSignedIn(user) {
    const nextUser = user && user.email_confirmed_at ? user : null;
    if ((currentUser && currentUser.id) !== (nextUser && nextUser.id)) {
      lastStaleCleanupAt = 0;
    }
    currentUser = nextUser;
    if (!currentUser) {
      ui.memberPill.textContent = "Chưa đăng nhập";
      showView("auth");
      syncLobbyRefreshTimer();
      return;
    }
    ui.memberPill.textContent = "Thành viên SIERRA";
    ui.displayNameInput.value = getSavedOrSuggestedName();
    showView("lobby");
    syncLobbyRefreshTimer();
  }

  async function init() {
    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      ui.memberPill.textContent = "Lỗi kết nối";
      showView("auth");
      ui.authGate.querySelector("p").textContent = "Không tải được thư viện Supabase. Hãy tải lại trang hoặc thử lại sau.";
      return;
    }

    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });

    const { data, error } = await supabase.auth.getSession();
    if (error) console.warn("Không thể khôi phục phiên SIERRA:", error.message);
    setSignedIn(data && data.session ? data.session.user : null);

    supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session && session.user && session.user.email_confirmed_at
        ? session.user
        : null;
      const identityChanged = (!nextUser && !!currentUser) ||
        (!!nextUser && (!currentUser || nextUser.id !== currentUser.id));

      if (identityChanged && currentRoom) {
        // Defer Supabase calls until after the auth callback has returned.
        window.setTimeout(async () => {
          await leaveRoom({ notify: false }).catch(() => {});
          setSignedIn(nextUser);
          if (currentUser) {
            await cleanupStaleMembers().catch(() => {});
            await refreshRooms().catch(showLobbyError);
          }
        }, 0);
        return;
      }

      if (identityChanged || !nextUser) setSignedIn(nextUser);
      if (currentUser && identityChanged) {
        refreshRooms().catch(showLobbyError);
      }
    });

    if (currentUser) {
      await cleanupStaleMembers();
      await refreshRooms();
      syncLobbyRefreshTimer();
    }
  }

  function showLobbyError(error) {
    showLobbyStatus(error && error.message ? error.message : "Không tải được danh sách phòng.", "error");
  }

  async function cleanupStaleMembers() {
    if (!supabase || !currentUser) return;
    const cutoff = new Date(Date.now() - STALE_AFTER_MS).toISOString();
    const { error } = await supabase.from(MEMBERS).delete().lt("last_seen_at", cutoff);
    const { error: expiredRoomsError } = await supabase.from(ROOMS)
      .delete()
      .lt("expires_at", new Date().toISOString());
    if (expiredRoomsError) {
      console.warn("Không thể dọn phòng đã hết hạn:", expiredRoomsError.message);
    }
    lastStaleCleanupAt = Date.now();
    if (error) {
      console.warn("Không thể dọn chỗ ngồi đã hết hạn:", error.message);
    }
  }

  async function getOwnActiveMembership() {
    const { data, error } = await supabase
      .from(MEMBERS)
      .select("room_id,last_seen_at")
      .eq("user_id", currentUser.id)
      .maybeSingle();
    if (error) throw error;
    return data || null;
  }

  function makeEmptyState(title, detail) {
    const wrap = document.createElement("div");
    wrap.className = "empty-state";
    const icon = document.createElement("span");
    icon.textContent = "◌";
    const strong = document.createElement("strong");
    strong.textContent = title;
    wrap.append(icon, strong);
    if (detail) {
      const small = document.createElement("small");
      small.textContent = detail;
      wrap.append(small);
    }
    return wrap;
  }

  async function refreshRooms() {
    if (!supabase || !currentUser || currentRoom) return;
    if (Date.now() - lastStaleCleanupAt >= 60 * 1000) {
      await cleanupStaleMembers();
    }
    ui.roomList.replaceChildren(makeEmptyState("Đang cập nhật danh sách phòng…"));
    const { data: rooms, error: roomError } = await supabase
      .from(ROOMS)
      .select("id,title,level,host_user_id,created_at,expires_at")
      .eq("is_open", true)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(60);
    if (roomError) throw roomError;

    if (!rooms || rooms.length === 0) {
      ui.roomCountLabel.textContent = "Chưa có phòng nào đang mở";
      ui.roomList.replaceChildren(makeEmptyState("Chưa có phòng phù hợp", "Cậu có thể tạo phòng đầu tiên của mình."));
      return;
    }

    const ids = rooms.map((room) => room.id);
    const { data: members, error: memberError } = await supabase
      .from(MEMBERS)
      .select("room_id,user_id,seat,display_name")
      .in("room_id", ids);
    if (memberError) throw memberError;

    const membersByRoom = new Map();
    (members || []).forEach((member) => {
      if (!membersByRoom.has(member.room_id)) membersByRoom.set(member.room_id, []);
      membersByRoom.get(member.room_id).push(member);
    });

    const filter = ui.levelFilter.value;
    const visibleRooms = rooms.filter((room) => filter === "all" || room.level === filter);
    ui.roomCountLabel.textContent = visibleRooms.length + " phòng đang mở";
    ui.roomList.replaceChildren();

    if (!visibleRooms.length) {
      ui.roomList.append(makeEmptyState("Không có phòng ở trình độ này", "Thử chọn trình độ khác nhé."));
      return;
    }

    visibleRooms.forEach((room) => {
      const occupants = membersByRoom.get(room.id) || [];
      const count = Math.min(occupants.length, MAX_ROOM_MEMBERS);
      const full = count >= MAX_ROOM_MEMBERS;
      const card = document.createElement("article");
      card.className = "room-card";

      const main = document.createElement("div");
      main.className = "room-card-main";
      const title = document.createElement("div");
      title.className = "room-card-title";
      title.textContent = "[" + room.level + "] " + room.title;

      const meta = document.createElement("div");
      meta.className = "room-card-meta";
      const tag = document.createElement("span");
      tag.className = "level-tag";
      tag.textContent = room.level;
      const host = document.createElement("span");
      const hostMember = occupants.find((item) => item.user_id === room.host_user_id);
      host.textContent = hostMember ? "Người tạo: " + hostMember.display_name : "Người tạo tạm ngoại tuyến";
      const occupancy = document.createElement("span");
      occupancy.className = "room-occupancy";
      occupancy.textContent = count + "/3 người";
      const created = document.createElement("span");
      created.textContent = "Mở lúc " + formatClock(room.created_at);
      meta.append(tag, host, occupancy, created);
      main.append(title, meta);

      const button = document.createElement("button");
      button.type = "button";
      button.className = "button button-primary room-join";
      button.textContent = full ? "Đã đầy" : "Tham gia";
      button.disabled = full;
      if (!full) {
        button.addEventListener("click", () => joinRoom(room.id, button));
      } else {
        button.classList.remove("button-primary");
        button.classList.add("button-quiet");
      }
      card.append(main, button);
      ui.roomList.append(card);
    });
  }

  async function insertMemberInFirstAvailableSeat(roomId, displayName) {
    const existing = await getOwnActiveMembership();
    if (existing) {
      if (existing.room_id !== roomId) {
        throw new Error("Cậu đang ở trong một phòng khác. Hãy rời phòng đó trước khi tham gia phòng mới.");
      }
      const { error } = await supabase.from(MEMBERS)
        .update({ display_name: displayName })
        .eq("room_id", roomId)
        .eq("user_id", currentUser.id);
      if (error) throw error;
      return;
    }

    for (let seat = 1; seat <= MAX_ROOM_MEMBERS; seat += 1) {
      const { error } = await supabase.from(MEMBERS).insert({
        room_id: roomId,
        user_id: currentUser.id,
        seat,
        display_name: displayName
      });
      if (!error) return;
      if (error.code !== "23505") throw error;

      const ownMembership = await getOwnActiveMembership();
      if (ownMembership) {
        if (ownMembership.room_id === roomId) return;
        throw new Error("Tài khoản này đang có mặt trong một phòng khác.");
      }
    }
    throw new Error("Phòng vừa đủ 3 người. Cậu hãy làm mới danh sách và chọn phòng khác nhé.");
  }

  async function createRoom(event) {
    event.preventDefault();
    showLobbyStatus("");
    let displayName;
    try {
      displayName = getDisplayName();
    } catch (error) {
      showLobbyStatus(error.message, "error");
      return;
    }

    const title = String(ui.roomTitleInput.value || "").normalize("NFKC").trim().replace(/\s+/g, " ");
    const level = ui.roomLevelSelect.value;
    if (title.length < 3 || title.length > 64) {
      showLobbyStatus("Tên phòng cần từ 3 đến 64 ký tự.", "error");
      return;
    }

    setButtonBusy(ui.createRoomButton, true, "Đang tạo phòng…");
    try {
      await cleanupStaleMembers();
      const currentMembership = await getOwnActiveMembership();
      if (currentMembership) {
        throw new Error("Cậu đang ở trong một phòng khác. Hãy rời phòng đó trước.");
      }

      const { data: room, error } = await supabase.from(ROOMS).insert({
        host_user_id: currentUser.id,
        title,
        level
      }).select("id,title,level,host_user_id,created_at,expires_at").single();
      if (error) {
        if (error.code === "23505") {
          throw new Error("Cậu đã có một phòng đang mở. Hãy quay lại phòng hiện tại hoặc đóng phòng đó trước nhé.");
        }
        throw error;
      }

      try {
        await insertMemberInFirstAvailableSeat(room.id, displayName);
      } catch (memberError) {
        await supabase.from(ROOMS).delete().eq("id", room.id).eq("host_user_id", currentUser.id);
        throw memberError;
      }
      await enterRoom(room);
    } catch (error) {
      showLobbyStatus(error.message || "Chưa thể tạo phòng. Hãy thử lại.", "error");
    } finally {
      setButtonBusy(ui.createRoomButton, false);
    }
  }

  async function joinRoom(roomId, button) {
    if (!currentUser) return;
    let displayName;
    try {
      displayName = getDisplayName();
    } catch (error) {
      showLobbyStatus(error.message, "error");
      ui.displayNameInput.focus();
      return;
    }

    if (button) setButtonBusy(button, true, "Đang vào…");
    showLobbyStatus("");
    try {
      await cleanupStaleMembers();
      const { data: room, error } = await supabase.from(ROOMS)
        .select("id,title,level,host_user_id,created_at,expires_at,is_open")
        .eq("id", roomId)
        .eq("is_open", true)
        .gt("expires_at", new Date().toISOString())
        .maybeSingle();
      if (error) throw error;
      if (!room) throw new Error("Phòng đã đóng hoặc hết hạn.");

      await insertMemberInFirstAvailableSeat(roomId, displayName);
      await enterRoom(room);
    } catch (error) {
      showLobbyStatus(error.message || "Không thể tham gia phòng.", "error");
      await refreshRooms().catch(() => {});
    } finally {
      if (button) setButtonBusy(button, false);
    }
  }

  function appendSystemMessage(message) {
    const node = document.createElement("div");
    node.className = "system-message";
    node.textContent = message;
    ui.chatMessages.append(node);
    ui.chatMessages.scrollTop = ui.chatMessages.scrollHeight;
  }

  function appendChatMessage(message) {
    if (!message || typeof message.text !== "string" || message.message_type === "delivery-ack") return null;
    if (message.id && seenChatMessageIds.has(message.id)) return null;

    const wrapper = document.createElement("article");
    wrapper.className = "chat-message" +
      (message.sender_id === currentUser.id ? " mine" : "") +
      (message.message_type === "correction" ? " correction" : "");
    if (message.id) wrapper.dataset.messageId = message.id;

    const head = document.createElement("div");
    head.className = "chat-message-head";
    const name = document.createElement("strong");
    name.textContent = message.display_name || "Lernende";
    head.append(name);
    if (message.message_type === "correction") {
      const badge = document.createElement("span");
      badge.className = "correction-badge";
      badge.textContent = "KORREKTUR";
      head.append(badge);
    }
    const time = document.createElement("time");
    time.textContent = formatClock(message.sent_at || new Date().toISOString());
    head.append(time);

    const body = document.createElement("div");
    body.className = "chat-message-body";
    body.textContent = message.text;
    wrapper.append(head, body);

    if (message.sender_id === currentUser.id && message.id) {
      const receipt = document.createElement("small");
      receipt.className = "chat-delivery-receipt";
      receipt.dataset.state = "pending";
      receipt.textContent = "Gesendet · warte auf Empfangsbestätigung…";
      wrapper.append(receipt);
      sentChatMessages.set(message.id, { wrapper, receipt });
      if (sentChatMessages.size > 200) {
        const oldestId = sentChatMessages.keys().next().value;
        sentChatMessages.delete(oldestId);
      }
    }

    if (message.id) {
      seenChatMessageIds.add(message.id);
      if (seenChatMessageIds.size > 500) {
        const oldestId = seenChatMessageIds.values().next().value;
        seenChatMessageIds.delete(oldestId);
      }
    }
    ui.chatMessages.append(wrapper);
    ui.chatMessages.scrollTop = ui.chatMessages.scrollHeight;
    return wrapper;
  }

    async function sendBroadcast(event, payload) {
    if (!roomChannel) throw new Error("Phòng chưa kết nối Realtime.");
    const status = await roomChannel.send({ type: "broadcast", event, payload });
    if (status !== "ok") {
      throw new Error(status === "timed out" ? "Realtime phản hồi quá thời gian." : "Realtime không gửi được sự kiện.");
    }
  }

  async function sendChat(event) {
    event.preventDefault();
    if (!currentRoom || !roomChannel) {
      setRoomStatus("Phòng chưa kết nối. Hãy đợi Realtime trực tuyến rồi gửi lại.", "error");
      return;
    }
    const text = String(ui.chatInput.value || "").normalize("NFC").trim();
    if (!text) return;
    if (text.length > 500) {
      setRoomStatus("Tin nhắn tối đa 500 ký tự.", "error");
      return;
    }

    const message = {
      id: createChatMessageId(),
      sender_id: currentUser.id,
      display_name: currentDisplayName,
      text,
      message_type: ui.correctionMode.checked ? "correction" : "chat",
      sent_at: new Date().toISOString()
    };

    ui.sendChatButton.disabled = true;
    setRoomStatus("Đang gửi tin nhắn tới Realtime…", "pending");
    const localMessage = appendChatMessage(message);
    const pendingReceipt = sentChatMessages.get(message.id);
    if (pendingReceipt) pendingReceipt.receipt.textContent = "Đang gửi…";
    try {
      await sendBroadcast("chat-message", message);
      ui.chatInput.value = "";
      ui.correctionMode.checked = false;
      const sent = sentChatMessages.get(message.id);
      if (sent && sent.receipt.dataset.state === "pending") {
        sent.receipt.textContent = "Đã gửi · đang chờ thiết bị nhận xác nhận…";
        setRoomStatus("Realtime đã nhận sự kiện. Đang chờ thiết bị còn lại xác nhận đã nhận tin.", "pending");
        window.setTimeout(() => {
          const latest = sentChatMessages.get(message.id);
          if (latest && latest.receipt.dataset.state === "pending") {
            latest.receipt.textContent = "Chưa có xác nhận từ thiết bị nhận.";
            setRoomStatus("Tin nhắn đã được gửi tới Realtime nhưng chưa nhận được xác nhận từ thành viên kia.", "warning");
          }
        }, 12000);
      }
    } catch (error) {
      if (localMessage) localMessage.remove();
      seenChatMessageIds.delete(message.id);
      sentChatMessages.delete(message.id);
      setRoomStatus("Không gửi được tin nhắn: " + (error.message || "lỗi kết nối."), "error");
    } finally {
      ui.sendChatButton.disabled = false;
      ui.chatInput.focus();
    }
  }

    function readPresenceMembers() {
    if (!roomChannel) return [];
    const state = roomChannel.presenceState();
    const result = [];
    Object.keys(state || {}).forEach((key) => {
      const entries = state[key] || [];
      if (!key || !entries.length || result.some((item) => item.user_id === key)) return;
      const entry = entries[0] || {};
      result.push({ ...entry, user_id: key });
    });
    return result.slice(0, MAX_ROOM_MEMBERS);
  }

  function renderParticipants() {
    const list = presenceMembers.slice();
    if (currentUser && !list.some((item) => item.user_id === currentUser.id)) {
      list.unshift({ user_id: currentUser.id, display_name: currentDisplayName, mic_on: micEnabled });
    }
    ui.participantCount.textContent = Math.min(list.length, MAX_ROOM_MEMBERS) + "/3";
    ui.participantList.replaceChildren();

    list.slice(0, MAX_ROOM_MEMBERS).forEach((member) => {
      const card = document.createElement("div");
      card.className = "participant-card";
      const avatar = document.createElement("div");
      avatar.className = "avatar";
      avatar.textContent = String(member.display_name || "L").trim().slice(0, 1).toUpperCase();

      const info = document.createElement("div");
      const name = document.createElement("div");
      name.className = "participant-name";
      name.textContent = (member.display_name || "Lernende") + (member.user_id === currentUser.id ? " · Bạn" : "");
      const state = document.createElement("div");
      state.className = "participant-state";
      state.textContent = member.mic_on ? "Micro đang bật" : "Micro đang tắt";
      info.append(name, state);

      const actions = document.createElement("div");
      actions.className = "participant-actions";
      if (member.user_id !== currentUser.id) {
        const mute = document.createElement("button");
        mute.type = "button";
        mute.className = "mini-action";
        mute.textContent = mutedPeers.has(member.user_id) ? "Bật tiếng" : "Tắt tiếng";
        mute.addEventListener("click", () => togglePeerMute(member.user_id));
        const report = document.createElement("button");
        report.type = "button";
        report.className = "mini-action";
        report.textContent = "Báo cáo";
        report.addEventListener("click", () => openReportDialog(member));
        actions.append(mute, report);
      }
      card.append(avatar, info, actions);
      ui.participantList.append(card);
    });

    if (!list.length) {
      ui.participantList.append(makeEmptyState("Đang chờ thành viên khác…", "Chia sẻ phòng với người học khác."));
    }
  }

  async function trackPresence() {
    if (!roomChannel || !currentUser) return;
    const status = await roomChannel.track({
      user_id: currentUser.id,
      display_name: currentDisplayName,
      mic_on: micEnabled,
      online_at: new Date().toISOString()
    });
    if (status !== "ok") {
      console.warn("Presence tracking không thành công:", status);
    }
  }

  function togglePeerMute(peerId) {
    const audio = remoteAudioElements.get(peerId);
    if (mutedPeers.has(peerId)) {
      mutedPeers.delete(peerId);
      if (audio) audio.muted = false;
    } else {
      mutedPeers.add(peerId);
      if (audio) audio.muted = true;
    }
    renderParticipants();
  }

  function ensureRemoteAudio(peerId) {
    let audio = remoteAudioElements.get(peerId);
    if (!audio) {
      audio = document.createElement("audio");
      audio.autoplay = true;
      audio.playsInline = true;
      audio.muted = mutedPeers.has(peerId);
      audio.dataset.peerId = peerId;
      ui.audioSink.append(audio);
      remoteAudioElements.set(peerId, audio);
    }
    return audio;
  }

  function closePeerConnection(peerId) {
    const state = peerConnections.get(peerId);
    if (state && state.pc) state.pc.close();
    peerConnections.delete(peerId);
    pendingIceCandidates.delete(peerId);
    const audio = remoteAudioElements.get(peerId);
    if (audio) audio.remove();
    remoteAudioElements.delete(peerId);
    mutedPeers.delete(peerId);
  }

  async function sendRtcSignal(peerId, signal) {
    if (!roomChannel) return;
    await sendBroadcast("rtc-signal", {
      from: currentUser.id,
      to: peerId,
      signal
    });
  }

  function ensurePeerConnection(peerId) {
    if (peerConnections.has(peerId)) return peerConnections.get(peerId);
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const state = {
      pc,
      polite: currentUser.id.localeCompare(peerId) > 0,
      makingOffer: false,
      isSettingRemoteAnswerPending: false,
      ignoreOffer: false
    };
    peerConnections.set(peerId, state);

    if (localStream) {
      localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));
    }

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendRtcSignal(peerId, { type: "ice", candidate: event.candidate }).catch(() => {});
      }
    };

    pc.ontrack = (event) => {
      const audio = ensureRemoteAudio(peerId);
      const stream = event.streams && event.streams[0]
        ? event.streams[0]
        : new MediaStream([event.track]);
      audio.srcObject = stream;
      audio.play().catch(() => {
        setRoomStatus("Trình duyệt cần thao tác của cậu để phát âm thanh. Hãy chạm vào trang rồi thử lại.");
      });
    };

    pc.onnegotiationneeded = async () => {
      try {
        state.makingOffer = true;
        await pc.setLocalDescription();
        await sendRtcSignal(peerId, { type: "description", description: pc.localDescription });
      } catch (error) {
        console.warn("WebRTC negotiation:", error);
        setRoomStatus("Chưa thiết lập được âm thanh với một thành viên. Khung chat vẫn hoạt động.");
      } finally {
        state.makingOffer = false;
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed") {
        setRoomStatus("Kết nối âm thanh chưa thành công trên mạng hiện tại. Cậu vẫn có thể dùng Text Chat.");
      } else if (pc.connectionState === "connected") {
        setRoomStatus("Đã kết nối âm thanh.");
      }
    };

    return state;
  }

  async function flushPendingIce(peerId, state) {
    const queued = pendingIceCandidates.get(peerId) || [];
    pendingIceCandidates.delete(peerId);
    for (const candidate of queued) {
      try { await state.pc.addIceCandidate(candidate); }
      catch (error) {
        if (!state.ignoreOffer) console.warn("ICE candidate:", error.message);
      }
    }
  }

  async function handleRtcSignal(payload) {
    if (!payload || payload.to !== currentUser.id || !payload.from || !payload.signal) return;
    const peerId = payload.from;
    const signal = payload.signal;
    const state = ensurePeerConnection(peerId);
    const pc = state.pc;

    if (signal.type === "description" && signal.description) {
      const description = signal.description;
      const readyForOffer = !state.makingOffer &&
        (pc.signalingState === "stable" || state.isSettingRemoteAnswerPending);
      const offerCollision = description.type === "offer" && !readyForOffer;
      state.ignoreOffer = !state.polite && offerCollision;
      if (state.ignoreOffer) return;

      state.isSettingRemoteAnswerPending = description.type === "answer";
      try {
        await pc.setRemoteDescription(description);
      } finally {
        state.isSettingRemoteAnswerPending = false;
      }

      await flushPendingIce(peerId, state);
      if (description.type === "offer") {
        await pc.setLocalDescription();
        await sendRtcSignal(peerId, { type: "description", description: pc.localDescription });
      }
      return;
    }

    if (signal.type === "ice" && signal.candidate) {
      if (!pc.remoteDescription) {
        const queue = pendingIceCandidates.get(peerId) || [];
        queue.push(signal.candidate);
        pendingIceCandidates.set(peerId, queue);
      } else {
        try { await pc.addIceCandidate(signal.candidate); }
        catch (error) {
          if (!state.ignoreOffer) console.warn("ICE candidate:", error.message);
        }
      }
    }
  }

  async function requestMicrophone() {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      throw new Error("Trình duyệt không hỗ trợ micro hoặc trang chưa chạy trên HTTPS.");
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false
    });
    localStream = stream;
    micEnabled = true;
    localStream.getAudioTracks().forEach((track) => { track.enabled = true; });
    peerConnections.forEach((state) => {
      const existingTracks = state.pc.getSenders().map((sender) => sender.track).filter(Boolean);
      localStream.getTracks().forEach((track) => {
        if (!existingTracks.some((existing) => existing.id === track.id)) {
          state.pc.addTrack(track, localStream);
        }
      });
    });
    ui.micButton.textContent = "🎙 Tắt micro";
    ui.voiceStatus.textContent = "Micro đã bật. Đang kết nối âm thanh khi có thành viên khác.";
    await trackPresence();
    renderParticipants();
  }

  async function toggleMicrophone() {
    if (!localStream) {
      try {
        await requestMicrophone();
      } catch (error) {
        ui.voiceStatus.textContent = error && error.name === "NotAllowedError"
          ? "Micro bị từ chối. Cậu vẫn có thể trò chuyện bằng chữ."
          : (error.message || "Không thể bật micro.");
      }
      return;
    }

    micEnabled = !micEnabled;
    localStream.getAudioTracks().forEach((track) => { track.enabled = micEnabled; });
    ui.micButton.textContent = micEnabled ? "🎙 Tắt micro" : "🎙 Bật micro";
    ui.voiceStatus.textContent = micEnabled ? "Micro đang bật." : "Micro đang tắt.";
    await trackPresence();
    renderParticipants();
  }

  async function connectRoomChannel() {
    setChatConnectionStatus("connecting", "Đang kết nối kênh chat riêng tư…");
    const topic = ROOM_TOPIC_PREFIX + currentRoom.id;
    roomChannel = supabase.channel(topic, {
      config: {
        private: true,
        presence: { key: currentUser.id },
        broadcast: { self: false, ack: true }
      }
    });

    roomChannel
      .on("presence", { event: "sync" }, () => {
        presenceMembers = readPresenceMembers();
        renderParticipants();
        presenceMembers.forEach((member) => {
          if (member.user_id !== currentUser.id) ensurePeerConnection(member.user_id);
        });
      })
      .on("presence", { event: "join" }, ({ key }) => {
        presenceMembers = readPresenceMembers();
        renderParticipants();
        if (key && key !== currentUser.id) ensurePeerConnection(key);
      })
      .on("presence", { event: "leave" }, ({ key }) => {
        if (key && key !== currentUser.id) closePeerConnection(key);
        presenceMembers = readPresenceMembers();
        renderParticipants();
      })
      .on("broadcast", { event: "chat-message" }, async ({ payload }) => {
        if (!payload || payload.sender_id === currentUser.id) return;
        if (payload.message_type === "delivery-ack") {
          markChatMessageDelivered(payload);
          return;
        }
        if (typeof payload.text !== "string" || !payload.id) return;
        appendChatMessage(payload);
        try {
          await acknowledgeChatMessage(payload);
        } catch (error) {
          console.warn("Chat delivery acknowledgement:", error);
          setRoomStatus("Đã nhận tin nhắn nhưng chưa gửi được xác nhận về thiết bị người gửi.", "warning");
        }
      })
      .on("broadcast", { event: "rtc-signal" }, ({ payload }) => {
        handleRtcSignal(payload).catch((error) => {
          console.warn("WebRTC signal:", error);
          setRoomStatus("Có lỗi khi thiết lập âm thanh. Cậu vẫn có thể chat.");
        });
      })
      .on("broadcast", { event: "room-closed" }, () => {
        appendSystemMessage("Người tạo phòng đã đóng phòng. Cậu sẽ được đưa về danh sách phòng.");
        leaveRoom({ notify: false }).catch(() => {});
      })
      .on("broadcast", { event: "member-left" }, ({ payload }) => {
        if (payload && payload.display_name) {
          appendSystemMessage(payload.display_name + " đã rời phòng.");
        }
      });

    await new Promise((resolve, reject) => {
      let settled = false;
      const timeout = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error("Không thể kết nối Realtime. Kiểm tra quyền truy cập phòng và thử lại."));
        }
      }, 12000);
      roomChannel.subscribe((status, error) => {
        if (status === "SUBSCRIBED") {
          if (!settled) {
            settled = true;
            window.clearTimeout(timeout);
            setChatConnectionStatus("connected", "Kênh chat riêng tư đã kết nối. Cậu có thể gửi tin nhắn.");
            resolve();
          } else {
            setChatConnectionStatus("connected", "Kết nối chat đã được khôi phục.");
          }
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setChatConnectionStatus("error", "Kết nối chat bị gián đoạn" + (error && error.message ? ": " + error.message : "."));
          if (!settled) {
            settled = true;
            window.clearTimeout(timeout);
            reject(error || new Error("Realtime channel không thể kết nối."));
          }
        }
      });
    });

    await trackPresence();
    presenceMembers = readPresenceMembers();
    renderParticipants();
  }

  async function enterRoom(room) {
    currentRoom = room;
    roomUserId = currentUser.id;
    currentDisplayName = getDisplayName();
    ui.roomLevelBadge.textContent = "[" + room.level + "]";
    ui.roomTitle.textContent = room.title;
    ui.roomSubtitle.textContent = "Trình độ " + room.level + " · Tối đa 3 thành viên · Không dùng camera";
    ui.chatMessages.replaceChildren();
    appendSystemMessage("Cậu đã vào phòng. Hãy chào mọi người bằng tiếng Đức nhé!");
    ui.chatInput.value = "";
    ui.correctionMode.checked = false;
    ui.voiceStatus.textContent = "Đang kết nối phòng trò chuyện…";
    ui.micButton.textContent = "🎙 Bật micro";
    setRoomStatus("");
    showView("room");

    try {
      await connectRoomChannel();
      heartbeatTimer = window.setInterval(async () => {
        if (!currentRoom) return;
        const { data: heartbeat, error } = await supabase.from(MEMBERS)
          .update({ display_name: currentDisplayName })
          .eq("room_id", currentRoom.id)
          .eq("user_id", roomUserId)
          .select("room_id")
          .maybeSingle();
        if (error && error.code === "42501") {
          setRoomStatus("Phòng đã đóng hoặc hết hạn. Cậu sẽ được đưa về danh sách phòng.");
          await leaveRoom({ notify: false });
        } else if (!error && !heartbeat) {
          setRoomStatus("Chỗ trong phòng đã hết hạn do mất kết nối quá lâu. Cậu vui lòng vào lại phòng.");
          await leaveRoom({ notify: false });
        } else if (error) {
          console.warn("Room heartbeat:", error.message);
        }
      }, HEARTBEAT_MS);

      micEnabled = false;
      ui.micButton.textContent = "🎙 Bật micro";
      ui.voiceStatus.textContent = "Micro đang tắt. Nhấn “Bật micro” khi cậu sẵn sàng; Text Chat có thể dùng ngay.";
      await trackPresence();
      renderParticipants();
    } catch (error) {
      await leaveRoom({ notify: false, keepView: true });
      showView("lobby");
      showLobbyStatus(error.message || "Không thể kết nối phòng.", "error");
      await refreshRooms().catch(() => {});
    }
  }

  async function leaveRoom(options) {
    const settings = Object.assign({ notify: true, keepView: false }, options || {});
    if (!currentRoom || isLeaving) return;
    isLeaving = true;
    const room = currentRoom;

    try {
      if (settings.notify && roomChannel && currentUser && currentUser.id === roomUserId) {
        if (room.host_user_id === roomUserId) {
          await sendBroadcast("room-closed", { room_id: room.id }).catch(() => {});
          await supabase.from(ROOMS).update({ is_open: false }).eq("id", room.id).eq("host_user_id", roomUserId);
        } else {
          await sendBroadcast("member-left", { display_name: currentDisplayName }).catch(() => {});
        }
      }
      if (roomChannel) {
        await roomChannel.untrack().catch(() => {});
        await supabase.removeChannel(roomChannel).catch(() => {});
      }
    } finally {
      if (heartbeatTimer) window.clearInterval(heartbeatTimer);
      heartbeatTimer = null;
      peerConnections.forEach((state) => state.pc.close());
      peerConnections.clear();
      remoteAudioElements.forEach((audio) => audio.remove());
      remoteAudioElements.clear();
      pendingIceCandidates.clear();
      if (localStream) localStream.getTracks().forEach((track) => track.stop());
      localStream = null;
      micEnabled = false;
      roomChannel = null;
      presenceMembers = [];
      if (roomUserId) {
        await supabase.from(MEMBERS).delete()
          .eq("room_id", room.id)
          .eq("user_id", roomUserId);
      }
      currentRoom = null;
      roomUserId = null;
      isLeaving = false;
      if (!settings.keepView) {
        showView("lobby");
        await refreshRooms().catch(() => {});
      }
    }
  }

  function openReportDialog(member) {
    reportTarget = member;
    ui.reportTargetLabel.textContent = "Báo cáo " + (member.display_name || "thành viên") + ". Quản trị viên SIERRA sẽ xem xét nội dung được gửi.";
    ui.reportReason.value = "";
    setInlineStatus(ui.reportStatus, "");
    ui.reportDialog.showModal();
  }

  async function submitReport(event) {
    event.preventDefault();
    if (!reportTarget || !currentRoom) return;
    const reason = String(ui.reportReason.value || "").trim();
    if (reason.length < 10 || reason.length > 500) {
      setInlineStatus(ui.reportStatus, "Nội dung báo cáo cần từ 10 đến 500 ký tự.", "error");
      return;
    }
    setButtonBusy(ui.submitReportButton, true, "Đang gửi…");
    try {
      const { error } = await supabase.from(REPORTS).insert({
        room_id: currentRoom.id,
        reporter_user_id: currentUser.id,
        reported_user_id: reportTarget.user_id,
        reason
      });
      if (error) throw error;
      setInlineStatus(ui.reportStatus, "Đã gửi báo cáo. Cảm ơn cậu đã giúp giữ môi trường học tập an toàn.", "success");
      window.setTimeout(() => ui.reportDialog.close(), 1100);
    } catch (error) {
      setInlineStatus(ui.reportStatus, error.message || "Chưa gửi được báo cáo.", "error");
    } finally {
      setButtonBusy(ui.submitReportButton, false);
    }
  }

  ui.createRoomForm.addEventListener("submit", createRoom);
  ui.refreshRoomsButton.addEventListener("click", () => {
    refreshRooms().then(() => showLobbyStatus("Danh sách phòng đã được cập nhật.", "success"))
      .catch(showLobbyError);
  });
  ui.levelFilter.addEventListener("change", () => refreshRooms().catch(showLobbyError));
  ui.chatForm.addEventListener("submit", sendChat);
  ui.micButton.addEventListener("click", toggleMicrophone);
  ui.leaveRoomButton.addEventListener("click", () => leaveRoom({ notify: true }));
  ui.backToLobbyButton.addEventListener("click", () => leaveRoom({ notify: true }));
  ui.reportForm.addEventListener("submit", submitReport);
  ui.cancelReportButton.addEventListener("click", () => ui.reportDialog.close());

  window.addEventListener("pagehide", () => {
    if (heartbeatTimer) window.clearInterval(heartbeatTimer);
    if (localStream) localStream.getTracks().forEach((track) => track.stop());
    peerConnections.forEach((state) => state.pc.close());
    if (roomChannel) supabase.removeChannel(roomChannel).catch(() => {});
  });

  init().catch((error) => {
    console.error("SIERRA Community Speaking init:", error);
    ui.memberPill.textContent = "Không kết nối được";
    showView("auth");
    ui.authGate.querySelector("p").textContent =
      "Chưa thể kết nối hệ thống phòng. Hãy tải lại trang hoặc thử lại sau. " + (error.message || "");
  });
})();
