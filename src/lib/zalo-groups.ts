import "server-only";

/** Nhóm Zalo học viên của trang 99K. Chỉ dùng cho đơn đã trả đủ tiền, không đưa link ra trang bán. */
const ADS99A = {
  basic: { name: "Nhóm Zalo Cơ Bản", url: "https://zalo.me/g/kq341qofdj3ozwwbltrs" },
  advanced: { name: "Nhóm Zalo Chuyên Sâu", url: "https://zalo.me/g/qphkuivh1hcfazffxktc" },
};

export function zaloGroup(landingSlug: string | undefined, boughtCombo: boolean) {
  if (landingSlug !== "ads99a") return null;
  return boughtCombo ? ADS99A.advanced : ADS99A.basic;
}
