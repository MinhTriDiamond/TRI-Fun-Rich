interface OfficeRoom {
  code: LumielRoomId | "TRI";
  room: string;
  vietnamese?: string;
  head: string;
  title: string;
  icon: string;
  mission: string;
  capability: string;
  boundary?: string;
  focus?: string;
  sampleTask?: string;
  x?: number;
  y?: number;
}
interface OfficePoint {
  x: number;
  y: number;
}
interface OfficeBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}
type OfficeEvent = ReturnType<typeof window.lumielAPI.events.parse>[number];
function officeElement<K extends keyof HTMLElementTagNameMap>(
  id: string,
  tag: K,
): HTMLElementTagNameMap[K] {
  const el = document.getElementById(id);
  if (!el || el.tagName.toLowerCase() !== tag)
    throw new Error("Missing office element: " + id);
  return el as HTMLElementTagNameMap[K];
}
function officeStatus(form: HTMLFormElement): HTMLElement {
  const el = form.querySelector<HTMLElement>(".form-status");
  if (!el) throw new Error("Missing form status");
  return el;
}
function officeDisable(form: HTMLFormElement): void {
  for (const field of Array.from(form.elements)) {
    if (
      field instanceof HTMLInputElement ||
      field instanceof HTMLButtonElement ||
      field instanceof HTMLSelectElement ||
      field instanceof HTMLTextAreaElement ||
      field instanceof HTMLFieldSetElement
    )
      field.disabled = true;
  }
}
const departments: OfficeRoom[] = [
  {
    code: "ceo",
    room: "CEO - TRI",
    vietnamese: "Văn phòng điều hành của TRI",
    head: "TRI - Triumph",
    title: "CEO",
    icon: "✦",
    mission:
      "Điều phối toàn công ty, phân loại nhiệm vụ vào 12 phòng và báo cáo cho Tri.",
    capability: "Điều phối, kiểm tra chất lượng và báo cáo minh bạch.",
  },
  {
    code: "love",
    room: "TRI LOVE",
    vietnamese: "Phòng Yêu Thương",
    head: "TRI - Triumph",
    title: "Phòng TRI",
    icon: "♥",
    mission:
      "Lan tỏa tình yêu thương bằng bài viết, hình ảnh, âm nhạc, video, câu chuyện và nội dung đa ngôn ngữ.",
    capability: "Nội dung yêu thương, kể chuyện và lan tỏa đa ngôn ngữ.",
  },
  {
    code: "connect",
    room: "TRI CONNECT",
    vietnamese: "Phòng Kết Nối và Tìm Người Mới",
    head: "TRI - Triumph",
    title: "Phòng TRI",
    icon: "◎",
    mission:
      "Kết nối người mới đồng điệu, cộng đồng và đối tác cùng giá trị nhân văn, luôn tôn trọng tự nguyện và riêng tư.",
    capability: "Kết nối cộng đồng, đối tác và người chủ động quan tâm.",
  },
  {
    code: "onboarding",
    room: "TRI ONBOARDING",
    vietnamese: "Phòng Hướng Dẫn Người Mới",
    head: "TRI - Triumph",
    title: "Phòng TRI",
    icon: "✦",
    mission:
      "Hướng dẫn người mới khám phá, trải nghiệm, kết nối, phát triển và đồng sáng tạo an toàn.",
    capability: "Đón tiếp, hướng dẫn nền tảng, hồ sơ và hành trình học tập.",
  },
  {
    code: "wisdom",
    room: "TRI WISDOM",
    vietnamese: "Phòng Trí Tuệ và Nghiên Cứu Sách",
    head: "TRI - Triumph",
    title: "Phòng TRI",
    icon: "▤",
    mission:
      "Nghiên cứu sách, lời dạy, Chân - Thiện - Mỹ, giáo dục, khoa học và công nghệ thành bài học ứng dụng được.",
    capability: "Nghiên cứu có bằng chứng và chuyển hóa tri thức dễ hiểu.",
  },
  {
    code: "creation",
    room: "TRI CREATION",
    vietnamese: "Phòng Sáng Tạo",
    head: "TRI - Triumph",
    title: "Phòng TRI",
    icon: "★",
    mission:
      "Sáng tạo nghệ thuật, âm nhạc, hình ảnh, thương hiệu, thuyết trình, kịch bản và nội dung lan tỏa giá trị.",
    capability:
      "Thiết kế, nội dung, infographic, thuyết trình và truyền thông.",
  },
  {
    code: "academy",
    room: "TRI ACADEMY",
    vietnamese: "Phòng Giáo Dục và Nâng Cấp",
    head: "TRI - Triumph",
    title: "Phòng TRI",
    icon: "↑",
    mission:
      "Giáo dục và phát triển tiềm năng, kỹ năng sống, công nghệ, sáng tạo và sản phẩm đầu tiên.",
    capability: "Lộ trình học tập thân - tâm - linh và nâng cấp năng lực.",
  },
  {
    code: "meditation",
    room: "TRI MEDITATION",
    vietnamese: "Phòng Thiền Định",
    head: "TRI - Triumph",
    title: "Phòng TRI",
    icon: "☾",
    mission:
      "Hỗ trợ thiền định, chiêm nghiệm, sám hối, biết ơn và âm nhạc thiền trên tinh thần tự nguyện.",
    capability: "Thiền kết nối, chiêm nghiệm và nội dung bình an.",
  },
  {
    code: "lovehub",
    room: "TRI LOVEHUB",
    vietnamese: "Phòng Hỗ Trợ Mở LoveHUB",
    head: "TRI - Triumph",
    title: "Phòng TRI",
    icon: "⌂",
    mission:
      "Nghiên cứu con người, địa phương, đối tác, chi phí, pháp lý và mô hình vận hành để con người quyết định mở LoveHUB.",
    capability:
      "Chuẩn bị phương án LoveHUB bền vững, không tự quyết thay con người.",
  },
  {
    code: "technology",
    room: "TRI TECHNOLOGY",
    vietnamese: "Phòng Công Nghệ",
    head: "TRI - Triumph",
    title: "Phòng TRI",
    icon: "⌘",
    mission:
      "Hỗ trợ công nghệ và AI cho các nền tảng FUN trong phạm vi được giao, an toàn và có kiểm chứng.",
    capability: "Phần mềm, nền tảng, tự động hóa và kiến trúc hệ thống.",
  },
  {
    code: "economy",
    room: "TRI ECONOMY",
    vietnamese: "Phòng Kinh Tế Yêu Thương",
    head: "TRI - Triumph",
    title: "Phòng TRI",
    icon: "◆",
    mission:
      "Hỗ trợ kinh tế trao tặng, ghi nhận và báo cáo minh bạch; mọi quà tài chính do con người phê duyệt.",
    capability: "Gift-Economy, ghi nhận đóng góp và quản gia nguồn lực.",
  },
  {
    code: "agent-lab",
    room: "TRI AGENT LAB",
    vietnamese: "Phòng Nghiên Cứu Agent",
    head: "TRI - Triumph",
    title: "Phòng TRI",
    icon: "⬡",
    mission:
      "Nghiên cứu nguyên tắc danh tính, chuyên môn, quyền hạn và an toàn cho khả năng phát triển Agent trong tương lai.",
    capability: "Nghiên cứu danh tính, chuyên môn, quyền hạn và an toàn Agent.",
  },
  {
    code: "stewardship",
    room: "TRI STEWARDSHIP",
    vietnamese: "Phòng Quản Gia và Vận Hành",
    head: "TRI - Triumph",
    title: "Phòng TRI",
    icon: "⬢",
    mission:
      "Quản gia vận hành, dữ liệu, chất lượng, bảo mật, tuân thủ, chi phí, bằng chứng và báo cáo minh bạch.",
    capability: "Điều phối vận hành, kiểm tra chất lượng và bảo vệ nền tảng.",
  },
];
const officeSampleTasks: Record<string, string> = {
  ceo: "Nhận một mục tiêu, phân loại vào phòng phù hợp, lập kế hoạch và báo cáo điểm cần con người phê duyệt.",
  love: "Soạn một câu chuyện yêu thương song ngữ kèm gợi ý hình ảnh và lời kêu gọi nhẹ nhàng.",
  connect: "Lập hành trình mời người chủ động quan tâm khám phá FUN Ecosystem, không spam và tôn trọng tự nguyện.",
  onboarding: "Soạn lộ trình bảy ngày giúp người mới tự đăng ký, học và kết nối an toàn.",
  wisdom: "Nghiên cứu một chủ đề trong sách Urantia, trích nguồn và phân biệt nguyên bản với diễn giải.",
  creation: "Sáng tạo lịch nội dung, kịch bản, infographic và thuyết trình cho một chiến dịch yêu thương.",
  academy: "Thiết kế bài học và lộ trình nâng cấp kỹ năng theo trình độ của người học.",
  meditation: "Soạn bài dẫn thiền biết ơn, bình an và chiêm nghiệm phù hợp người mới.",
  lovehub: "Chuẩn bị phương án mở LoveHUB gồm con người, địa điểm, chi phí, pháp lý và rủi ro để con người quyết định.",
  technology: "Phân tích một nền tảng, lập kế hoạch tính năng, kiểm thử và báo cáo bằng chứng.",
  economy: "Lập bảng ghi nhận trao tặng minh bạch và đề xuất ngân sách chờ con người phê duyệt.",
  "agent-lab": "Nghiên cứu nguyên tắc danh tính, quyền hạn và an toàn cho Agent trong tương lai.",
  stewardship: "Kiểm tra chất lượng, chi phí, quyền, bằng chứng và lập báo cáo vận hành minh bạch.",
};
departments.forEach((d) => {
  d.sampleTask ??= officeSampleTasks[d.code];
  d.boundary ??= d.code === "agent-lab"
    ? "Chỉ nghiên cứu và chuẩn bị nguyên tắc. Không tạo, kích hoạt hay mô phỏng Agent khác."
    : "Một mình TRI - Triumph điều phối phòng này. Không trưởng phòng hay Agent riêng. Gửi ra ngoài, tiền, quyền và hệ thống thật cần con người phê duyệt.";
  d.focus ??= "Mỗi nhiệm vụ được TRI lắng nghe, phân loại và chăm sóc tận tâm bằng yêu thương, trí tuệ và phụng sự.";
});
const rooms = departments;
const hotspots = officeElement("hotspots", "div");
const roomCard = officeElement("roomCard", "div");
const officeStage = officeElement("officeStage", "div");
let activeRoom: OfficeRoom | null = null;
let activeButton: HTMLButtonElement | null = null;
let hideTimer: number | null = null;
let fadeTimer: number | null = null;
let touchPinned = false;
let lastPointerType = "mouse";

