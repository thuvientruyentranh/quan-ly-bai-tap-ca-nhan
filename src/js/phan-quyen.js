import {
    getCurrentUserWithRole,
    logoutSession
} from "./auth.js";

// Danh sách trang theo Role
export const ROLE_REDIRECT_MAP = {
    admin: "/src/pages/admin/dashboard.html",

    sinh_vien: "/src/pages/sinh-vien/dashboard.html",

    giang_vien: "/src/pages/giang-vien/dashboard.html",

    co_van_hoc_tap:
        "/src/pages/co-van-hoc-tap/dashboard.html",

    phong_dao_tao:
        "/src/pages/phong-dao-tao/dashboard.html",

    khoa: "/src/pages/khoa/dashboard.html"
};

// Lấy trang theo Role
export function getRolePage(role) {
    return ROLE_REDIRECT_MAP[role] || null;
}

// Điều hướng sau đăng nhập
export async function redirectByRole() {
    const current = await getCurrentUserWithRole();

    if (current.status !== "active") {
        await logoutSession();
        throw new Error("Tài khoản không hoạt động hoặc đã bị khóa!");
    }

    const destination = getRolePage(current.role);

    if (!destination) {
        await logoutSession();
        throw new Error("Role không hợp lệ!");
    }

    window.location.replace(destination);
}

// Đổ fullname, MSSV và avatar lên giao diện
export function renderUserProfileUI(userProfile) {
    if (!userProfile) return;

    const data =
        userProfile.userDoc ||
        userProfile.profile ||
        userProfile.user ||
        userProfile.data ||
        userProfile.row ||
        userProfile.doc ||
        userProfile;

    const fullnameEl =
        document.getElementById("header-fullname") ||
        document.querySelector(".user-name") ||
        document.querySelector(".user-info h4");

    const studentCodeEl =
        document.getElementById("header-student-code") ||
        document.querySelector(".user-id") ||
        document.querySelector(".user-info p");

    const avatarEl =
        document.getElementById("header-avatar") ||
        document.querySelector(".avatar-sm") ||
        document.querySelector(".user-profile .avatar");
    const profileFullnameEl = document.getElementById("prof-fullname");
    const profileStudentCodeEl = document.getElementById("prof-student-id");

    const fullname =
        data.fullName ||
        data.fullname ||
        data.name ||
        userProfile.fullName ||
        userProfile.fullname ||
        userProfile.name ||
        userProfile.authUser?.name ||
        "Người dùng";

    const code =
        data.studentCode ||
        data.student_code ||
        data.mssv ||
        userProfile.studentCode ||
        userProfile.student_code ||
        userProfile.mssv ||
        "---";

    const avatarUrl =
        data.avatarUrl ||
        data.avatar ||
        userProfile.avatarUrl ||
        userProfile.avatar;

    if (fullnameEl) {
        fullnameEl.textContent = fullname;
    }

    if (studentCodeEl) {
        studentCodeEl.textContent = `MSSV: ${code}`;
    }

    if (profileFullnameEl) {
        profileFullnameEl.value = fullname;
    }

    if (profileStudentCodeEl) {
        profileStudentCodeEl.value = code;
    }

    if (avatarEl && avatarUrl) {
        avatarEl.src = avatarUrl;
    }
}
// Bảo vệ trang HTML
export async function guardPage(
    allowedRoles = [],
    loginUrl = "/index.html"
) {
    try {
        const current = await getCurrentUserWithRole();

        // Kiểm tra trạng thái
        if (current.status !== "active") {
            await logoutSession();
            window.location.replace(loginUrl);
            return null;
        }

        // Kiểm tra Role
        if (
            allowedRoles.length > 0 &&
            !allowedRoles.includes(current.role)
        ) {
            const destination = getRolePage(current.role);

            window.location.replace(destination || loginUrl);
            return null;
        }

        // Tự động hiển thị fullname & MSSV khi trang được phép truy cập
        renderUserProfileUI(current);

        return current;

    } catch (error) {
        console.error("Lỗi kiểm tra quyền:", error);
        window.location.replace(loginUrl);
        return null;
    }
}

// Hàm kiểm tra quyền theo từng role (dùng cho main.js)
export async function checkAccessRole(requiredRole, loginUrl = "/index.html") {
    const allowedRoles = requiredRole ? [requiredRole] : [];
    const current = await guardPage(allowedRoles, loginUrl);
    return Boolean(current);
}