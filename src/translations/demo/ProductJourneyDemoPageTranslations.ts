/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// The guided product demo is offered in Vietnamese and English (src/types/routes.ts,
// DEMO_SCENARIO_LOCALE_OVERRIDES), like the product page it leads to.
export interface ProductJourneyDemoPageCopy {
  backToDemos: string;
  realLabel: string;
  title: string;
  intro: string;
  browserTitle: string;
  browserBody: string;
  listTitle: string;
  products: readonly { title: string; lookFor: string; why?: string }[];
  productNumber: string;
  serialLabel: string;
  open: string;
  scanHint: string;
  qrLabel: string;
  stagesTitle: string;
  stages: readonly { name: string; body: string }[];
  nextTitle: string;
  nextBody: string;
  nextAction: string;
  /** Only in a build with CertNet: which four samples (the CertNet ones are the default; ?mau=x509 for the others). */
  sampleSwitch: { label: string; certnet: string; x509: string; hint: string };
  /** browserBody for the CertNet samples (their signers are looked up on CertNet, not on Identra's list). */
  certnetBrowserBody: string;
}

const vi: ProductJourneyDemoPageCopy = {
  backToDemos: 'Tất cả demo',
  realLabel: 'Chạy thật trên máy chủ Identra',
  title: 'Kiểm tra hành trình của một sản phẩm',
  intro: 'Mỗi sản phẩm mẫu mang một mã QR. Mở trang sản phẩm hoặc quét mã bằng camera điện thoại: trang tự kiểm tra từng công đoạn do nhà sản xuất, đơn vị kiểm định và nhà phân phối ký. Không cần ứng dụng.',
  browserTitle: 'Việc kiểm tra chạy trên máy của bạn',
  browserBody: 'Trình duyệt của bạn tải các bản ghi có chữ ký và danh sách bên ký được Identra công nhận, rồi tự kiểm tra; không phải tin vào lời của một máy chủ nào.',
  listTitle: 'Bốn sản phẩm mẫu để mở',
  products: [
    {
      title: 'Đủ ba công đoạn',
      lookFor: 'Cả ba công đoạn sản xuất, kiểm định, phân phối đều được đánh dấu hợp lệ: chữ ký khớp và bên ký được công nhận cho đúng công đoạn của mình.',
    },
    {
      title: 'Đang đi tiếp',
      lookFor: 'Mới có hai công đoạn. Trang nói rõ các công đoạn đã có đều hợp lệ và công đoạn phân phối chưa được ghi nhận, chứ không báo lỗi.',
    },
    {
      title: 'Bản ghi kiểm định đã bị thu hồi',
      lookFor: 'Công đoạn kiểm định chuyển sang đỏ: đơn vị kiểm định đã thu hồi bản ghi của họ, nên trang không xác nhận hành trình này.',
    },
    {
      title: 'Một bản ghi bị sửa thẳng trong kho dữ liệu',
      lookFor: 'Bản ghi kiểm định lưu trên máy chủ khác một ký tự so với bản đã ký. Trang báo: “Bản ghi đã bị sửa sau khi ký, hoặc không phải do bên này ký.”',
      why: 'Vì sao điều này quan trọng: máy chủ vẫn trả về bản ghi đã bị sửa mà không hề hay biết; chính trình duyệt của bạn phát hiện ra.',
    },
  ],
  productNumber: 'Sản phẩm mẫu {number}',
  serialLabel: 'Số sê-ri',
  open: 'Mở trang sản phẩm',
  scanHint: 'Hoặc quét mã này bằng camera điện thoại.',
  qrLabel: 'Mã QR của sản phẩm mẫu {number}, mở trang sản phẩm',
  stagesTitle: 'Bên ký từng công đoạn',
  stages: [
    { name: 'Sản xuất', body: 'Nhà sản xuất ghi nhận lô hàng và ký bản ghi.' },
    { name: 'Kiểm định', body: 'Đơn vị kiểm định ghi kết quả kiểm tra và ký; họ có thể thu hồi bản ghi nếu phát hiện sai.' },
    { name: 'Phân phối', body: 'Nhà phân phối ghi nhận hàng tới cửa hàng và ký.' },
  ],
  nextTitle: 'Muốn thử với bằng tốt nghiệp?',
  nextBody: 'Demo có hướng dẫn: nhận bằng vào ví thử ngay trên trình duyệt, dùng bằng để ứng tuyển, rồi xem bằng bị thu hồi bị từ chối.',
  nextAction: 'Mở demo bằng tốt nghiệp',
  sampleSwitch: {
    label: 'Trang nhận ra bên ký bằng cách nào',
    certnet: 'CertNet (thử nghiệm)',
    x509: 'Danh sách được Identra công nhận',
    hint: 'CertNet (sổ đăng ký nơi cấp, bản thử nghiệm) thay cho danh sách bên ký được Identra công nhận. Mỗi cách có bốn sản phẩm mẫu riêng.',
  },
  certnetBrowserBody: 'Trình duyệt của bạn tải các bản ghi có chữ ký, tra trên CertNet (sổ đăng ký nơi cấp, bản thử nghiệm) xem bên ký có được công nhận cho đúng công đoạn không, rồi tự kiểm tra; không phải tin vào lời của một máy chủ nào.',
};