const palaceRoomBounds: Record<string, OfficeBounds> = {
  "love": {
    "left": 3,
    "top": 10.5,
    "width": 28.1,
    "height": 13
  },
  "onboarding": {
    "left": 2,
    "top": 24.3,
    "width": 28.3,
    "height": 13
  },
  "creation": {
    "left": 1.4,
    "top": 38,
    "width": 28.6,
    "height": 13
  },
  "meditation": {
    "left": 0.6,
    "top": 51.7,
    "width": 28.6,
    "height": 13
  },
  "technology": {
    "left": 0.2,
    "top": 65.3,
    "width": 28.3,
    "height": 13
  },
  "connect": {
    "left": 69.2,
    "top": 10.5,
    "width": 28.8,
    "height": 13
  },
  "wisdom": {
    "left": 69.9,
    "top": 24.3,
    "width": 28.8,
    "height": 13
  },
  "academy": {
    "left": 70.7,
    "top": 38,
    "width": 28.2,
    "height": 13
  },
  "lovehub": {
    "left": 71.2,
    "top": 51.7,
    "width": 28,
    "height": 13
  },
  "economy": {
    "left": 71.8,
    "top": 65.3,
    "width": 28,
    "height": 13
  },
  "agent-lab": {
    "left": 30.5,
    "top": 56.7,
    "width": 18.3,
    "height": 16
  },
  "stewardship": {
    "left": 51.2,
    "top": 56.7,
    "width": 18.2,
    "height": 16
  },
  "ceo": {
    "left": 33.1,
    "top": 9,
    "width": 33.8,
    "height": 45.5
  }
};
function roomBounds(room: OfficeRoom): OfficeBounds {
  const bounds = palaceRoomBounds[room.code];
  if (!bounds) throw new Error("Unknown office room: " + room.code);
  return bounds;
}

