# Phiên dịch khám bệnh

Ứng dụng hỗ trợ hỏi bệnh song ngữ Việt – tiếng dân tộc (H'Mông, Thái…), chạy **không cần Internet**,
dành cho y bác sĩ ở cơ sở y tế vùng cao. Bệnh nhân nghe câu hỏi bằng tiếng mẹ đẻ và trả lời bằng cách
chạm vào hình. Làm theo kế hoạch dự án KHKT "Phiên dịch khám bệnh".

Ứng dụng là một trang web cài được lên điện thoại (PWA): mở một lần khi có mạng, chọn
"Thêm vào màn hình chính", từ đó dùng được cả khi không có mạng. Chạy được trên Android RAM 2 GB.
Mã nguồn không dùng thư viện ngoài nào; cả ứng dụng (chưa kể âm thanh) khoảng 250 KB, gồm phông chữ
Be Vietnam Pro đóng gói kèm (giấy phép SIL Open Font License) để chữ tiếng Việt hiển thị đẹp cả khi không có mạng.
Giao diện có chế độ sáng/tối theo máy, thanh điều hướng dưới đáy để thao tác một tay.

## Các màn hình

| Màn hình | Ai dùng | Chức năng |
|---|---|---|
| Trang chính | Y bác sĩ | Chọn ngôn ngữ, chọn chế độ, bật/tắt tự phát âm thanh |
| Hỏi bệnh theo luồng | Hai bên | Hiện câu tiếng Việt, tự phát giọng tiếng dân tộc, bệnh nhân chạm hình để trả lời; câu sau đổi theo câu trả lời. Có nút Phát lại, "Hiểu không?" (A07), "Chờ" (A08), Câu trước, Bỏ qua |
| Tìm câu nhanh | Y bác sĩ | Gõ vài chữ (có dấu hay không), hiện 3 câu khớp nhất, chạm để phát và ghi câu trả lời |
| Bản đồ cơ thể | Bệnh nhân | Hình người mặt trước và sau, 21 vùng; chạm để chỉ chỗ đau (chọn được nhiều chỗ) |
| Dặn dò dùng thuốc | Y bác sĩ | Chọn số lần, số viên, trước/sau ăn, buổi, số ngày; ứng dụng ghép các đoạn âm thanh thành câu dặn. Có thể thu nguyên câu cho tổ hợp hay dùng |
| Phiếu tóm tắt | Y bác sĩ | Tự tổng hợp câu trả lời thành đoạn mô tả triệu chứng tiếng Việt; ghi thời gian hỏi; không lưu tên |

**Hồ sơ bệnh nhân** (từ bản này): lưu lịch sử khám của từng người để lần sau không phải hỏi lại từ đầu.
Xem mục "Hồ sơ bệnh nhân" bên dưới.

Màn hình phụ: **Thu âm** (phiên thu lần lượt từng câu ở 12/24/48 kbps, xuất/nhập gói âm thanh), **Đo đạc** (các phép đo
kỹ thuật phụ), **Lịch sử phiếu** (xuất CSV mở bằng Excel).

Dạng trả lời bằng hình, giữ nguyên màu và biểu tượng trên mọi màn hình: nút Có (xanh ✓), Không (đỏ ✗),
Không hiểu (xám ?); thang đau 6 khuôn mặt; số ngày bằng hình mặt trời; số lần bằng chấm tròn; số tháng
thai bằng trăng; hình minh họa cho lựa chọn. Biểu tượng hiện dùng emoji; nhóm nên thay bằng hình tự vẽ
(thêm thuộc tính hình cho từng lựa chọn trong tệp dữ liệu).

## Cấu trúc thư mục

```
index.html                  khung trang
css/app.css                 giao diện (màu khai báo một chỗ ở đầu tệp)
fonts/                      phông chữ Be Vietnam Pro
js/search.js                (b) tìm kiếm mờ tiếng Việt: 4 bước + hàm đo
js/flow.js                  (a) bộ chạy cây hội thoại + tạo phiếu tóm tắt
js/audio.js                 (c) phát / thu âm, kho bản thu, gói âm thanh, đo độ trễ
js/db.js                    kho dữ liệu trên máy (IndexedDB): bản thu, hồ sơ, lượt khám
js/records.js               hồ sơ bệnh nhân: cấp mã, mang câu trả lời sang lần sau, sao lưu
js/app.js                   các màn hình
data/cay-hoi-thoai.json     TOÀN BỘ câu hỏi, luồng rẽ, bảng đồng nghĩa (dữ liệu tách khỏi mã)
data/truy-van-thu.txt       truy vấn thử cho phép đo tìm kiếm (hiện là MẪU MINH HỌA)
audio/hm/, audio/th/        tệp âm thanh, tên theo mã câu: B01_hm.opus, L02_2_th.opus…
tools/                      công cụ chạy trên máy tính bằng Node.js
sw.js, manifest.webmanifest cho phép cài lên máy và chạy offline
```

## Chạy thử trên máy tính

Cần mở qua máy chủ, không mở thẳng tệp `index.html`:

```bash
cd phien-dich-kham-benh
```

```bash
python3 -m http.server 8000
```

Rồi mở http://localhost:8000 trong Chrome. Muốn dùng trên điện thoại thì đưa cả thư mục lên một nơi
có HTTPS (ví dụ GitHub Pages): xem từng bước trong **HUONG-DAN-CAI-DAT.md**.

## Ba bài toán kỹ thuật

**a) Cây hội thoại.** Câu hỏi và đường rẽ nằm hết trong `data/cay-hoi-thoai.json`. Luồng (`flow.plan`)
là danh sách câu theo thứ tự, mỗi câu có điều kiện `if` dựa trên câu trả lời trước:
`A09=dau|bung` (trả lời một trong các giá trị), `E03!=yes`, `C02?` (đã trả lời), `&` = và, `;` = hoặc,
và tên viết tắt như `adult`, `child`. Ví dụ trẻ dưới 5 tuổi được rẽ sang nhóm H ngay sau câu hỏi tuổi;
người lớn chọn lý do đến khám (câu A09, câu bổ sung so với bộ 105 câu) rồi rẽ sang nhóm tương ứng.
**Thêm ngôn ngữ mới chỉ cần thêm tệp âm thanh** (và một dòng trong `languages`, hoặc bấm "+ Thêm" ở
trang chính), không sửa mã.

