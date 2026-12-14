# Tfocus

Tfocus dùng React 19, TypeScript, Vite, Tailwind CSS v4, Motion và Tauri v2 cho macOS.

- `src/App.tsx` điều phối giao diện, trạng thái dùng chung, tiến trình học và media.
- `src/components/` chứa Timer, TaskList, MacHeader, Chill Zone, Settings và các màn hình phần thưởng.
- `src/utils/` chứa logic nguồn media, âm thanh, streak, gacha và inventory. `src/index.css` chứa CSS dùng chung.
- `src-tauri/` chứa Rust entry points, cấu hình cửa sổ, quyền Tauri và đóng gói app.

## Khi thay đổi dự án

- Bảo toàn dữ liệu `localStorage` của người dùng, gồm streak, task, xu, inventory, media sources và thiết lập. Đọc được dữ liệu cũ. Nếu cần đổi schema, dùng migration có phiên bản, chạy lặp an toàn và kiểm tra nâng cấp với dữ liệu cũ.
- Ưu tiên trải nghiệm native macOS. Kiểm tra bàn phím, focus, reduced motion và độ mượt trên Tauri/WKWebView khi đổi giao diện, media hoặc hành vi cửa sổ.
- Sau mỗi thay đổi mã, chạy `npm run lint` (chạy `tsc --noEmit`) và `npm run build`. Với thay đổi native, kiểm tra thêm trên bản Tauri.
- Dùng các skill phù hợp trong `.agents/skills/`. Dùng Brainstorming cho thiết kế tính năng, Writing Plans cho phạm vi đã chốt, Systematic Debugging khi điều tra lỗi và Verification Before Completion trước khi báo hoàn tất.