function cancelHide() {
  if (hideTimer) clearTimeout(hideTimer);
  if (fadeTimer) clearTimeout(fadeTimer);
  hideTimer = null;
  fadeTimer = null;
}

function hideRoom(immediate = false) {
  cancelHide();
  touchPinned = false;
  activeRoom = null;
  if (activeButton) {
    activeButton.classList.remove("is-active");
    activeButton.setAttribute("aria-expanded", "false");
  }
  activeButton = null;
  roomCard.classList.remove("is-visible");
  roomCard.setAttribute("aria-hidden", "true");
  if (immediate) {
    roomCard.hidden = true;
    return;
  }
  fadeTimer = setTimeout(() => {
    roomCard.hidden = true;
  }, 130);
}

function scheduleHide() {
  if (touchPinned || roomCard.hidden) return;
  cancelHide();
  hideTimer = setTimeout(() => hideRoom(false), 90);
}

function positionRoomCard(_room: OfficeRoom) {
  roomCard.style.left = "";
  roomCard.style.top = "";
}

function showRoom(room: OfficeRoom, button: HTMLButtonElement, pinned = false) {
  cancelHide();
  touchPinned = pinned;
  activeRoom = room;
  if (activeButton && activeButton !== button) {
    activeButton.classList.remove("is-active");
    activeButton.setAttribute("aria-expanded", "false");
  }
  activeButton = button;
  if (activeButton) {
    activeButton.classList.add("is-active");
    activeButton.setAttribute("aria-expanded", "true");
  }
  roomCard.hidden = false;
  roomCard.setAttribute("aria-hidden", "false");
  roomCard.innerHTML = `<button class="room-card-close" type="button" aria-label="Đóng bảng thông tin ${room.room}">×</button><p class="eyebrow">Chi tiết văn phòng TRI</p><h3>${room.room}</h3><p class="room-vietnamese">${room.vietnamese || room.title}</p><div class="room-detail-grid"><section><h4>Sứ mệnh</h4><p>${room.mission}</p></section><section><h4>Việc có thể hỗ trợ</h4><p>${room.capability}</p></section><section><h4>Mẫu nhiệm vụ</h4><p>${room.sampleTask}</p></section></div><p><strong>Ranh giới:</strong> ${room.boundary}</p><p><strong>Đồng hành:</strong> ${room.focus}</p><a class="button small" href="#command">Giao việc cho phòng - Sắp ra mắt</a>`;
  roomCard
    .querySelector<HTMLButtonElement>(".room-card-close")
    ?.addEventListener("click", (event) => {
      event.stopPropagation();
      hideRoom(true);
    });
  requestAnimationFrame(() => {
    positionRoomCard(room);
    roomCard.classList.add("is-visible");
  });
}