Kiểm tra tệp dữ liệu và in thử các nhánh:

```bash
node tools/kiem-tra-du-lieu.js
```

**b) Tìm kiếm mờ** (`js/search.js`): (1) chữ thường, bỏ dấu; (2) thay từ đồng nghĩa theo bảng
`synonyms`; (3) so từng từ bằng khoảng cách Levenshtein, cho sai 1 ký tự với từ từ 4 chữ trở lên
(đổi chỗ 2 chữ cạnh nhau như "bugn" → "bung" cũng tính 1 lỗi); (4) tính điểm, xếp hạng, lấy 3 câu đầu.
Có kèm hàm tìm chính xác (chỉ bước 1) để so sánh. Đo trên máy tính:

```bash
node tools/do-tim-kiem.js data/truy-van-thu.txt --csv ket-qua-tim-kiem.csv
```

Hoặc trong ứng dụng: Đo đạc → 1. Trên bộ truy vấn minh họa hiện có (76 truy vấn do người lập trình tự
đặt, **không dùng làm số liệu báo cáo**): tìm chính xác đúng ở vị trí 1 là 77,6%, tìm mờ là 93,4%.
Thí nghiệm thật phải thay bằng 100 truy vấn do 3–4 người khác gõ.

**c) Âm thanh.** Ứng dụng tìm âm thanh theo thứ tự: bản thu trong máy, rồi tệp đóng gói
`audio/<ngôn ngữ>/<MÃ>_<ngôn ngữ>.opus` (hoặc `.webm`, `.m4a`).

*Thu âm.* Vào **Trang chủ → Thu âm → Bắt đầu phiên thu âm**, chọn thứ tiếng và nhóm câu. Ứng dụng hiện
lần lượt từng câu tiếng Việt bằng chữ to; người bản ngữ đọc câu đó bằng tiếng dân tộc: bấm nút đỏ để
thu, bấm lần nữa để dừng, ứng dụng tự phát lại để kiểm tra, rồi bấm "Câu tiếp". Mặc định chỉ hiện các
câu chưa có giọng, nên có thể thu làm nhiều buổi. Phải mở ứng dụng đã cài (hoặc qua `localhost`/HTTPS)
thì trình duyệt mới cho dùng micro.

*Chép sang máy khác.* Thu âm → **Gói âm thanh → Xuất gói** tạo một tệp `goi-am-thanh-<ngày>.json` chứa
mọi bản thu của cả hai thứ tiếng (khoảng 3–4 KB mỗi câu ở 24 kbps). Chép tệp sang máy khác (cáp, thẻ
nhớ, Bluetooth, hoặc nút **Gửi gói** trên Android) rồi bấm **Nhập gói**. Câu đã có trên máy thì giữ bản
thu mới hơn. Tệp gói cũng là bản sao lưu: gỡ ứng dụng hoặc xóa dữ liệu trình duyệt sẽ mất bản thu.

*Đóng gói vào ứng dụng* để mọi máy cài mới đều có sẵn giọng:

```bash
node tools/tach-goi-am-thanh.js goi-am-thanh-2026-12-15.json
```

Lệnh này ghi các tệp vào `audio/`, lập lại `data/audio-index.json` (để lưu sẵn cho lúc không có mạng)
và in các câu còn thiếu. Sau đó tăng số `CACHE` trong `sw.js` (ví dụ `pdkb-v4` → `pdkb-v5`) rồi đưa
bản mới lên, để các máy đã cài cũng tự tải âm thanh mới. Nếu chép tệp âm thanh vào `audio/` bằng tay
thì chạy `node tools/tao-danh-sach-am-thanh.js`.

*Đo dung lượng.* Màn hình Thu âm chọn bit rate 12/24/48 kbps; Đo đạc → 3 tổng hợp dung lượng theo bit rate.