const en: ProductJourneyDemoPageCopy = {
  backToDemos: 'All demos',
  realLabel: 'Runs for real on the Identra server',
  title: 'Check the journey of a product',
  intro: 'Each sample product carries a QR code. Open its page or scan the code with your phone camera: the page checks each stage signed by the manufacturer, the inspector and the distributor by itself. No app needed.',
  browserTitle: 'The check runs on your device',
  browserBody: 'Your browser fetches the signed records and the list of signers Identra recognises, then checks them itself; it does not have to take any server\'s word for it.',
  listTitle: 'Four sample products to open',
  products: [
    {
      title: 'All three stages',
      lookFor: 'Production, inspection and distribution are all marked valid: each signature matches and each signer is recognised for its own stage.',
    },
    {
      title: 'Still on its way',
      lookFor: 'Only two stages so far. The page says the stages recorded are valid and distribution has not been recorded yet, rather than reporting an error.',
    },
    {
      title: 'Inspection record revoked',
      lookFor: 'The inspection stage turns red: the inspector revoked its record, so the page does not confirm this journey.',
    },
    {
      title: 'A record edited directly in the database',
      lookFor: 'The stored inspection record differs by one character from what was signed. The page says: “The record was changed after it was signed, or was not signed by this party.”',
      why: 'Why it matters: the server served the altered record without noticing; your own browser caught it.',
    },
  ],
  productNumber: 'Sample product {number}',
  serialLabel: 'Serial number',
  open: 'Open the product page',
  scanHint: 'Or scan this code with your phone camera.',
  qrLabel: 'QR code of sample product {number}, opens the product page',
  stagesTitle: 'Who signs each stage',
  stages: [
    { name: 'Production', body: 'The manufacturer records the batch and signs the record.' },
    { name: 'Inspection', body: 'The inspector records the result and signs; it can revoke its record if it finds a mistake.' },
    { name: 'Distribution', body: 'The distributor records the arrival at the shop and signs.' },
  ],
  nextTitle: 'Want to try it with a diploma?',
  nextBody: 'A guided demo: receive a diploma into a trial wallet in your browser, apply for a job with it, then see a revoked diploma refused.',
  nextAction: 'Open the diploma demo',
  sampleSwitch: {
    label: 'How the page recognises the signers',
    certnet: 'CertNet (trial)',
    x509: 'Recognised issuers list',
    hint: 'CertNet (an issuer registry, test build) replaces the list of signers Identra recognises. Each way has its own four sample products.',
  },
  certnetBrowserBody: 'Your browser fetches the signed records, looks up on CertNet (an issuer registry, test build) whether each signer is recognised for its stage, then checks them itself; it does not have to take any server\'s word for it.',
};

export const PRODUCT_JOURNEY_DEMO_PAGE_TRANSLATIONS = {
  en,
  vi,
} as const satisfies Record<'en' | 'vi', ProductJourneyDemoPageCopy>;
