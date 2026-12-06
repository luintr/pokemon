import { Bricolage_Grotesque, DM_Sans, JetBrains_Mono } from 'next/font/google';

// Tiêu đề: tên Pokémon, số lớn. Nét đậm, hơi "quirky", có trục độ rộng (wdth)
export const fontDisplay = Bricolage_Grotesque({
  subsets: ['latin', 'latin-ext'],
  axes: ['wdth', 'opsz'],
  display: 'swap',
  variable: '--font-display',
  // Next 14.0 chưa có thông số font dự phòng cho Bricolage -> tắt để khỏi cảnh báo
  adjustFontFallback: false,
});

// Chữ thường: bio, thông số
export const fontBody = DM_Sans({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--font-body',
});

// Số ID, nhãn nhỏ: cảm giác "máy Pokédex"
export const fontMono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-mono',
});

// Font tiếng Nhật (Dela Gothic One cho watermark, Noto Sans JP dự phòng) KHÔNG dùng next/font:
// next/font sẽ tải về và đóng gói hàng trăm file chữ Nhật lúc build (build bị treo).
// Thay vào đó load qua <link> Google Fonts trong layout.tsx: trình duyệt chỉ tải phần chữ cần hiện.
export const JP_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Noto+Sans+JP:wght@700;900&display=swap';

export const fontVariables = [fontDisplay.variable, fontBody.variable, fontMono.variable].join(' ');