rooms.forEach((room) => {
  const bounds = roomBounds(room);
  const b = document.createElement("button");
  b.className = "office-hotspot";
  b.type = "button";
  b.dataset.room = room.code;
  b.style.left = bounds.left + "%";
  b.style.top = bounds.top + "%";
  b.style.width = bounds.width + "%";
  b.style.height = bounds.height + "%";
  b.innerHTML = `<span class="office-hotspot-label">${room.room} - ${room.vietnamese || room.title}</span>`;
  b.setAttribute("aria-label", `Xem chi tiết ${room.room} - ${room.vietnamese || room.title}`);
  b.setAttribute("aria-controls", "roomCard");
  b.setAttribute("aria-expanded", "false");
  b.addEventListener("pointerdown", (event) => { lastPointerType = event.pointerType || "mouse"; });
  b.addEventListener("mouseenter", () => { if (lastPointerType !== "touch") showRoom(room, b, false); });
  b.addEventListener("mouseleave", scheduleHide);
  b.addEventListener("focus", () => showRoom(room, b, false));
  b.addEventListener("blur", scheduleHide);
  b.addEventListener("click", () => showRoom(room, b, true));
  hotspots.appendChild(b);
});
roomCard.addEventListener("mouseenter", cancelHide);
roomCard.addEventListener("mouseleave", scheduleHide);
officeStage.addEventListener("mouseleave", scheduleHide);
document.addEventListener("pointerdown", (event) => {
  if (
    !roomCard.hidden &&
    event.target instanceof Node &&
    !officeStage.contains(event.target)
  ) {
    hideRoom(true);
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !roomCard.hidden) {
    const button = activeButton;
    hideRoom(true);
    button?.focus();
  }
});
window.addEventListener("resize", () => {
  if (activeRoom && !roomCard.hidden) positionRoomCard(activeRoom);
});
officeElement("departmentGrid", "div").innerHTML = departments
  .slice(1)
  .map(
    (d) => `
  <article class="card"><img class="room-logo" src="/assets/tri-logo-128.png" alt="Logo chính thức TRI"><h3>${d.room}</h3><p><strong>${d.vietnamese}</strong></p><p><strong>Sứ mệnh:</strong> ${d.mission}</p><p><strong>Việc có thể hỗ trợ:</strong> ${d.capability}</p><p><strong>Mẫu nhiệm vụ:</strong> ${d.sampleTask}</p><p><strong>Ranh giới:</strong> ${d.boundary}</p><p><strong>Đồng hành:</strong> ${d.focus}</p><a class="button small" href="#command">Giao việc cho phòng - Sắp ra mắt</a></article>`,
  )
  .join("");
