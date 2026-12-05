import { guardPage } from './phan-quyen.js';
import { handleLogout } from './logout.js';
import { db, Query } from './main.js';

const els = {
  sidebar: document.getElementById('sidebar'),
  btnToggleSidebar: document.getElementById('btn-toggle-sidebar'),
  btnLogout: document.getElementById('btn-logout'),
  studentName: document.getElementById('header-student-name'),
  studentId: document.getElementById('header-student-id'),
  globalSearch: document.getElementById('global-search'),
  semesterSelector: document.getElementById('semester-selector'),
  headerDate: document.getElementById('header-date'),
  headerTime: document.getElementById('header-time'),
  unreadNotifyCount: document.getElementById('unread-notify-count'),
  statTotalCourses: document.getElementById('stat-total-courses'),
  statPendingAssignments: document.getElementById('stat-pending-assignments'),
  statUpcomingExams: document.getElementById('stat-upcoming-exams'),
  statGpa: document.getElementById('stat-gpa'),
  timelineList: document.getElementById('timeline-list'),
  notificationList: document.getElementById('notification-list'),
  btnMarkAllRead: document.getElementById('btn-mark-all-read'),
  filterPills: document.querySelectorAll('.filter-pills .pill'),
};

let allTimelineItems = [];
let activeFilter = 'all';
let searchKeyword = '';

// 1. Đồng hồ ngày giờ thực tế trên header
function startClock() {
  const update = () => {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();

    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');

    if (els.headerDate) {
      els.headerDate.textContent = `${dd}/${mm}/${yyyy}`;
      els.headerDate.setAttribute('datetime', `${yyyy}-${mm}-${dd}`);
    }
    if (els.headerTime) {
      els.headerTime.textContent = `${hh}:${min}:${ss}`;
      els.headerTime.setAttribute('datetime', `${hh}:${min}:${ss}`);
    }
  };
  update();
  setInterval(update, 1000);
}

// 2. Hiển thị thông tin sinh viên từ Auth & bảng users
function renderUserProfile(session) {
  const { authUser, userDoc } = session;
  const fullName = userDoc?.fullName || userDoc?.name || authUser.name || 'Đặng Hoàn Khôi';
  const studentCode = userDoc?.studentCode || userDoc?.mssv || authUser.prefs?.mssv || '23004067';

  if (els.studentName) els.studentName.textContent = fullName;
  if (els.studentId) els.studentId.textContent = `MSSV: ${studentCode}`;
}

// 3. Tải dữ liệu tổng quan từ Appwrite (có fallback nếu bảng/cột chưa có)
async function loadDashboardData(semester) {
  try {
    const [subjectsRes, assignmentsRes, submissionsRes] = await Promise.allSettled([
      db.list('subjects', [Query.limit(100)]),
      db.list('assignments', [Query.orderAsc('$createdAt'), Query.limit(100)]),
      db.list('submissions', [Query.limit(100)]),
    ]);

    const subjects =
      subjectsRes.status === 'fulfilled' ? subjectsRes.value.documents : [];
    const assignments =
      assignmentsRes.status === 'fulfilled' ? assignmentsRes.value.documents : [];
    const submissions =
      submissionsRes.status === 'fulfilled' ? submissionsRes.value.documents : [];

    // Lọc theo học kỳ nếu document có trường semester
    const filteredSubjects = semester
      ? subjects.filter((s) => !s.semester || s.semester === semester)
      : subjects;

    const filteredAssignments = semester
      ? assignments.filter((a) => !a.semester || a.semester === semester)
      : assignments;

    const submittedAssignmentIds = new Set(
      submissions.map((sub) => sub.assignmentId).filter(Boolean)
    );

    const pendingAssignments = filteredAssignments.filter(
      (a) => !submittedAssignmentIds.has(a.$id) && a.status !== 'submitted'
    );

    if (filteredSubjects.length > 0 && els.statTotalCourses) {
      els.statTotalCourses.textContent = String(filteredSubjects.length);
    }
    if (filteredAssignments.length > 0 && els.statPendingAssignments) {
      els.statPendingAssignments.textContent = String(pendingAssignments.length);
    }

    // Chuyển đổi assignments thành dữ liệu dòng thời gian nếu có dữ liệu từ Appwrite
    if (filteredAssignments.length > 0) {
      allTimelineItems = filteredAssignments.slice(0, 8).map((item) => {
        const dueDate = item.dueDate ? new Date(item.dueDate) : null;
        const isToday =
          dueDate && dueDate.toDateString() === new Date().toDateString();

        return {
          type: isToday ? 'today' : 'deadline',
          cssClass: isToday ? 'type-class' : 'type-deadline',
          timeText: dueDate
            ? `${dueDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} | ${dueDate.toLocaleDateString('vi-VN')}`
            : 'Chưa có hạn chót',
          datetimeAttr: item.dueDate || '',
          title: item.title || item.name || 'Bài tập học phần',
          subText: item.subjectName || item.description || 'Xem chi tiết bài tập',
          href: `assignment-detail.html?id=${encodeURIComponent(item.$id)}`,
          linkLabel: 'Xem bài tập',
        };
      });
      renderTimeline();
    }
  } catch (err) {
    console.warn('Đang giữ dữ liệu hiển thị hiện tại:', err.message);
  }
}

