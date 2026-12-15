# Hướng dẫn từ đầu: cài ứng dụng → thu âm → đóng gói → sử dụng

Làm lần lượt 6 phần dưới đây. Phần 1 và Phần 4b cần máy tính; các phần còn lại làm trên điện thoại.

## Phần 0. Chuẩn bị

| Cần gì | Để làm gì |
|---|---|
| Máy tính Windows có mạng | Đưa ứng dụng lên mạng, đóng gói âm thanh |
| Điện thoại Android có **Chrome** | Cài và dùng ứng dụng |
| Tài khoản GitHub (miễn phí, đăng ký ở github.com) | Nơi đặt ứng dụng, có sẵn HTTPS |
| Node.js bản LTS (tải ở nodejs.org) | Chỉ cần ở Phần 4b |
| Tệp `phien-dich-kham-benh.zip` | Mã nguồn ứng dụng |

Vì sao phải đưa lên mạng? Điện thoại chỉ cho **cài ứng dụng web** và **dùng micro** khi trang mở qua
địa chỉ `https://`. Sau lần cài đầu, ứng dụng chạy **không cần mạng**.

## Phần 1. Đưa ứng dụng lên GitHub Pages (làm 1 lần, trên máy tính)

1. Giải nén `phien-dich-kham-benh.zip`. Được thư mục `phien-dich-kham-benh`, bên trong có `index.html`, `js`, `css`…
2. Vào github.com, đăng nhập. Bấm **+** (góc trên phải) → **New repository**.
   - Repository name: `phien-dich-kham-benh`
   - Chọn **Public** (GitHub Pages miễn phí cần kho công khai).
   - **Không** tích "Add a README file". Bấm **Create repository**.
3. Ở trang kho vừa tạo, bấm liên kết **uploading an existing file**.
4. Mở thư mục `phien-dich-kham-benh` trên máy, **chọn tất cả những gì bên trong** (Ctrl + A) rồi kéo
   thả vào trang GitHub. Kéo nội dung bên trong, **không** kéo cả thư mục ngoài cùng.
   Đợi tải xong, bấm **Commit changes**.
5. Kiểm tra: ở trang chính của kho phải thấy ngay `index.html` (không nằm trong thư mục con).
6. Vào **Settings → Pages**. Ở "Build and deployment": Source chọn **Deploy from a branch**,
   Branch chọn **main** và **/ (root)** → **Save**.
7. Đợi 1–2 phút, tải lại trang Settings → Pages. Sẽ hiện địa chỉ dạng
   `https://<tên-tài-khoản>.github.io/phien-dich-kham-benh/`. Đây là **địa chỉ ứng dụng**.

> Kho công khai nghĩa là ai cũng xem được mã và các tệp âm thanh. **Không có dữ liệu bệnh nhân** trên
> GitHub (hồ sơ chỉ nằm trên điện thoại). Cần nói rõ với người thu âm rằng giọng của họ sẽ được công
> khai cùng ứng dụng, và xin họ đồng ý.

## Phần 2. Cài lên điện thoại

1. Điện thoại có mạng, mở **Chrome**, gõ địa chỉ ứng dụng ở Phần 1.
2. Đợi trang hiện xong và để yên khoảng 10 giây (ứng dụng đang lưu mọi tệp vào máy).
3. Bấm **⋮** (góc trên phải) → **Cài đặt ứng dụng** (hoặc **Thêm vào màn hình chính**) → **Cài đặt**.
4. Mở ứng dụng bằng biểu tượng **Phiên dịch** trên màn hình chính.
5. Thử: bật **chế độ máy bay**, đóng hẳn rồi mở lại ứng dụng. Vẫn chạy là đã cài đúng.

Làm như vậy cho mọi điện thoại cần dùng.

## Phần 3. Thu âm (trên một điện thoại, gọi là "máy thu")

Trước khi thu: bộ câu hỏi nên được y bác sĩ duyệt xong; người thu là người bản ngữ, đã đồng ý.

