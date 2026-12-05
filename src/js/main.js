import {
    loginWithEmail,
    initRememberEmail,
    saveOrClearRememberedEmail,
    sendPasswordRecovery,
    completePasswordRecovery
} from "./auth.js";
import { redirectByRole, checkAccessRole } from "./phan-quyen.js";

const authTitle = document.getElementById("auth-title");
const loginForm = document.getElementById("login-form");
const forgotForm = document.getElementById("forgot-form");
const resetForm = document.getElementById("reset-form");
const statusMessage = document.getElementById("status-message");

const submitBtn = document.getElementById("submit-btn");
const sendRecoveryBtn = document.getElementById("send-recovery-btn");
const resetPasswordBtn = document.getElementById("reset-password-btn");

const forgotPasswordLink = document.getElementById("forgot-password-link");
const backToLoginLink = document.getElementById("back-to-login-link");

// Hàm chuyển đổi giao diện giữa 3 form
function switchAuthView(view) {
    if (!loginForm || !forgotForm || !resetForm) return;

    loginForm.hidden = view !== "login";
    forgotForm.hidden = view !== "forgot";
    resetForm.hidden = view !== "reset";
    statusMessage.textContent = "";

    if (view === "login") authTitle.textContent = "Đăng nhập";
    if (view === "forgot") authTitle.textContent = "Quên mật khẩu";
    if (view === "reset") authTitle.textContent = "Đặt lại mật khẩu";
}

document.addEventListener("DOMContentLoaded", async () => {
    if (!loginForm) {
        await checkAccessRole("sinh_vien", "/index.html");
        return;
    }

    // Kiểm tra xem người dùng có đang mở trang từ link khôi phục trong email không
    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get("userId");
    const secret = urlParams.get("secret");

    if (userId && secret) {
        switchAuthView("reset");
    } else {
        switchAuthView("login");
        initRememberEmail();
    }
});

// Chuyển sang form Quên mật khẩu
if (forgotPasswordLink) {
    forgotPasswordLink.addEventListener("click", (event) => {
        event.preventDefault();
        const currentEmail = document.getElementById("email")?.value.trim();
        const recoveryEmailInput = document.getElementById("recovery-email");

        if (currentEmail && recoveryEmailInput) {
            recoveryEmailInput.value = currentEmail;
        }
        switchAuthView("forgot");
    });
}

// Quay lại form Đăng nhập
if (backToLoginLink) {
    backToLoginLink.addEventListener("click", (event) => {
        event.preventDefault();
        switchAuthView("login");
    });
}

// 1. Xử lý Đăng nhập
if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        try {
            submitBtn.disabled = true;
            statusMessage.textContent = "Đang đăng nhập...";

            await loginWithEmail(email, password);
            saveOrClearRememberedEmail(email);
            await redirectByRole();
        } catch (error) {
            console.error("Lỗi đăng nhập:", error);
            statusMessage.textContent = error.message || "Đăng nhập thất bại!";
        } finally {
            submitBtn.disabled = false;
        }
    });
}

// 2. Xử lý gửi yêu cầu Quên mật khẩu
if (forgotForm) {
    forgotForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document.getElementById("recovery-email").value.trim();
        if (!email) {
            statusMessage.textContent = "Vui lòng nhập địa chỉ email!";
            return;
        }

        try {
            sendRecoveryBtn.disabled = true;
            statusMessage.textContent = "Đang gửi liên kết khôi phục...";

            await sendPasswordRecovery(email);
            statusMessage.textContent =
                "Đã gửi liên kết đặt lại mật khẩu! Vui lòng kiểm tra hộp thư (kể cả mục Spam).";
        } catch (error) {
            console.error("Lỗi gửi khôi phục:", error);
            statusMessage.textContent =
                error.message || "Không thể gửi email khôi phục!";
        } finally {
            sendRecoveryBtn.disabled = false;
        }
    });
}

// 3. Xử lý cập nhật mật khẩu mới
if (resetForm) {
    resetForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const newPassword = document.getElementById("new-password").value;
        const confirmPassword = document.getElementById("confirm-password").value;

        if (newPassword.length < 8) {
            statusMessage.textContent = "Mật khẩu mới phải có ít nhất 8 ký tự!";
            return;
        }

        if (newPassword !== confirmPassword) {
            statusMessage.textContent = "Mật khẩu xác nhận không khớp!";
            return;
        }

        const urlParams = new URLSearchParams(window.location.search);
        const userId = urlParams.get("userId");
        const secret = urlParams.get("secret");

        try {
            resetPasswordBtn.disabled = true;
            statusMessage.textContent = "Đang cập nhật mật khẩu...";

            await completePasswordRecovery(userId, secret, newPassword);

            // Xóa userId và secret khỏi thanh địa chỉ URL
            window.history.replaceState({}, document.title, "/index.html");

            switchAuthView("login");
            statusMessage.textContent =
                "Đặt lại mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới.";
        } catch (error) {
            console.error("Lỗi đặt lại mật khẩu:", error);
            statusMessage.textContent =
                error.message || "Liên kết đã hết hạn hoặc không hợp lệ!";
        } finally {
            resetPasswordBtn.disabled = false;
        }
    });
}