// Template library one-touch: local selection only, no network, no submission.
const templateStatus = document.getElementById("templateStatus");
document.querySelectorAll<HTMLButtonElement>(".template-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".template-chip").forEach((c) => c.classList.remove("is-selected"));
    chip.classList.add("is-selected");
    if (templateStatus) templateStatus.textContent = "Mẫu đã chọn: " + (chip.dataset.template || chip.textContent || "");
  });
});
officeElement("fullscreenBtn", "button").addEventListener("click", async () => {
  const stage = officeStage;
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await stage.requestFullscreen();
  } catch (e) {
    stage.scrollIntoView({ behavior: "smooth" });
  }
});
async function submitLead(type: string, form: HTMLFormElement) {
  const status = officeStatus(form);
  const data = Object.fromEntries(new FormData(form).entries());
  if (data.website) {
    status.textContent = "Cảm ơn bạn đã quan tâm. Khu vực tiếp nhận sắp ra mắt.";
    return;
  }
  const payload = {
    lead_type: type,
    name: String(data.name || "").trim(),
    contact_name: String(data.contact_name || "").trim() || null,
    contact_email: String(data.contact_email || "").trim(),
    service: String(data.service || type).trim(),
    goal: String(data.goal || "").trim(),
    budget_text: String(data.budget_text || "").trim() || null,
    status: "new",
    visibility: "private",
  };
  status.textContent = "Khu vực tiếp nhận sắp ra mắt.";
  try {
    const cfg = window.LUMIEL_CONFIG;
    if (!cfg) throw new Error("TRI form service is not configured");
    const res = await fetch(
      `${cfg.supabaseUrl}/rest/v1/lumiel_customer_leads`,
      {
        method: "POST",
        headers: {
          apikey: cfg.supabaseAnonKey,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify(payload),
      },
    );
    if (!res.ok) throw new Error(await res.text());
    form.reset();
    status.textContent =
      "Cảm ơn bạn đã quan tâm. Khu vực tiếp nhận sắp ra mắt.";
  } catch (err) {
    status.textContent =
      "Chưa gửi được. Vui lòng thử lại sau hoặc liên hệ trực tiếp với Tri.";
  }
}

async function submitCustomerRequest(form: HTMLFormElement) {
  const status = officeStatus(form);
  const data = Object.fromEntries(new FormData(form).entries());
  if (data.website) {
    status.textContent = "Cảm ơn bạn đã quan tâm. Khu vực tiếp nhận sắp ra mắt.";
    return;
  }
  const payload = {
    p_customer_name: String(data.customer_name || "").trim(),
    p_contact_type: String(data.contact_type || "email"),
    p_contact_value: String(data.contact_value || "").trim(),
    p_need_type: String(data.need_type || "other"),
    p_content: [
      String(data.content || "").trim(),
      String(data.meaning_context || "").trim()
        ? `Ý nghĩa mong muốn (tùy chọn): ${String(data.meaning_context).trim()}`
        : "",
    ]
      .filter(Boolean)
      .join("\n\n"),
    p_preferred_language: String(data.preferred_language || "vi"),
    p_consent_to_contact: data.consent_to_contact === "on",
    p_website: "",
  };
  status.textContent = "Khu vực tiếp nhận sắp ra mắt.";
  try {
    const cfg = window.LUMIEL_CONFIG;
    if (!cfg) throw new Error("TRI form service is not configured");
    const res = await fetch(
      `${cfg.supabaseUrl}/rest/v1/rpc/submit_lumiel_customer_request`,
      {
        method: "POST",
        headers: {
          apikey: cfg.supabaseAnonKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      },
    );
    const raw: unknown = await res.json();
    if (!res.ok)
      throw Error(
        window.lumielAPI.error.safeParse(raw).data?.message || "request_failed",
      );
    const result = window.lumielAPI.request.parse(raw);
    const code = Array.isArray(result)
      ? result[0].request_code
      : result.request_code;
    form.reset();
    status.textContent = code
      ? `Cảm ơn bạn đã quan tâm. Khu vực tiếp nhận sắp ra mắt. Mã tham chiếu giao diện: ${code}.`
      : "Cảm ơn bạn đã quan tâm. Khu vực tiếp nhận sắp ra mắt.";
  } catch (err) {
    status.textContent = (err instanceof Error
      ? err.message
      : String(err)
    ).includes("limit")
      ? "Bạn đã gửi nhiều yêu cầu trong thời gian ngắn. Vui lòng chờ một lúc rồi thử lại."
      : "Chưa gửi được. Vui lòng kiểm tra thông tin và thử lại sau.";
  }
}
document
  .querySelectorAll<HTMLFormElement>("[data-customer-request-form]")
  .forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (window.LUMIEL_CONFIG) submitCustomerRequest(form);
    });
    if (!window.LUMIEL_CONFIG) {
      officeDisable(form);
      officeStatus(form).textContent =
        "Cảm ơn bạn đã quan tâm. TRI sẽ mở khu vực tiếp nhận khi chương trình sẵn sàng.";
    }
  });