1. Mở ứng dụng → **Trang chủ → Thu âm**. Ở mục Bit rate chọn **24 kbps**.
2. Bấm **Bắt đầu phiên thu âm**. Chọn **thứ tiếng** (H'Mông hoặc Thái) và **nhóm câu**
   (hoặc "Tất cả nhóm câu"). Để bật "Chỉ câu chưa có giọng" và "Nghe lại ngay sau khi thu".
3. Bấm **Bắt đầu**. Lần đầu điện thoại hỏi quyền micro: chọn **Cho phép**.
4. Với mỗi câu:
   - Người thu đọc câu tiếng Việt hiện trên màn hình, nghĩ cách nói bằng tiếng dân tộc.
   - Bấm **nút đỏ**, nói câu đó, bấm nút đỏ lần nữa để dừng.
   - Ứng dụng tự phát lại. Chưa ưng thì bấm nút đỏ thu lại; ưng rồi bấm **Câu tiếp**.
5. Thu hết thì ứng dụng báo "Xong phiên". Có thể dừng giữa chừng bất cứ lúc nào: lần sau mở
   phiên mới, ứng dụng chỉ đưa ra các câu còn thiếu.
6. Làm lại từ bước 2 cho thứ tiếng còn lại.
7. **Sau mỗi buổi thu**: Thu âm → Gói âm thanh → **Xuất gói**. Tệp `goi-am-thanh-<ngày>.json` nằm
   trong thư mục **Tải xuống (Download)** của điện thoại. Chép tệp này vào máy tính để cất giữ.

Mẹo:
- Phòng yên tĩnh, tắt quạt; cầm máy cách miệng khoảng một gang tay; nói chậm, rõ.
- Các câu dặn thuốc (nhóm L) là đoạn ngắn để ghép nối: thu đúng đoạn đó, không thêm lời.
- Ghi lại bảng "mã câu – câu tiếng Việt – cách nói tiếng dân tộc – người dịch" để đưa vào hồ sơ dự thi.

## Phần 4. Đưa âm thanh sang các máy khác

### 4a. Cách nhanh, không cần máy tính

1. Gửi tệp gói từ máy thu sang máy kia (Bluetooth, Zalo, cáp, thẻ nhớ…). Trên máy thu có thể dùng nút
   **Gửi gói** ở màn hình Thu âm.
2. Trên máy kia: mở ứng dụng → **Thu âm → Nhập gói** → chọn tệp vừa nhận.
3. Ứng dụng báo "Đã nhập … câu mới". Xong.

### 4b. Đóng gói vào ứng dụng (mọi máy cài mới đều có sẵn giọng)

1. Cài **Node.js LTS** trên máy tính (nodejs.org → tải bản LTS → cài, bấm Next đến hết).
2. Chép tệp gói (ví dụ `goi-am-thanh-2026-12-15.json`) vào thư mục `phien-dich-kham-benh` trên máy tính.
3. Mở thư mục đó trong File Explorer, bấm vào thanh địa chỉ, gõ `cmd` rồi Enter. Một cửa sổ đen hiện ra.
4. Gõ lệnh (đổi tên tệp cho đúng) rồi Enter:
   ```
   node tools\tach-goi-am-thanh.js goi-am-thanh-2026-12-15.json
   ```
   Lệnh tạo các tệp trong thư mục `audio\hm`, `audio\th`, cập nhật `data\audio-index.json` và in ra
   danh sách câu còn thiếu.
5. Mở `sw.js` bằng Notepad, ở dòng 2 tăng số phiên bản: `pdkb-v4` → `pdkb-v5` (lần sau `v6`…). Lưu lại.
6. Lên trang kho trên GitHub → **Add file → Upload files** → kéo vào **thư mục `audio`**,
   **thư mục `data`** và **tệp `sw.js`** → **Commit changes**.
7. Đợi 1–2 phút để GitHub cập nhật.
   - Máy **cài mới**: làm như Phần 2, có sẵn giọng.
   - Máy **đã cài**: mở ứng dụng khi có mạng, đợi 10 giây, đóng hẳn rồi mở lại.
8. Kiểm tra: Trang chủ hiện "Đã có giọng H'Mông cho …/114 câu".

## Phần 5. Sử dụng khi khám

- **Hỏi bệnh**: chọn bệnh nhân mới / bệnh nhân cũ (tìm theo mã) / khám không lưu hồ sơ. Ứng dụng hỏi
  lần lượt; bệnh nhân nghe giọng và chạm hình để trả lời. Hết luồng sẽ ra **Phiếu** tóm tắt.
- **Tìm câu**: gõ vài chữ (có dấu hay không đều được) để tìm nhanh một câu cần hỏi.
- **Dặn thuốc**: chọn số lần, số viên, trước/sau ăn, số ngày → bấm Phát.
- **Hồ sơ bệnh nhân**: ghi **mã bệnh nhân** (ví dụ `K7-0012`) vào sổ khám của người bệnh để lần sau
  tìm lại. Hằng tuần vào Hồ sơ bệnh nhân → **Sao lưu ra tệp**, cất tệp trên máy tính của trạm
  (tệp chứa thông tin sức khỏe: không gửi qua mạng xã hội).
- Làm **thí nghiệm** thì luôn chọn "Khám không lưu hồ sơ".

## Phần 6. Khi gặp trục trặc

| Hiện tượng | Cách xử lý |
|---|---|
| Trang GitHub báo 404 | `index.html` chưa nằm ở gốc kho, hoặc chưa bật Pages (Phần 1 bước 5–6). Đợi thêm vài phút. |
| Không thấy mục "Cài đặt ứng dụng" | Phải dùng Chrome và địa chỉ `https://…github.io/…`. Tải lại trang, đợi 10 giây. |
| Không thu được âm | Cài đặt điện thoại → Ứng dụng → Chrome → Quyền → **Micro: Cho phép**. |
| Bấm "Xuất gói" không thấy tệp | Xem thư mục Tải xuống (Download) bằng ứng dụng Tệp/Files. |
| Cập nhật xong nhưng máy cũ chưa có giọng mới | Kiểm tra đã tăng số trong `sw.js` chưa; mở ứng dụng khi có mạng, đóng rồi mở lại 2 lần. |
| Cửa sổ đen báo `'node' is not recognized` | Cài Node.js xong phải đóng và mở lại cửa sổ `cmd`. |
| Lỡ gỡ ứng dụng, mất bản thu | Nhập lại tệp gói đã xuất (Phần 4a). Vì vậy luôn xuất gói sau mỗi buổi thu. |
