import { guardPage } from "./phan-quyen.js";

const current = await guardPage(["sinh_vien"]);

if (current) {
    document
        .querySelectorAll("#header-avatar, .avatar-sm, #profile-avatar-preview")
        .forEach((avatar) => {
            avatar.src = "../../assets/images/đaiien.jpg";
        });
}
