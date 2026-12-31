/** Thuế VAT cộng thêm vào đơn. Giá niêm yết (khóa, gói, trang bán) là giá CHƯA gồm VAT. */
export const VAT_PERCENT = 10;

/** Đơn tạo từ mốc này mới cộng VAT, đơn tạo trước giữ nguyên số tiền cũ. VAT_START chỉ để thử trên máy. */
const VAT_START = Date.parse(process.env.VAT_START ?? "2027-01-01T00:00:00+07:00");

export const vatApplies = (at: string | number = Date.now()) => new Date(at).getTime() >= VAT_START;

export const vatOf = (net: number) => Math.round((net * VAT_PERCENT) / 100);

/** Số tiền khách phải trả cho giá niêm yết `net`, tính theo lúc tạo đơn */
export const withVat = (net: number, at?: string | number) => (vatApplies(at) ? net + vatOf(net) : net);

/** Tách ngược tổng đơn (đã gồm VAT) thành học phí + VAT. null = đơn không tính VAT */
export function splitVat(total: number, createdAt: string) {
  if (total <= 0 || !vatApplies(createdAt)) return null;
  const net = Math.round((total * 100) / (100 + VAT_PERCENT));
  return { net, vat: total - net };
}

/** Dòng ghi chú cạnh giá niêm yết; rỗng khi chưa tới ngày áp dụng hoặc giá 0đ */
export const vatNote = (price: number) => (price > 0 && vatApplies() ? `Chưa gồm VAT ${VAT_PERCENT}%` : "");