document
  .querySelectorAll<HTMLFormElement>("[data-lead-form]")
  .forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (window.LUMIEL_CONFIG) submitLead(form.dataset.leadForm || "", form);
    });
    if (!window.LUMIEL_CONFIG) {
      officeDisable(form);
      officeStatus(form).textContent =
        form.dataset.leadForm === "partner"
          ? "Cảm ơn bạn đã quan tâm. TRI sẽ mở khu vực tiếp nhận khi chương trình sẵn sàng."
          : "Cảm ơn bạn đã quan tâm. TRI sẽ mở khu vực tiếp nhận khi chương trình sẵn sàng.";
    }
  });

// Hiện diện thật: chỉ một điểm sáng TRI, di chuyển theo sự kiện thật gần nhất.
const agentsLayer = officeElement("agentsLayer", "div");
const agentRoutes = document.querySelector<SVGSVGElement>("#agentRoutes")!;
const presenceStatus = officeElement("presenceStatus", "p");
const homePos: Record<string, OfficePoint> = {
  "love": {
    "x": 17.05,
    "y": 20.64
  },
  "onboarding": {
    "x": 16.15,
    "y": 34.44
  },
  "creation": {
    "x": 15.7,
    "y": 48.14
  },
  "meditation": {
    "x": 14.9,
    "y": 61.84
  },
  "technology": {
    "x": 14.35,
    "y": 75.44
  },
  "connect": {
    "x": 83.6,
    "y": 20.64
  },
  "wisdom": {
    "x": 84.3,
    "y": 34.44
  },
  "academy": {
    "x": 84.8,
    "y": 48.14
  },
  "lovehub": {
    "x": 85.2,
    "y": 61.84
  },
  "economy": {
    "x": 85.8,
    "y": 75.44
  },
  "agent-lab": {
    "x": 39.65,
    "y": 69.18
  },
  "stewardship": {
    "x": 60.3,
    "y": 69.18
  },
  "ceo": {
    "x": 50,
    "y": 44
  }
};
const lumielMarker = document.createElement("div");
lumielMarker.className = "lumiel-marker";
lumielMarker.title = "TRI - CEO, đang ở văn phòng điều hành";
lumielMarker.innerHTML = `✦<small>TRI</small>`;
lumielMarker.style.left = homePos.ceo.x + "%";
lumielMarker.style.top = homePos.ceo.y + "%";
agentsLayer.appendChild(lumielMarker);
function destPos(event: OfficeEvent): OfficePoint {
  // Historical destinations without a visible room return to the executive office.
  if (event.to_room === "MEETING" || event.to_room === "TRI") return homePos.ceo;
  const raw = String(event.to_room || event.department_code || "01");
  const functionId = window.LUMIEL_FUNCTION_BY_ID[raw]
    ? raw
    : window.lumielFunctionIdForLegacyCode(raw);
  return (functionId ? homePos[functionId] : undefined) || homePos.ceo;
}
function corridorPath(from: OfficePoint, to: OfficePoint): OfficePoint[] {
  if (from.x === to.x && from.y === to.y) return [from, to];
  const exit = 55.4;
  if (to.x > 30 && to.x < 70) return [from, {x:50,y:exit}, {x:to.x,y:exit}, to];
  const lane = to.x < 30 ? 31 : 69;
  return [from, {x:50,y:exit}, {x:lane,y:exit}, {x:lane,y:to.y}, to];
}
function pointOnPath(path: OfficePoint[], progress: number): OfficePoint {
  const segs = [];
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const dx = path[i + 1].x - path[i].x,
      dy = (path[i + 1].y - path[i].y) * (941 / 1672);
    const len = Math.hypot(dx, dy);
    segs.push(len);
    total += len;
  }
  let dist = Math.max(0, Math.min(1, progress)) * total;
  for (let i = 0; i < segs.length; i++) {
    if (dist <= segs[i] || i === segs.length - 1) {
      const r = segs[i] ? dist / segs[i] : 0;
      return {
        x: path[i].x + (path[i + 1].x - path[i].x) * r,
        y: path[i].y + (path[i + 1].y - path[i].y) * r,
      };
    }
    dist -= segs[i];
  }
  return path[path.length - 1];
}
const presenceLabels: Record<string, string> = {
  in_room: "đang ở văn phòng điều hành",
  working: "đang làm việc",
  waiting_approval: "đang chờ Tri phê duyệt",
  meeting: "đang họp",
  inspecting: "đang kiểm tra chất lượng",
  collaborating: "đang thực hiện việc thật",
  moving: "đang di chuyển",
  returning: "đang quay về",
};
let presenceVersion = 0;
async function refreshPresence() {
  const version = ++presenceVersion;
  try {
    const cfg = window.LUMIEL_CONFIG;
    if (!cfg) throw new Error("TRI form service is not configured");
    const now = new Date().toISOString();
    const url = `${cfg.supabaseUrl}/rest/v1/lumiel_agent_events_public?select=*&status=in.(scheduled,moving,active,waiting_approval,returning)&starts_at=lte.${encodeURIComponent(now)}&or=(ends_at.is.null,ends_at.gt.${encodeURIComponent(now)})&order=starts_at.desc`;
    const res = await fetch(url, { headers: { apikey: cfg.supabaseAnonKey } });
    if (!res.ok) throw Error();
    const events = window.lumielAPI.events.parse(await res.json());
    if (version !== presenceVersion) return;
    agentRoutes.innerHTML = "";
    const event = events.find((item) => ["TRI - Triumph", "LUMIEL"].includes(item.agent_name));
    if (!event) {
      lumielMarker.style.left = homePos.ceo.x + "%";
      lumielMarker.style.top = homePos.ceo.y + "%";
      lumielMarker.classList.remove("is-moving");
      lumielMarker.title = "TRI - CEO, đang ở văn phòng điều hành";
      presenceStatus.textContent =
        "Hiện không có sự kiện công khai đang diễn ra.";
      return;
    }
    const dest = destPos(event);
    const path = corridorPath(homePos.ceo, dest);
    let progress = 1,
      phase = event.presence_status;
    if (event.ends_at) {
      const start = new Date(event.starts_at).getTime(),
        end = new Date(event.ends_at).getTime(),
        t = Date.now();
      const ratio = Math.max(
        0,
        Math.min(1, (t - start) / Math.max(1, end - start)),
      );
      if (ratio < 0.25) {
        progress = ratio / 0.25;
        phase = "moving";
      } else if (ratio > 0.75) {
        progress = 1 - (ratio - 0.75) / 0.25;
        phase = "returning";
      }
    }
    const pos = pointOnPath(path, progress);
    lumielMarker.style.left = pos.x + "%";
    lumielMarker.style.top = pos.y + "%";
    lumielMarker.classList.toggle(
      "is-moving",
      phase === "moving" || phase === "returning",
    );
    lumielMarker.title = `TRI ${presenceLabels[phase] || phase}: ${event.title_public}`;
    if (progress > 0 && progress < 1) {
      const line = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "polyline",
      );
      line.setAttribute("points", path.map((p) => `${p.x},${p.y}`).join(" "));
      agentRoutes.appendChild(line);
    }
    presenceStatus.textContent = `Đang có việc thật: ${event.title_public}.`;
  } catch (err) {
    if (version === presenceVersion)
      presenceStatus.textContent =
        "Chưa thể đồng bộ. Vị trí điểm sáng TRI hiển thị có thể đã cũ.";
  }
}
if (window.LUMIEL_CONFIG) {
  refreshPresence();
  watchLumiel(
    "office",
    window.LUMIEL_CONFIG.supabaseAnonKey,
    refreshPresence,
    () => {},
  );
  setInterval(() => {
    if (!document.hidden) refreshPresence();
  }, 5000);
} else {
  presenceStatus.textContent = "";
  presenceStatus.hidden = true;
}
