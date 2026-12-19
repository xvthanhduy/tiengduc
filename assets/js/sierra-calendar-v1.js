/* SIERRA Calendar V1 — local-first UI. Cloud adapter is intentionally gated until schema migration is approved. */
(function () {
  "use strict";
  const root = document.getElementById("personalCalendarWindow");
  const toggle = document.getElementById("personalCalendarToggle");
  const close = document.getElementById("personalCalendarClose");
  const list = document.getElementById("personalCalendarList");
  if (!root || !toggle || !close || !list) return;

  const KEY = "sierra_personal_calendar_events_v1";
  const PLAN_KEY = "personalStudyCalendar_v1";
  const RECOVERY_KEY = KEY + "_recovery_backup";
  const ROLLBACK_KEY = KEY + "_pre_restore_snapshot";
  const EXPORT_FORMAT = "sierra-calendar-export";
  const MAX_IMPORT_BYTES = 1024 * 1024;
  const MAX_EVENTS = 500;
  let recoveryBackupSafe = true;
  let recoveryNotice = "";
  const initialToday = new Date();
  let cursor = new Date(initialToday.getFullYear(), initialToday.getMonth(), 1);
  let lastPersistedSnapshot = readEventsSnapshot();
  let events = loadEvents();
  let viewMode = "month";

  function readEventsSnapshot() {
    try { return localStorage.getItem(KEY) || "[]"; }
    catch (_) { return null; }
  }
  function backupDamagedSnapshot(raw) {
    try {
      const existing = localStorage.getItem(RECOVERY_KEY);
      if (existing !== null) return true;
      localStorage.setItem(RECOVERY_KEY, raw);
      return true;
    } catch (_) {
      recoveryBackupSafe = false;
      recoveryNotice = "Dữ liệu lịch có dấu hiệu hỏng nhưng chưa thể sao lưu an toàn. SIERRA tạm khóa thao tác ghi để tránh mất dữ liệu.";
      return false;
    }
  }
  function loadEvents() {
    const raw = readEventsSnapshot();
    if (raw === null) {
      recoveryBackupSafe = false;
      recoveryNotice = "Không thể đọc bộ nhớ trình duyệt. SIERRA tạm khóa thao tác ghi để bảo vệ dữ liệu.";
      return [];
    }
    let value;
    try { value = JSON.parse(raw); }
    catch (_) {
      backupDamagedSnapshot(raw);
      recoveryNotice = recoveryBackupSafe
        ? "Phát hiện dữ liệu lịch không đọc được. SIERRA đã giữ bản sao phục hồi và tạm hiển thị lịch trống."
        : recoveryNotice;
      return [];
    }
    if (!Array.isArray(value)) {
      backupDamagedSnapshot(raw);
      recoveryNotice = recoveryBackupSafe
        ? "Dữ liệu lịch không đúng cấu trúc. SIERRA đã giữ bản sao phục hồi và tạm hiển thị lịch trống."
        : recoveryNotice;
      return [];
    }
    const seen = new Set();
    const valid = value.filter(item => {
      if (!validEvent(item) || seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
    if (valid.length !== value.length) {
      backupDamagedSnapshot(raw);
      recoveryNotice = recoveryBackupSafe
        ? "Một số mục lịch không hợp lệ hoặc trùng ID. SIERRA đã giữ bản sao dữ liệu gốc trước khi lọc."
        : recoveryNotice;
    }
    return valid;
  }
  function loadPlans() {
    try {
      const value = JSON.parse(localStorage.getItem(PLAN_KEY) || "[]");
      return Array.isArray(value)
        ? value.filter(p => p && typeof p === "object" && !Array.isArray(p))
        : [];
    } catch (_) { return []; }
  }
  function planCard(plan) {
    const weeks = Array.isArray(plan.weeklyPlan) ? plan.weeklyPlan.length : 0;
    const schedule = Array.isArray(plan.weeklySchedule) ? plan.weeklySchedule.length : 0;
    const meta = [plan.startingLevel ? "Trình độ: " + plan.startingLevel : "",
      plan.target ? "Mục tiêu: " + plan.target : "",
      weeks ? weeks + " tuần nội dung" : "",
      schedule ? schedule + " mục lịch gợi ý" : ""].filter(Boolean).join(" · ");
    const metrics = Array.isArray(plan.successMetrics) ? plan.successMetrics.filter(m => typeof m === "string" && m.trim()) : [];
    return '<article class="sierra-cal-event sierra-cal-plan"><span class="sierra-cal-event-mark study"></span><div><strong>'+escapeHtml(plan.title||"Lộ trình tiếng Đức cá nhân")+'</strong>'+
      (meta?'<p>'+escapeHtml(meta)+'</p>':'')+
      (metrics.length?'<p>'+escapeHtml(metrics.slice(0,2).join(" · "))+'</p>':'')+
      '<p class="sierra-cal-plan-source">'+escapeHtml(typeof plan.source==="string"&&plan.source.trim()?plan.source:"Einstufungstest")+' · Đã lưu '+escapeHtml(safeFormatDate(plan.createdAt,{dateStyle:"medium"}))+'</p></div></article>';
  }
  function validEvent(e) {
    const categories = ["study", "personal", "exam", "work", "other"];
    return !!e && typeof e === "object" && !Array.isArray(e) &&
      typeof e.id === "string" && e.id.trim().length > 0 && e.id.length <= 128 &&
      typeof e.title === "string" && e.title.trim().length > 0 && e.title.length <= 180 &&
      typeof e.startsAt === "string" && typeof e.endsAt === "string" &&
      !Number.isNaN(Date.parse(e.startsAt)) && !Number.isNaN(Date.parse(e.endsAt)) &&
      Date.parse(e.endsAt) > Date.parse(e.startsAt) &&
      (e.category == null || categories.includes(e.category)) &&
      (e.description == null || (typeof e.description === "string" && e.description.length <= 2000));
  }
  function validateImportPayload(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload) ||
        payload.format !== EXPORT_FORMAT || payload.version !== 1 ||
        !Array.isArray(payload.events) || payload.events.length > MAX_EVENTS) return null;
    const seen = new Set();
    for (const item of payload.events) {
      if (!validEvent(item) || seen.has(item.id)) return null;
      seen.add(item.id);
    }
    return payload.events;
  }
  function exportEvents() {
    const payload = { format: EXPORT_FORMAT, version: 1, exportedAt: new Date().toISOString(), events };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sierra-calendar-" + localDate(new Date()) + ".json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("Đã tạo tệp JSON chứa " + events.length + " sự kiện. Bản sao phục hồi cũ không bị thay đổi.");
  }
  async function importEvents(file) {
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setStatus("Tệp vượt quá giới hạn 1 MB. Không có dữ liệu nào được thay đổi.", true);
      return;
    }
    let payload, imported;
    try {
      payload = JSON.parse(await file.text());
      imported = validateImportPayload(payload);
    } catch (_) {
      imported = null;
    }
    if (!imported) {
      setStatus("Tệp không đúng định dạng SIERRA Calendar V1 hoặc chứa dữ liệu không hợp lệ. Lịch hiện tại được giữ nguyên.", true);
      return;
    }
    const currentSnapshot = readEventsSnapshot();
    if (currentSnapshot === null || currentSnapshot !== lastPersistedSnapshot) {
      if (currentSnapshot !== null) {
        events = loadEvents();
        lastPersistedSnapshot = currentSnapshot;
        render();
      }
      setStatus("Dữ liệu lịch đã thay đổi hoặc không thể đọc ở tab khác. Hãy tải lại lịch trước khi khôi phục.", true);
      return;
    }
    if (!window.confirm("Khôi phục " + imported.length + " sự kiện từ tệp này? Lịch hiện tại sẽ được thay thế. SIERRA sẽ lưu một bản snapshot trước khi khôi phục.")) return;
    try {
      const rollback = JSON.stringify({ format: "sierra-calendar-pre-restore", savedAt: new Date().toISOString(), raw: currentSnapshot });
      localStorage.setItem(ROLLBACK_KEY, rollback);
    } catch (_) {
      setStatus("Không thể tạo snapshot rollback. SIERRA đã hủy khôi phục; lịch hiện tại không bị thay đổi.", true);
      return;
    }
    try {
      const serialized = JSON.stringify(imported);
      localStorage.setItem(KEY, serialized);
      events = imported;
      lastPersistedSnapshot = serialized;
      recoveryNotice = "";
      render();
      setStatus("Khôi phục thành công: " + imported.length + " sự kiện. Snapshot trước khôi phục được giữ trong bộ nhớ trình duyệt.");
    } catch (_) {
      setStatus("Không thể ghi dữ liệu khôi phục. SIERRA chưa xác nhận thay đổi; kiểm tra bộ nhớ trình duyệt trước khi thử lại.", true);
    }
  }
  function persist() {
    if (!recoveryBackupSafe) {
      setStatus(recoveryNotice || "Không thể xác nhận bản sao an toàn. Thao tác lưu đã bị khóa.", true);
      return "error";
    }
    const currentSnapshot = readEventsSnapshot();
    if (currentSnapshot === null) {
      setStatus("Không thể đọc bộ nhớ trình duyệt. Thao tác lưu đã bị khóa để tránh ghi đè dữ liệu.", true);
      return "error";
    }
    if (lastPersistedSnapshot !== null && currentSnapshot !== lastPersistedSnapshot) {
      events = loadEvents();
      lastPersistedSnapshot = currentSnapshot;
      setStatus("Lịch vừa được thay đổi ở tab khác. Tớ đã tải dữ liệu mới nhất; cậu hãy kiểm tra rồi thử lại.", true);
      return "conflict";
    }
    try {
      const serialized = JSON.stringify(events);
      localStorage.setItem(KEY, serialized);
      lastPersistedSnapshot = serialized;
      return "saved";
    } catch (error) {
      setStatus("Không thể lưu dữ liệu. Bộ nhớ trình duyệt có thể đã đầy hoặc quyền lưu trữ bị từ chối.", true);
      return "error";
    }
  }
  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    }[c]));
  }
  function localDate(date) {
    const d = new Date(date);
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");
  }
  function formatDate(value, options) {
    return new Intl.DateTimeFormat("vi-VN", options || { dateStyle:"medium", timeStyle:"short" }).format(new Date(value));
  }
  function safeFormatDate(value, options) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    try { return formatDate(date, options); } catch (_) { return ""; }
  }
  function setStatus(message, error) {
    const el = list.querySelector("[data-calendar-status]");
    if (el) { el.textContent = message; el.classList.toggle("is-error", !!error); }
  }
  function open() {
    root.hidden = false;
    toggle.setAttribute("aria-expanded","true");
    render();
  }
  function shut() {
    root.hidden = true;
    toggle.setAttribute("aria-expanded","false");
  }
  function render() {
    const year = cursor.getFullYear(), month = cursor.getMonth();
    const currentToday = new Date();
    const first = new Date(year, month, 1);
    const mondayOffset = (first.getDay() + 6) % 7;
    const days = new Date(year, month + 1, 0).getDate();
    const monthName = new Intl.DateTimeFormat("vi-VN", {month:"long",year:"numeric"}).format(first);
    const planCount = (() => { try { const p=JSON.parse(localStorage.getItem(PLAN_KEY)||"[]"); return Array.isArray(p)?p.length:0; } catch (_) { return 0; } })();
    let cells = "";
    for (let i=0; i<mondayOffset; i++) cells += '<div class="sierra-cal-cell is-muted" aria-hidden="true"></div>';
    for (let day=1; day<=days; day++) {
      const dateKey = localDate(new Date(year,month,day));
      const dayEvents = events.filter(e => localDate(e.startsAt) === dateKey);
      const isToday = dateKey === localDate(currentToday);
      cells += '<button type="button" class="sierra-cal-cell'+(isToday?' is-today':'')+'" data-date="'+dateKey+'" aria-label="'+dateKey+', '+dayEvents.length+' sự kiện">'+
        '<span class="sierra-cal-day">'+day+'</span>'+
        (dayEvents.length?'<span class="sierra-cal-dots">'+dayEvents.slice(0,3).map(()=>'<i></i>').join("")+'</span>':'')+
        '</button>';
    }
    const monthEvents = events.filter(e => {
      const d = new Date(e.startsAt); return d.getFullYear()===year && d.getMonth()===month;
    }).sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt));
    const savedPlans = loadPlans();
    const agendaEvents = events.filter(e => Date.parse(e.endsAt) >= Date.now())
      .sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt));
    const calendarBody = viewMode === "agenda"
      ? '<div class="sierra-cal-section-head"><h3>Sự kiện sắp tới</h3><button type="button" data-action="add">＋ Tạo sự kiện</button></div>'+
        '<div class="sierra-cal-events">'+(agendaEvents.length?agendaEvents.map(eventCard).join(""):'<div class="sierra-cal-empty">Chưa có sự kiện sắp tới.</div>')+'</div>'
      : '<div class="sierra-cal-weekdays"><span>T2</span><span>T3</span><span>T4</span><span>T5</span><span>T6</span><span>T7</span><span>CN</span></div>'+
        '<div class="sierra-cal-grid">'+cells+'</div>'+
        '<div class="sierra-cal-section-head"><h3>Lịch trình tháng này</h3><button type="button" data-action="add">＋ Tạo sự kiện</button></div>'+
        '<div class="sierra-cal-events">'+(monthEvents.length?monthEvents.map(eventCard).join(""):'<div class="sierra-cal-empty">Chưa có sự kiện trong tháng này.<br>Hãy tạo một lịch học hoặc sự kiện cá nhân.</div>')+'</div>';
    list.innerHTML = '<div class="sierra-cal-toolbar">'+
      '<div><div class="sierra-cal-eyebrow">SIERRA PERSONAL</div><h2>'+escapeHtml(monthName)+'</h2></div>'+
      '<div class="sierra-cal-nav"><button type="button" data-action="prev" aria-label="Tháng trước">‹</button><button type="button" data-action="today">Hôm nay</button><button type="button" data-action="next" aria-label="Tháng sau">›</button></div></div>'+
      '<div class="sierra-cal-view-switch"><button type="button" data-action="month"'+(viewMode==="month"?' aria-pressed="true"':'')+'>Tháng</button><button type="button" data-action="agenda"'+(viewMode==="agenda"?' aria-pressed="true"':'')+'>Agenda</button></div>'+
      calendarBody+
      '<div class="sierra-cal-section-head"><h3>Lộ trình học tập</h3></div>'+
      '<div class="sierra-cal-plans">'+(savedPlans.length?savedPlans.map(planCard).join(""):'<div class="sierra-cal-empty">Lộ trình đã lưu từ Einstufungstest sẽ xuất hiện tại đây.</div>')+'</div>'+
      '<div class="sierra-cal-data-tools"><button type="button" data-action="export">Xuất dữ liệu JSON</button><button type="button" data-action="import">Khôi phục từ JSON</button><input type="file" id="sierraCalendarImportFile" accept="application/json,.json" hidden></div>'+
      '<div class="sierra-cal-status'+(recoveryNotice?' is-error':'')+'" data-calendar-status>'+escapeHtml(recoveryNotice || "Dữ liệu được lưu cục bộ trên trình duyệt này")+(savedPlans.length?' · '+savedPlans.length+' lộ trình học đã lưu':'')+'</div>'+
      '<form class="sierra-cal-form" id="sierraCalendarForm" hidden>'+
      '<h3 id="sierraCalendarFormTitle">Tạo sự kiện</h3><label>Tên sự kiện<input name="title" maxlength="180" required placeholder="Ví dụ: Luyện nghe tiếng Đức"></label>'+
      '<div class="sierra-cal-form-row"><label>Bắt đầu<input name="startsAt" type="datetime-local" required></label><label>Kết thúc<input name="endsAt" type="datetime-local" required></label></div>'+
      '<label>Ghi chú<textarea name="description" maxlength="2000" rows="2" placeholder="Nội dung hoặc mục tiêu..."></textarea></label>'+
      '<label>Loại sự kiện<select name="category"><option value="study">Học tập</option><option value="personal">Cá nhân</option><option value="exam">Thi cử</option><option value="work">Công việc</option><option value="other">Khác</option></select></label>'+
      '<div class="sierra-cal-form-actions"><button type="button" data-action="cancel">Hủy</button><button type="submit">Lưu sự kiện</button></div></form>';
  }
  function eventCard(e) {
    return '<article class="sierra-cal-event"><span class="sierra-cal-event-mark '+escapeHtml(e.category||"personal")+'"></span><div><strong>'+escapeHtml(e.title)+'</strong><p>'+escapeHtml(formatDate(e.startsAt))+' – '+escapeHtml(formatDate(e.endsAt,{timeStyle:"short"}))+'</p>'+(e.description?'<p>'+escapeHtml(e.description)+'</p>':'')+'</div><div class="sierra-cal-event-actions"><button type="button" data-edit="'+escapeHtml(e.id)+'">Sửa</button><button type="button" data-delete="'+escapeHtml(e.id)+'">Xóa</button></div></article>';
  }
  function showForm(date, existing) {
    const form = list.querySelector("#sierraCalendarForm");
    if (!form) return;
    form.hidden = false;
    form.dataset.editId = existing ? existing.id : "";
    form.querySelector("#sierraCalendarFormTitle").textContent = existing ? "Chỉnh sửa sự kiện" : "Tạo sự kiện";
    const start = existing ? new Date(existing.startsAt) : new Date((date||localDate(new Date()))+"T09:00");
    const end = existing ? new Date(existing.endsAt) : new Date(start.getTime()+60*60*1000);
    const toInput = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")+"T"+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
    form.elements.title.value = existing ? existing.title : "";
    form.elements.startsAt.value = toInput(start);
    form.elements.endsAt.value = toInput(end);
    form.elements.description.value = existing ? existing.description||"" : "";
    form.elements.category.value = existing ? existing.category||"personal" : "study";
    form.scrollIntoView({behavior:"smooth",block:"nearest"});
    form.elements.title.focus();
  }
  list.addEventListener("click", event => {
    const action = event.target.closest("[data-action]");
    if (action) {
      if (action.dataset.action==="prev") cursor=new Date(cursor.getFullYear(),cursor.getMonth()-1,1);
      if (action.dataset.action==="next") cursor=new Date(cursor.getFullYear(),cursor.getMonth()+1,1);
      if (action.dataset.action==="today") cursor=new Date(new Date().getFullYear(),new Date().getMonth(),1);
      if (action.dataset.action==="add") showForm(localDate(new Date()));
      if (action.dataset.action==="export") exportEvents();
      if (action.dataset.action==="import") { const picker=list.querySelector("#sierraCalendarImportFile"); if(picker)picker.click(); }
      if (action.dataset.action==="agenda") { viewMode="agenda"; render(); }
      if (action.dataset.action==="month") { viewMode="month"; render(); }
      if (action.dataset.action==="cancel") { const f=list.querySelector("#sierraCalendarForm"); if(f)f.hidden=true; }
      if (["prev","next","today"].includes(action.dataset.action)) render();
      return;
    }
    const dateButton=event.target.closest("[data-date]");
    if(dateButton) { showForm(dateButton.dataset.date); return; }
    const edit=event.target.closest("[data-edit]");
    if(edit) { const item=events.find(e=>e.id===edit.dataset.edit); if(item)showForm(null,item); return; }
    const del=event.target.closest("[data-delete]");
    if(del) {
      const item=events.find(e=>e.id===del.dataset.delete);
      if(item && window.confirm('Xóa sự kiện "'+item.title+'"?')) {
        const previous = events;
        events = events.filter(e => e.id !== item.id);
        const result = persist();
        if (result === "saved" || result === "conflict") render();
        else events = previous;
      }
    }
  });
  list.addEventListener("change", event => {
    if (event.target.id === "sierraCalendarImportFile") {
      const file = event.target.files && event.target.files[0];
      importEvents(file).finally(() => { event.target.value = ""; });
    }
  });
  list.addEventListener("submit", event => {
    if(event.target.id!=="sierraCalendarForm") return;
    event.preventDefault();
    const form=event.target, data=new FormData(form);
    const start=new Date(data.get("startsAt")), end=new Date(data.get("endsAt"));
    const title=String(data.get("title")||"").trim();
    if(!title) { setStatus("Cậu cần nhập tên sự kiện.",true); return; }
    if(Number.isNaN(+start)||Number.isNaN(+end)||end<=start) { setStatus("Thời gian kết thúc phải sau thời gian bắt đầu.",true); return; }
    const id=form.dataset.editId;
    const old=id?events.find(e=>e.id===id):null;
    const item={id:id||("evt-"+(window.crypto&&typeof window.crypto.randomUUID==="function"?window.crypto.randomUUID():Date.now()+"-"+Math.random().toString(16).slice(2))),title,startsAt:start.toISOString(),endsAt:end.toISOString(),description:String(data.get("description")||"").trim(),category:String(data.get("category")||"personal"),updatedAt:new Date().toISOString(),createdAt:old?old.createdAt:new Date().toISOString()};
    const previous = events;
    events = id ? events.map(e => e.id === id ? item : e) : events.concat(item);
    const result = persist();
    if (result === "saved" || result === "conflict") render();
    else events = previous;
  });
  // Delegate in capture phase so the Calendar control remains reliable even
  // when the floating dock's hover/close handlers are active.
  document.addEventListener("click", event => {
    const trigger = event.target && event.target.closest
      ? event.target.closest("#personalCalendarToggle")
      : null;
    if (!trigger) return;
    event.preventDefault();
    event.stopPropagation();
    if (root.hidden) {
      open();
      if (typeof window.closeFloatingDock === "function") window.closeFloatingDock();
    } else {
      shut();
      if (typeof window.closeFloatingDock === "function") window.closeFloatingDock();
    }
  }, true);
  close.addEventListener("click",shut);
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!root.hidden)shut();});
  window.addEventListener("storage", event => {
    if (event.key === KEY) {
      lastPersistedSnapshot = event.newValue || "[]";
      events = loadEvents();
      if (!root.hidden) render();
    }
  });
  render();
})();