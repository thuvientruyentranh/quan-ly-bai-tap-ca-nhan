
import { logoutSession } from "./auth.js";

const btnLogout = document.getElementById("btn-logout")
    || document.getElementById("btnLogout");

if (btnLogout) {
    btnLogout.addEventListener("click", async () => {
        try {
            btnLogout.disabled = true;
            btnLogout.textContent = "Đang đăng xuất...";

            // Xóa Session Appwrite
            await logoutSession();

            // Quay về trang đăng nhập
            window.location.replace("/index.html");

        } catch (error) {
            console.error("Lỗi đăng xuất:", error);

            alert("Đăng xuất thất bại: " + error.message);

            btnLogout.disabled = false;
            btnLogout.textContent = "Đăng xuất";
        }
    });
}
