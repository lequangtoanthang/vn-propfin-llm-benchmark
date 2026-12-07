# Contributing to VN-PropFin-Eval (English & Tiếng Việt)

Welcome! **VN-PropFin-Eval** is architected as a **Zero-Conflict, 1-File-Per-PR Open-Source Project**. Whether you are an AI engineer, banking analyst, legal researcher, or student, you can submit a verified Pull Request in **under 3 minutes**—even directly from your web browser without installing Git or writing TypeScript!

---

## ⚡ Fastest Way: 1-Click Zero-Code PR Studio (No Terminal Needed)

1. Open **[https://toanthang.me/research/#contribute](https://toanthang.me/research/#contribute)**.
2. Choose one of 3 contribution tracks:
   - **🏦 Bank Mortgage Preset** (`registry/banks/<id>.json`)
   - **📊 Benchmark Ground-Truth Case** (`data/cases/<TEST_ID>.json`)
   - **🧠 Agent Skill Playbook** (`skills/<skill-name>/SKILL.md`)
3. Fill in the guided form -> click **"Validate & Open Pre-Filled Pull Request on GitHub"**.
4. GitHub opens with the exact file path and validated content pre-filled. Click **"Commit changes..." -> "Create pull request"**.
5. Our automated GitHub Actions CI (`VN-PropFin-Eval CI & PR Schema Gate`) validates your schema in ~25 seconds!

Need an unclaimed topic? Pick any item from **[GOOD_FIRST_ISSUES.md](./GOOD_FIRST_ISSUES.md)**!

---

## 🇻🇳 Hướng dẫn đóng góp nhanh (Dành cho Cộng đồng Việt Nam)

Dự án được thiết kế theo chuẩn **Mỗi đóng góp = 1 File độc lập**, tuyệt đối không xảy ra lỗi xung đột code (`merge conflict`). Bạn **không cần biết lập trình** vẫn có thể đóng góp PR hợp lệ trên GitHub trong 2 phút:

1. Truy cập **[https://toanthang.me/research/#contribute](https://toanthang.me/research/#contribute)** (mục **07 / Zero-Code GitHub PR Studio**).
2. Chọn 1 chủ đề chưa có người làm trong danh sách **[GOOD_FIRST_ISSUES.md](./GOOD_FIRST_ISSUES.md)** (ví dụ: thêm lãi suất vay mua nhà công khai của MB Bank, ACB, VPBank, Sacombank, Shinhan... hoặc thêm 1 tình huống Luật Đất đai 2024 / Luật Nhà ở 2023, hoặc thêm 1 `SKILL.md` phân tích tỷ suất cho thuê).
3. Nhập thông tin vào biểu mẫu trên web -> hệ thống tự kiểm tra chuẩn Schema -> bấm nút **"Open Pre-Filled Pull Request on GitHub"**.
4. Đăng nhập GitHub -> bấm **"Propose changes"** -> **"Create pull request"**.
5. Hệ thống GitHub Actions sẽ tự động kiểm tra và bật tích xanh ✅ để Maintainer duyệt Merge!

### Quy tắc bắt buộc (Data Integrity & Anti-Spam Policy)
- **Chỉ sử dụng nguồn công khai (Public Sources Only):** Mọi thông số lãi suất ngân hàng hoặc điều luật phải dẫn link website chính thức hoặc văn bản luật công khai. Tuyệt đối không đưa tài liệu mật/nội bộ của doanh nghiệp lên repo.
- **Đóng góp thực chất (No Spam PRs):** Mỗi PR phải đóng góp ít nhất 1 ngân hàng mới, 1 test case pháp lý/tài chính có tính toán chuẩn xác, một `SKILL.md` thực tiễn, hoặc cải tiến mã nguồn/tài liệu có giá trị thực. Không gửi PR sửa khoảng trắng vô nghĩa.

---

## 💻 Local Developer Workflow (Optional)

```bash
git clone https://github.com/lequangtoanthang/vn-propfin-llm-benchmark.git
cd vn-propfin-llm-benchmark
npm install

# Validate all JSON schemas & SKILL.md frontmatter
npm run validate

# Run deterministic unit tests
npm test

# Rebuild consolidated dataset & web-dashboard bundle
npm run bundle
```

By contributing, you agree that your contributions are licensed under the **MIT License**.
