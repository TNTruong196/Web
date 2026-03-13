# Yêu cầu câu hỏi

## Định dạng yêu cầu input, output là gì? Giới hạn của input và output và format hiển thị của chúng?

### input:
Tên khách hàng: string  

mã khách hàng: string  

số điện cũ: float  

số điện mới: float  

### Giới hạn input

Chỉ số điện cũ ≥ 0  

Chỉ số điện mới ≥ chỉ số điện cũ  

Số điện tiêu thụ tối đa: 1,000,000 kWh  

Không chấp nhận ký tự chữ trong trường số  

---

### Output

Hệ thống hiển thị:

Số điện tiêu thụ (kWh)

Chi tiết tiền điện theo từng bậc

Tổng tiền trước thuế

Thuế VAT

Tổng tiền phải trả

---

### Format hiển thị

Ví dụ:

Khách hàng: Nguyễn Văn A  
Mã khách hàng: KH001  
Số điện tiêu thụ: 120 kWh  

Chi tiết:

Bậc 1: 50 kWh × 1,728 = 86,400  
Bậc 2: 50 kWh × 1,786 = 89,300  
Bậc 3: 20 kWh × 2,074 = 41,480  

Tổng trước thuế: 217,180  

VAT (10%): 21,718  

TỔNG TIỀN: 238,898 VND  

---

# Cách thức tính tiền điện? dựa trên các yếu tố nào? Có trường hợp ngoại lệ nào hay không?

Áp dụng giá điện sinh hoạt bậc thang EVN (rút gọn)

| Bậc | kWh | Giá |
|----|----|----|
| 1 | 0–50 | 1,728 |
| 2 | 51–100 | 1,786 |
| 3 | 101–200 | 2,074 |
| 4 | 201–300 | 2,612 |
| 5 | 301–400 | 2,919 |
| 6 | >400 | 3,015 |

### Công thức

Điện tiêu thụ = chỉ số mới - chỉ số cũ

### Ngoại lệ

chỉ số mới < chỉ số cũ → báo lỗi  

input không phải số → báo lỗi  

input rỗng → báo lỗi  

---

# Giao diện như thế nào?

Web đơn giản gồm 3 phần:

### Form nhập liệu

Tên khách hàng  

Mã khách hàng  

Chỉ số điện cũ  

Chỉ số điện mới  

### Nút

Tính tiền  

Reset  

### Khu vực hiển thị kết quả

bảng chi tiết tiền điện  

tổng tiền  

### UI đơn giản

centered container  

responsive  

màu nhẹ  

bảng kết quả rõ ràng  

---

# Dùng ngôn ngữ gì để viết?

HTML  

CSS  

JavaScript  

---

# Logic tính toán đi kèm như thuế đối tượng thời gian như thế nào?

Áp dụng:

VAT = 10%

### Công thức

totalBeforeTax = tổng tiền các bậc  

vat = totalBeforeTax * 0.1  

total = totalBeforeTax + vat  

---

# Có cần xử lí dữ liệu từ nguồn khác hay không?

Không

---

# Xử lí ngoại lệ như thế nào? Ví dụ như người dùng nhập chữ thay vì số ở trong chương trình?

Các trường hợp cần xử lý:

| Lỗi | Xử lý |
|----|----|
| nhập chữ | báo lỗi |
| bỏ trống | báo lỗi |
| số âm | báo lỗi |
| chỉ số mới < chỉ số cũ | báo lỗi |

Hiển thị lỗi bằng:

alert()

hoặc

text màu đỏ dưới form

---

# Có cần lưu trữ lại thông tin khách hàng để phục vụ thống kê sau này hay không và nếu có thì thêm tính năng thông kê gì cho có ích?

Không bắt buộc.

Nhưng có thể bonus feature:

Lưu lịch sử bằng

localStorage

### Các thông tin lưu

tên khách hàng  

số điện tiêu thụ  

tổng tiền  

thời gian tính  

### Có thể hiển thị

History table

---

# Có yêu cầu về mặt tổ chức hay không. Có tuân theo 1 quy trình code hay làm việc gì đó không?

### Yêu cầu

Tách file

index.html  

style.css  

script.js  

### Quy tắc code

code clean  

comment rõ  

tách function  

Ví dụ:

calculateConsumption()  

calculateElectricityCost()  

calculateVAT()  

renderResult()  

validateInput()