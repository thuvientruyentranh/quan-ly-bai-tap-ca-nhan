import { account, tablesDB, APPWRITE_CONFIG, Query } from "./appwrite.js";

export async function loadUserProfileHeader() {
    try {
        // 1. Lấy tài khoản đang đăng nhập từ Appwrite Auth
        const currentUser = await account.get();

        // 2. Truy vấn bảng users qua TablesDB
        const response = await tablesDB.listRows({
            databaseId: APPWRITE_CONFIG.databaseId,
            tableId: APPWRITE_CONFIG.tables.users,
            queries: [
                Query.equal("email", currentUser.email)
            ]
        });

        const rows = response.rows || response.documents || [];
        if (rows.length > 0) {
            const userData = rows[0];

            // 3. Đổ dữ liệu lên giao diện sidebar / header
            const fullnameEl =
                document.getElementById("header-fullname") ||
                document.querySelector(".user-name");
            const studentCodeEl =
                document.getElementById("header-student-code") ||
                document.querySelector(".user-id");
            const avatarEl =
                document.getElementById("header-avatar") ||
                document.querySelector(".avatar-sm");

            if (fullnameEl) {
                fullnameEl.textContent = userData.fullname || currentUser.name || "Sinh viên";
            }

            if (studentCodeEl) {
                // Kiểm tra lại đúng tên cột trên bảng users (studentCode hay studentDode)
                const code = userData.studentCode || userData.studentDode || "---";
                studentCodeEl.textContent = `MSSV: ${code}`;
            }

            if (avatarEl && userData.avatarUrl) {
                avatarEl.src = userData.avatarUrl;
            }
        }
    } catch (error) {
        console.error("Lỗi khi tải thông tin người dùng lên header:", error);
    }
}