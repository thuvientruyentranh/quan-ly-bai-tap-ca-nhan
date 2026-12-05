// src/js/clock.js

let clockTimer = null;

export function initRealtimeClock() {
  const dateEl = document.getElementById('header-date');
  const timeEl = document.getElementById('header-time');
  const dateTimeEl = document.getElementById('header-datetime'); // Dự phòng nếu trang khác gộp chung 1 thẻ

  if (!dateEl && !timeEl && !dateTimeEl) return;

  function updateClock() {
    const now = new Date();

    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();

    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');

    const formattedDate = `${day}/${month}/${year}`;
    const formattedTime = `${hours}:${minutes}:${seconds}`;
    const isoDate = `${year}-${month}-${day}`;

    if (dateEl) {
      dateEl.textContent = formattedDate;
      dateEl.setAttribute('datetime', isoDate);
    }

    if (timeEl) {
      timeEl.textContent = formattedTime;
      timeEl.setAttribute('datetime', formattedTime);
    }

    if (dateTimeEl) {
      dateTimeEl.textContent = `${formattedDate} | ${formattedTime}`;
      dateTimeEl.setAttribute('datetime', `${isoDate}T${formattedTime}`);
    }
  }

  // Tránh chạy trùng lặp nếu file được import nhiều lần
  if (clockTimer) clearInterval(clockTimer);

  updateClock();
  clockTimer = setInterval(updateClock, 1000);
}

// Tự động kích hoạt khi nhúng trực tiếp bằng thẻ <script type="module">
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initRealtimeClock);
} else {
  initRealtimeClock();
}