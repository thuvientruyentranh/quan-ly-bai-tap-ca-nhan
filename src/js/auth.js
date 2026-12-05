import {
    account,
    tablesDB,
    APPWRITE_CONFIG,
    Query
} from "./appwrite.js";

const { databaseId, tables } = APPWRITE_CONFIG;
const REMEMBER_EMAIL_KEY = "saved_login_email";

// Khôi phục email đã lưu khi mở trang đăng nhập
export function initRememberEmail() {
    const emailInput = document.getElementById("email");
    const rememberCheckbox = document.getElementById("remember-email");

    if (!emailInput || !rememberCheckbox) return;

    const savedEmail = localStorage.getItem(REMEMBER_EMAIL_KEY);
    if (savedEmail) {
        emailInput.value = savedEmail;
        rememberCheckbox.checked = true;
    }
}

// Lưu hoặc xóa email dựa theo trạng thái checkbox #remember-email
export function saveOrClearRememberedEmail(email) {
    const rememberCheckbox = document.getElementById("remember-email");
    if (!rememberCheckbox) return;

    if (rememberCheckbox.checked) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
    } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
    }
}

// Đăng nhập
export async function loginWithEmail(email, password) {

    // Kiểm tra xem đã có phiên đăng nhập chưa
    let hasSession = false;

    try {
        await account.get();
        hasSession = true;
    } catch (error) {
        // 401 nghĩa là chưa có phiên đăng nhập
        if (error.code !== 401) {
            throw error;
        }
    }

    // Nếu đã có phiên đăng nhập thì xóa phiên cũ
    if (hasSession) {
        await account.deleteSession({
            sessionId: "current"
        });
    }

    // Tạo phiên đăng nhập mới
    return await account.createEmailPasswordSession({
        email,
        password
    });
}

// Đăng xuất
export async function logoutSession() {
    return await account.deleteSession({
        sessionId: "current"
    });
}

// Lấy tài khoản và quyền hiện tại
export async function getCurrentUserWithRole() {

    // Lấy tài khoản Authentication
    const authUser = await account.get();

    // Tìm hồ sơ trong bảng Users
    const result = await tablesDB.listRows({
        databaseId,
        tableId: tables.users,
        queries: [
            Query.equal("UserId", authUser.$id),
            Query.limit(1)
        ]
    });

    const userDoc = result.rows[0];

    // Kiểm tra hồ sơ
    if (!userDoc) {
        throw new Error("Không tìm thấy hồ sơ người dùng!");
    }

    // Kiểm tra quyền
    if (!userDoc.role) {
        throw new Error("Tài khoản chưa được phân quyền!");
    }

    // Kiểm tra trạng thái
    if (userDoc.status !== "active") {
        throw new Error("Tài khoản đã bị khóa hoặc ngừng hoạt động!");
    }

    return {
        authUser,
        userDoc,
        role: userDoc.role,
        status: userDoc.status
    };
}
// Gửi email chứa đường dẫn đặt lại mật khẩu
export async function sendPasswordRecovery(email) {
    const redirectUrl = `${window.location.origin}/index.html`;
    return await account.createRecovery({
        email,
        url: redirectUrl
    });
}

// Hoàn tất đặt lại mật khẩu mới khi người dùng bấm link trong email
export async function completePasswordRecovery(userId, secret, password) {
    return await account.updateRecovery({
        userId,
        secret,
        password
    });
}