// 4. Render & lọc danh sách Lịch trình & Hạn chót
function renderTimeline() {
  if (!els.timelineList) return;

  if (allTimelineItems.length === 0) {
    // Lấy sẵn các item đang có trong HTML làm dữ liệu ban đầu để lọc được ngay
    allTimelineItems = Array.from(els.timelineList.querySelectorAll('.timeline-item')).map((li) => {
      const timeEl = li.querySelector('time');
      const titleEl = li.querySelector('strong');
      const pEl = li.querySelector('p');
      const linkEl = li.querySelector('a');
      const timeText = timeEl?.textContent || '';
      const isToday = timeText.toLowerCase().includes('hôm nay');
      const isDeadline = li.classList.contains('type-deadline');

      return {
        type: isToday ? 'today' : isDeadline ? 'deadline' : 'exam',
        cssClass: li.className.replace('timeline-item', '').trim() || 'type-class',
        timeText,
        datetimeAttr: timeEl?.getAttribute('datetime') || '',
        title: titleEl?.textContent || '',
        subText: pEl?.textContent || '',
        href: linkEl?.getAttribute('href') || '#',
        linkLabel: linkEl?.textContent || 'Chi tiết',
      };
    });
  }

  const kw = searchKeyword.trim().toLowerCase();
  const visibleItems = allTimelineItems.filter((item) => {
    const matchFilter =
      activeFilter === 'all' ||
      (activeFilter === 'today' && item.type === 'today') ||
      (activeFilter === 'deadline' && item.type === 'deadline');

    const matchSearch =
      !kw ||
      item.title.toLowerCase().includes(kw) ||
      item.subText.toLowerCase().includes(kw);

    return matchFilter && matchSearch;
  });

  if (visibleItems.length === 0) {
    els.timelineList.innerHTML = `<li class="timeline-item"><p>Không có lịch trình hoặc hạn chót phù hợp.</p></li>`;
    return;
  }

  els.timelineList.innerHTML = visibleItems
    .map(
      (item) => `
      <li class="timeline-item ${item.cssClass}">
        <time datetime="${item.datetimeAttr}">${item.timeText}</time>
        <div class="timeline-content">
          <strong>${item.title}</strong>
          <p>${item.subText} • <a href="${item.href}">${item.linkLabel}</a></p>
        </div>
      </li>
    `
    )
    .join('');
}

// 5. Xử lý thông báo hệ thống & đánh dấu đã đọc
function updateUnreadBadge() {
  if (!els.notificationList || !els.unreadNotifyCount) return;
  const unreadCount = els.notificationList.querySelectorAll('.notification-item.unread').length;
  els.unreadNotifyCount.textContent = String(unreadCount);
}

function bindEvents() {
  // Thu gọn / mở sidebar
  els.btnToggleSidebar?.addEventListener('click', () => {
    els.sidebar?.classList.toggle('collapsed');
  });

  // Đăng xuất qua logout.js
  els.btnLogout?.addEventListener('click', async () => {
    await handleLogout('/src/pages/login/index.html');
  });

  // Lọc lịch trình theo pill
  els.filterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      els.filterPills.forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      activeFilter = pill.dataset.filter || 'all';
      renderTimeline();
    });
  });

  // Tìm kiếm nhanh
  els.globalSearch?.addEventListener('input', (e) => {
    searchKeyword = e.target.value || '';
    renderTimeline();
  });

  // Đổi học kỳ
  els.semesterSelector?.addEventListener('change', async (e) => {
    await loadDashboardData(e.target.value);
  });

  // Đánh dấu tất cả thông báo đã đọc
  els.btnMarkAllRead?.addEventListener('click', () => {
    els.notificationList?.querySelectorAll('.notification-item.unread').forEach((item) => {
      item.classList.remove('unread');
    });
    updateUnreadBadge();
  });

  // Click từng thông báo để đánh dấu đã đọc
  els.notificationList?.addEventListener('click', (e) => {
    const item = e.target.closest('.notification-item.unread');
    if (item) {
      item.classList.remove('unread');
      updateUnreadBadge();
    }
  });
}

// Khởi chạy trang sinh viên
startClock();
bindEvents();
updateUnreadBadge();
renderTimeline();

const session = await guardPage(['sinh-vien']);
if (session) {
  renderUserProfile(session);
  await loadDashboardData(els.semesterSelector?.value || '2026-1');
}