## Hồ sơ bệnh nhân

Khi bấm "Hỏi bệnh theo luồng", ứng dụng hỏi **Khám cho ai?**: bệnh nhân mới, bệnh nhân cũ (tìm theo mã,
bản, năm sinh, tuổi), hoặc **khám không lưu hồ sơ** (dùng cho thí nghiệm và khám một lần).

- **Không lưu tên.** Hồ sơ chỉ có năm sinh (hoặc tuổi ước chừng), giới, bản/xã, ngôn ngữ và một ghi chú
  để nhận ra. Mỗi người được cấp một mã như `K7-0012` (2 ký tự đầu riêng cho từng máy, để hai máy không
  cấp trùng mã). Y bác sĩ ghi mã vào sổ khám của người bệnh để lần sau tìm lại.
- **Lần khám sau ngắn hơn.** Nhóm tuổi tính từ năm sinh; các thông tin lâu dài (dị ứng thuốc, cao huyết áp,
  tiểu đường, thuốc đang dùng…) còn trong thời hạn thì không hỏi lại. Thời hạn từng câu khai báo trong
  `data/cay-hoi-thoai.json`, mục `patientFacts.days` (ví dụ dị ứng thuốc 365 ngày, thuốc đang dùng 90
  ngày). Trước khi khám, y bác sĩ thấy danh sách câu sẽ bỏ qua và có thể tắt để hỏi lại tất cả. Trong thử
  nghiệm trên máy, lần khám thứ hai hỏi 21 câu thay vì 29.
- **Cảnh báo trước khi khám**: dị ứng thuốc, cao huyết áp, tiểu đường, đang mang thai (ước tính số tháng),
  đang uống thuốc hằng ngày, kèm ngày ghi nhận.
- **So với lần khám trước** ngay trên phiếu: dấu hiệu mới xuất hiện, vẫn còn, đã hết, mức đau tăng hay
  giảm. Chỉ so các câu được hỏi lại trong lần này.
- Phiếu khám không gắn hồ sơ vẫn lưu được vào hồ sơ sau, ở màn hình Phiếu.
- **Sao lưu**: Hồ sơ bệnh nhân → "Sao lưu ra tệp" (tệp JSON) và "Khôi phục". Dữ liệu chỉ nằm trên máy;
  mất máy hoặc xóa dữ liệu trình duyệt là mất hồ sơ, nên sao lưu hằng tuần. Tệp có thông tin sức khỏe,
  không gửi qua mạng xã hội.
- Câu có `"pos": "good"` trong tệp dữ liệu (ví dụ "Ăn ngon miệng") thì trả lời *Không* mới là dấu hiệu
  đáng chú ý; `"pos": "neutral"` (ví dụ "Muốn nói chuyện riêng") không tính là triệu chứng.

Kiểm tra phần tính toán của hồ sơ:

```bash
node tools/kiem-tra-ho-so.js
```

**Giới hạn cần biết:** dữ liệu lưu trên máy không được mã hóa và không có mật khẩu riêng; ai cầm được máy đã
mở khóa là xem được hồ sơ. Nên đặt khóa màn hình cho điện thoại dùng ở trạm. Nếu dùng thật tại trạm y tế,
cần hỏi ý kiến trạm về việc lưu thông tin sức khỏe theo quy định bảo vệ dữ liệu cá nhân.

## Dùng cho thí nghiệm

- Mỗi buổi hỏi tự đo **thời gian hỏi bệnh** (từ câu đầu tiên đến khi bấm Kết thúc) và đếm số câu
  "không hiểu".
- Chọn **Khám không lưu hồ sơ** cho các lượt thí nghiệm, để câu hỏi không bị bỏ bớt (mọi lượt phải hỏi như nhau).
- Ở Phiếu tóm tắt, điền **mã cặp** (C01–C08) và **mã kịch bản** (KB01–KB10), không ghi tên, rồi Lưu.
- Lịch sử phiếu → Xuất CSV để mở bằng Excel.
- Đo đạc → 2 ghi thời gian mở ứng dụng và độ trễ từ lúc chạm đến lúc phát (nút "Phát thử 10 lần").
- Phiếu ghi giấy, điểm độ rõ âm thanh và chấm 5 thông tin chính vẫn làm bằng tay theo kế hoạch.

## Lưu ý quan trọng

- **Bộ câu là bản nháp.** Phải nhờ y bác sĩ duyệt trước khi thu âm; giữ bản có ghi chú duyệt.
- **Liêm chính khoa học và khai báo AI (Phụ lục VI).** Bản mẫu này được tạo với sự hỗ trợ của AI
  (Claude). Hồ sơ phải khai báo trung thực điều đó. Học sinh cần đọc hiểu, tự sửa và giải thích được
  từng phần mã, nhất là thuật toán tìm kiếm mờ và cây hội thoại, trước khi phỏng vấn.
- Không lưu tên bệnh nhân. Dữ liệu chỉ nằm trên máy (bộ nhớ trình duyệt); xóa dữ liệu trình duyệt sẽ
  mất bản thu và phiếu, nên tải bản thu và xuất CSV thường xuyên.
