/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CertNetWrite, CredentialStatus } from '../identra/schoolPortalClient';
import type { LoadProblem, OfferProblem, SignInProblem, StatusAction, StatusChangeProblem } from '../identra/schoolPortalState';

// The portal is offered in Vietnamese and English (src/types/routes.ts, VIEW_LOCALE_OVERRIDES).
export interface SchoolPortalPageCopy {
  universityName: string;
  portalName: string;
  /** The header strip once the registrar is signed in (UX-041). */
  registrarPortalName: string;
  crestLabel: string;
  /** The CertNet sample school's own name and crest label, on its own portal (shown only in a build with CertNet). */
  certnetUniversityName: string;
  certnetCrestLabel: string;
  demoNotice: string;
  memoryNotice: string;
  signInTitle: string;
  signInIntro: string;
  usernameLabel: string;
  passwordLabel: string;
  showPassword: string;
  hidePassword: string;
  signIn: string;
  signingIn: string;
  signInProblems: Record<SignInProblem, string>;
  retryAfter: string;
  sessionExpiredNotice: string;
  signedOutNotice: string;
  sampleAccountsTitle: string;
  sampleAccountsIntro: string;
  sharedAccountsNote: string;
  samplePasswordLabel: string;
  roleStudent: string;
  presenterNote: string;
  useAccount: string;
  useAccountLabel: string;
  howTitle: string;
  howSteps: readonly string[];
  tryEmployerDemo: string;
  signOut: string;
  sessionUntil: string;
  studentTitle: string;
  studentIntro: string;
  recordTitle: string;
  recordFields: {
    hoTen: string;
    ngaySinh: string;
    maSinhVien: string;
    nganh: string;
    hangTotNghiep: string;
    namTotNghiep: string;
    soHieuBang: string;
  };
  walletTitle: string;
  walletIntro: string;
  receive: string;
  creatingOffer: string;
  offerQrLabel: string;
  pinLabel: string;
  pinHelp: string;
  expiresIn: string;
  waitingForWallet: string;
  reconnecting: string;
  issuedTitle: string;
  issuedBody: string;
  /** The demo limit (the PIN is shown next to the QR) and what to do when it was not the student who collected. */
  issuedNotMine: string;
  expiredTitle: string;
  expiredBody: string;
  /** The offer ended by five wrong PINs (OFFER `locked`): title and what it may mean. */
  lockedTitle: string;
  lockedBody: string;
  newOffer: string;
  anotherCode: string;
  anotherCodeHint: string;
  offerLimitTitle: string;
  offerProblems: Record<OfferProblem, string>;
  retryIn: string;
  openInWallet: string;
  linkLabel: string;
  copyLink: string;
  linkCopied: string;
  qrUnavailable: string;
  reissue: string;
  reissueHint: string;
  firstTimeTitle: string;
  noAppTitle: string;
  noAppBody: string;
  noAppAction: string;
  /** Under the link while a code is live: the link opens a new tab so the code is kept. */
  noAppNewTab: string;
  firstTimeSteps: readonly string[];
  myDiplomasTitle: string;
  myDiplomasNote: string;
  myDiplomasEmpty: string;
  issuedOn: string;
  issuedAtTime: string;
  revokeAction: string;
  revokeTitle: string;
  revokePoints: readonly string[];
  revokeConfirm: string;
  revokeProblems: Record<StatusChangeProblem, string>;
  revokedAnnouncement: string;
  revokedHint: string;
  revokedTry: string;
  loadProblems: Record<LoadProblem, string>;
  retry: string;
  loading: string;
  registrarTitle: string;
  registrarIntro: string;
  refresh: string;
  updatedAt: string;
  counts: string;
  countsPartial: string;
  loadMore: string;
  columnStudent: string;
  columnIssued: string;
  columnCode: string;
  columnStatus: string;
  columnActions: string;
  registrarEmpty: string;
  statusLabels: Record<CredentialStatus, string>;
  actionLabels: Record<StatusAction, string>;
  revokedFinal: string;
  confirmTitle: Record<StatusAction, string>;
  confirmBody: Record<StatusAction, string>;
  confirmAction: Record<StatusAction, string>;
  cancel: string;
  saving: string;
  statusChangeProblems: Record<StatusChangeProblem, string>;
  statusChanged: string;
  timingNote: string;
  /**
   * A revoked diploma of a school whose revocations go to CertNet: what the row may say, by where the write stands
   * (schoolPortalState certNetRevocation). Only `confirmed` says it is revoked; the other two never do.
   */
  certnetRevocation: Record<CertNetWrite, string>;
  /** Under such a row, in place of `revokedHint` until CertNet confirmed it. */
  certnetRevocationHints: Record<'pending' | 'failed', string>;
  /** The student's announcement after revoking such a diploma: {time} of issue, {status} a certnetRevocation line. */
  revokedAnnouncementCertNet: string;
  /** The registrar's announcement after revoking such a diploma: {name}, {status} a certnetRevocation line. */
  statusChangedCertNet: string;
}

const vi: SchoolPortalPageCopy = {
  universityName: 'Trường Đại học Mẫu (DEMO)',
  portalName: 'Cổng thông tin sinh viên',
  registrarPortalName: 'Cổng phòng đào tạo',
  crestLabel: 'Biểu trưng Trường Đại học Mẫu',
  certnetUniversityName: 'Trường Mẫu CertNet (DEMO)',
  certnetCrestLabel: 'Biểu trưng Trường Mẫu CertNet',
  demoNotice: 'Đây là cổng trường hư cấu để trải nghiệm Identra. Mọi tên, mã sinh viên và bằng cấp ở đây đều là dữ liệu mẫu, không phải người thật.',
  memoryNotice: 'Phiên đăng nhập chỉ được giữ trong tab này. Tải lại hoặc đóng trang sẽ đăng xuất.',
  signInTitle: 'Đăng nhập cổng trường mẫu',
  signInIntro: 'Dùng một trong các tài khoản sinh viên mẫu để xem hồ sơ tốt nghiệp và nhận bằng mẫu vào ví Identra.',
  usernameLabel: 'Tên đăng nhập',
  passwordLabel: 'Mật khẩu',
  showPassword: 'Hiện mật khẩu',
  hidePassword: 'Ẩn mật khẩu',
  signIn: 'Đăng nhập',
  signingIn: 'Đang đăng nhập…',
  signInProblems: {
    invalid_credentials: 'Tên đăng nhập hoặc mật khẩu chưa đúng.',
    rejected: 'Máy chủ không nhận yêu cầu đăng nhập này. Kiểm tra lại tên đăng nhập rồi thử lại.',
    rate_limited: 'Bạn đã thử đăng nhập quá nhiều lần.',
    network: 'Không kết nối được máy chủ Identra. Kiểm tra mạng rồi thử lại.',
    unavailable: 'Máy chủ Identra đang không phản hồi. Thử lại sau ít phút.',
    unusable: 'Máy chủ Identra đã trả lời, nhưng trang này không dùng được câu trả lời đó nên bạn chưa được đăng nhập. Tải lại trang rồi thử lại.',
    school_not_here: 'Tài khoản này thuộc {school}. Trang này hiện chưa làm việc được với trường đó, nên bạn chưa được đăng nhập và chưa có gì được tạo. Hãy dùng một trong các tài khoản mẫu trên trang này.',
  },
  retryAfter: 'Đợi {seconds} giây rồi thử lại.',
  sessionExpiredNotice: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  signedOutNotice: 'Bạn đã đăng xuất.',
  sampleAccountsTitle: 'Tài khoản mẫu',
  sampleAccountsIntro: 'Hồ sơ hư cấu, công khai để ai cũng dùng thử được.',
  sharedAccountsNote: 'Nhiều khách dùng chung các tài khoản này, nhưng mỗi lần đăng nhập chỉ thấy những gì chính lần đó tạo ra, nên đăng nhập lại là không còn thấy bằng cũ để thu hồi (hãy nhờ phòng đào tạo).',
  samplePasswordLabel: 'Mật khẩu chung:',
  roleStudent: 'Sinh viên',
  presenterNote: 'Tài khoản phòng đào tạo dành cho người trình diễn.',
  useAccount: 'Dùng',
  useAccountLabel: 'Điền tài khoản {username} vào ô đăng nhập',
  howTitle: 'Cách trải nghiệm',
  howSteps: [
    'Đăng nhập bằng một tài khoản sinh viên mẫu.',
    'Bấm “Nhận bằng vào ví Identra”, quét mã QR và nhập mã PIN trong ví.',
    'Dùng bằng vừa nhận để ứng tuyển ở trang nhà tuyển dụng mẫu.',
  ],
  tryEmployerDemo: 'Mở trang nhà tuyển dụng mẫu',
  signOut: 'Đăng xuất',
  sessionUntil: 'Phiên đăng nhập đến {time}',
  studentTitle: 'Hồ sơ tốt nghiệp',
  studentIntro: 'Thông tin dưới đây là hồ sơ nhà trường đang lưu. Bằng trong ví sẽ mang đúng các thông tin này.',
  recordTitle: 'Hồ sơ nhà trường',
  recordFields: {
    hoTen: 'Họ và tên',
    ngaySinh: 'Ngày sinh',
    maSinhVien: 'Mã sinh viên',
    nganh: 'Ngành',
    hangTotNghiep: 'Hạng tốt nghiệp',
    namTotNghiep: 'Năm tốt nghiệp',
    soHieuBang: 'Số hiệu bằng',
  },
  walletTitle: 'Nhận bằng vào ví',
  walletIntro: 'Nhà trường cấp cho bạn bằng tốt nghiệp điện tử mà ai cũng kiểm tra được, lưu trong ứng dụng Identra.',
  receive: 'Nhận bằng vào ví Identra',
  creatingOffer: 'Đang chuẩn bị mã nhận bằng…',
  offerQrLabel: 'Mã QR để nhận bằng tốt nghiệp vào ví Identra. Quét bằng ứng dụng Identra.',
  pinLabel: 'Mã PIN',
  pinHelp: 'Ví sẽ hỏi mã này sau khi quét. Đừng đưa mã cho người khác.',
  expiresIn: 'Mã còn hiệu lực trong {time}',
  waitingForWallet: 'Đang chờ ví nhận bằng',
  reconnecting: 'Mất kết nối tới máy chủ, đang thử lại…',
  issuedTitle: 'Đã gửi bằng tới ví',
  issuedBody: 'Trường đã gửi bằng tốt nghiệp tới ví của bạn. Trường không biết ví có lưu được hay không, nên hãy xem trong ví. Khi ví đã lưu, bạn có thể dùng bằng để ứng tuyển.',
  issuedNotMine: 'Trong bản demo này, mã PIN hiện ngay cạnh mã QR, nên ai nhìn thấy cả hai đều nhận được bằng. Không phải bạn nhận? Hãy thu hồi bản này ở danh sách bên dưới.',
  expiredTitle: 'Mã nhận bằng đã hết hạn',
  expiredBody: 'Mỗi mã chỉ dùng được trong 10 phút. Tạo mã mới để thử lại.',
  lockedTitle: 'Mã bị khóa vì đã nhập sai PIN quá 5 lần.',
  lockedBody: 'Nếu không phải bạn nhập, có thể ai đó đang dùng ảnh mã của bạn. Hãy tạo mã mới.',
  newOffer: 'Tạo mã mới',
  anotherCode: 'Tạo mã khác',
  anotherCodeHint: 'Mã đang hiện sẽ ngừng dùng được.',
  offerLimitTitle: 'Tạm thời chưa tạo được mã mới',
  offerProblems: {
    too_many_offers: 'Lần đăng nhập này đang giữ nhiều mã nhận bằng chưa dùng (hoặc mạng bạn đang dùng đã giữ quá nhiều). Hãy hủy mã cũ hoặc chờ vài phút.',
    busy: 'Hệ thống đang đông, thử lại sau ít phút.',
    network: 'Không kết nối được máy chủ Identra. Kiểm tra mạng rồi thử lại.',
    forbidden: 'Tài khoản này không nhận bằng được.',
    rejected: 'Máy chủ không nhận yêu cầu này. Tải lại trang rồi thử lại.',
    unusable: 'Máy chủ Identra đã trả lời, nhưng mã nhận bằng trong câu trả lời không dùng được ở trang này nên chưa hiện mã nào. Tải lại trang rồi thử lại.',
    unavailable: 'Máy chủ Identra đang không phản hồi. Thử lại sau ít phút.',
  },
  retryIn: 'Có thể thử lại sau {time}.',
  openInWallet: 'Mở trong ví Identra',
  linkLabel: 'Liên kết nhận bằng',
  copyLink: 'Sao chép liên kết',
  linkCopied: 'Đã sao chép liên kết',
  qrUnavailable: 'Không hiển thị được mã QR. Hãy dùng liên kết bên dưới.',
  reissue: 'Nhận lại bằng vào ví',
  reissueHint: 'Dùng khi bạn đổi hoặc mất điện thoại. Mỗi lần nhận là một bản mới, ví không tự thay bản cũ. Bản cũ vẫn còn hiệu lực cho đến khi bạn thu hồi nó trong danh sách bên dưới (chỉ trong lần đăng nhập này; sau đó hãy nhờ phòng đào tạo).',
  firstTimeTitle: 'Lần đầu dùng ví Identra?',
  noAppTitle: 'Chưa có ứng dụng?',
  noAppBody: 'Ứng dụng Identra đang được thử nghiệm nội bộ, chưa có trên App Store hay Google Play. Bạn vẫn thử được trọn quy trình với ví thử trên web, có hướng dẫn từng bước.',
  noAppAction: 'Dùng ví thử trên web',
  noAppNewTab: 'Mở ở tab mới; mã ở trên vẫn giữ. Ví thử có cổng trường riêng nên bạn vẫn phải đăng nhập ở đó.',
  firstTimeSteps: [
    'Mở ứng dụng Identra trên điện thoại và chọn Quét mã.',
    'Hướng camera vào mã QR ở trên.',
    'Nhập mã PIN 6 số khi ví hỏi.',
    'Xem lại thông tin và bấm Nhận. Trang này sẽ báo khi bằng đã vào ví.',
  ],
  myDiplomasTitle: 'Bằng đã cấp cho bạn',
  myDiplomasNote: 'Chỉ hiện những bằng bạn nhận trong lần đăng nhập này. Sau khi đăng nhập lại, bằng cũ không còn hiện ở đây; muốn thu hồi, hãy nhờ phòng đào tạo.',
  myDiplomasEmpty: 'Bạn chưa nhận bằng nào trong lần đăng nhập này.',
  issuedOn: 'Cấp ngày {date}',
  issuedAtTime: 'Cấp lúc {time} ngày {date}',
  revokeAction: 'Thu hồi bằng này',
  revokeTitle: 'Thu hồi bằng này?',
  revokePoints: [
    'Dùng khi điện thoại đang giữ bằng này bị mất hoặc rơi vào tay người khác.',
    'Thu hồi là vĩnh viễn: bằng này không bao giờ dùng được nữa, kể cả khi bạn tìm lại điện thoại.',
    'Chỉ bản này bị thu hồi. Trong bản demo này, sau đó bạn vẫn nhận được một bằng mới vào ví.',
  ],
  revokeConfirm: 'Thu hồi vĩnh viễn',
  revokeProblems: {
    already_revoked: 'Bằng này đã được thu hồi trước đó.',
    session_expired: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    forbidden: 'Tài khoản này không được thu hồi bằng ở đây. Bằng chưa bị thu hồi.',
    not_found: 'Máy chủ không thấy bằng này trong lần đăng nhập của bạn nên chưa thu hồi gì. Tải lại danh sách rồi thử lại.',
    rejected: 'Máy chủ không nhận yêu cầu này. Bằng chưa bị thu hồi.',
    rate_limited: 'Mạng của bạn vừa gửi quá nhiều yêu cầu. Bằng chưa bị thu hồi.',
    no_answer: 'Không nhận được câu trả lời rõ ràng từ máy chủ Identra, nên chưa biết bằng đã bị thu hồi hay chưa. Bấm thử lại: nếu bằng đã bị thu hồi, trang sẽ báo ngay.',
    unavailable: 'Máy chủ Identra đang bận nên chưa thu hồi được. Bằng vẫn còn hiệu lực.',
  },
  revokedAnnouncement: 'Đã thu hồi bằng (cấp lúc {time}).',
  revokedHint: 'Lần kiểm tra tiếp theo ở trang nhà tuyển dụng mẫu sẽ từ chối bằng này.',
  revokedTry: 'Thử ứng tuyển với bằng này',
  loadProblems: {
    network: 'Không kết nối được máy chủ Identra.',
    rate_limited: 'Có quá nhiều yêu cầu trong thời gian ngắn. Đợi một phút rồi thử lại.',
    unavailable: 'Máy chủ Identra đang không phản hồi.',
    forbidden: 'Tài khoản này không có quyền xem mục này.',
    rejected: 'Máy chủ không nhận yêu cầu này. Tải lại trang rồi thử lại.',
    unusable: 'Máy chủ Identra đã trả lời, nhưng trang này không đọc được danh sách trong câu trả lời.',
  },
  retry: 'Thử lại',
  loading: 'Đang tải…',
  registrarTitle: 'Bằng đã cấp',
  registrarIntro: 'Tạm dừng, khôi phục hoặc thu hồi một bằng tốt nghiệp đã cấp.',
  refresh: 'Tải lại',
  updatedAt: 'Cập nhật lúc {time}',
  counts: '{valid} còn hiệu lực · {suspended} tạm dừng · {revoked} đã thu hồi',
  countsPartial: 'Trong {total} bằng mới nhất: {valid} còn hiệu lực · {suspended} tạm dừng · {revoked} đã thu hồi',
  loadMore: 'Xem thêm',
  columnStudent: 'Sinh viên',
  columnIssued: 'Cấp lúc',
  columnCode: 'Mã',
  columnStatus: 'Trạng thái',
  columnActions: 'Thao tác',
  registrarEmpty: 'Chưa có bằng nào được cấp. Khi sinh viên nhận bằng vào ví, bằng sẽ hiện ở đây.',
  statusLabels: { valid: 'Còn hiệu lực', suspended: 'Tạm dừng', revoked: 'Đã thu hồi' },
  actionLabels: { suspend: 'Tạm dừng', restore: 'Khôi phục', revoke: 'Thu hồi' },
  revokedFinal: 'Không thể thay đổi',
  confirmTitle: {
    suspend: 'Tạm dừng bằng của {name}?',
    restore: 'Khôi phục bằng của {name}?',
    revoke: 'Thu hồi vĩnh viễn bằng của {name}?',
  },
  confirmBody: {
    suspend: 'Trong thời gian tạm dừng, bên kiểm tra sẽ thấy bằng này đang bị tạm dừng. Bạn có thể khôi phục sau.',
    restore: 'Bằng sẽ có hiệu lực trở lại.',
    revoke: 'Thu hồi là vĩnh viễn và không thể hoàn tác: bằng này sẽ không bao giờ có hiệu lực trở lại. Chỉ bản này bị thu hồi; trong bản demo này, sinh viên vẫn nhận được một bản mới.',
  },
  confirmAction: { suspend: 'Tạm dừng bằng', restore: 'Khôi phục bằng', revoke: 'Thu hồi vĩnh viễn' },
  cancel: 'Hủy',
  saving: 'Đang gửi tới máy chủ…',
  statusChangeProblems: {
    already_revoked: 'Bằng này đã bị thu hồi trước đó nên không thể thay đổi.',
    session_expired: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    forbidden: 'Tài khoản này không có quyền đổi trạng thái bằng. Trạng thái chưa thay đổi.',
    not_found: 'Không còn tìm thấy bằng này. Tải lại danh sách rồi thử lại.',
    rejected: 'Máy chủ không nhận thay đổi này. Trạng thái chưa thay đổi.',
    rate_limited: 'Có quá nhiều thay đổi trong thời gian ngắn. Trạng thái chưa thay đổi.',
    no_answer: 'Không nhận được câu trả lời rõ ràng từ máy chủ Identra, nên chưa biết trạng thái đã đổi hay chưa. Tải lại danh sách để xem trạng thái hiện tại.',
    unavailable: 'Máy chủ Identra đang bận. Trạng thái chưa thay đổi.',
  },
  statusChanged: 'Đã lưu: bằng của {name} chuyển sang “{status}”.',
  timingNote: 'Trang kiểm tra của Identra thấy ngay; bên kiểm tra khác có thể chậm tới 15 phút.',
  certnetRevocation: {
    pending: 'Đã ghi thu hồi, đang chờ CertNet xác nhận',
    confirmed: 'Đã thu hồi (CertNet đã xác nhận)',
    failed: 'Chưa ghi được lên CertNet',
  },
  certnetRevocationHints: {
    pending: 'Trong lúc chờ, bên kiểm tra đọc CertNet có thể vẫn thấy bằng còn hiệu lực. Trang tự cập nhật khi CertNet xác nhận.',
    failed: 'Trường đã ghi thu hồi nhưng CertNet chưa nhận, nên bên kiểm tra đọc CertNet vẫn thấy bằng còn hiệu lực.',
  },
  revokedAnnouncementCertNet: 'Bằng cấp lúc {time}: {status}.',
  statusChangedCertNet: 'Bằng của {name}: {status}.',
};

const en: SchoolPortalPageCopy = {
  universityName: 'Sample University (DEMO)',
  portalName: 'Student portal',
  registrarPortalName: 'Registrar portal',
  crestLabel: 'Sample University crest',
  certnetUniversityName: 'Sample University on CertNet (DEMO)',
  certnetCrestLabel: 'Sample University on CertNet crest',
  demoNotice: 'This is a fictional university portal for trying Identra. Every name, student number and diploma here is sample data, not a real person.',
  memoryNotice: 'Your sign-in is kept in this tab only. Reloading or closing the page signs you out.',
  signInTitle: 'Sign in to the sample university',
  signInIntro: 'Use one of the sample student accounts to see a graduation record and receive a sample diploma in your Identra wallet.',
  usernameLabel: 'Username',
  passwordLabel: 'Password',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  signIn: 'Sign in',
  signingIn: 'Signing in…',
  signInProblems: {
    invalid_credentials: 'The username or password is not correct.',
    rejected: 'The server did not accept this sign-in request. Check the username and try again.',
    rate_limited: 'Too many sign-in attempts.',
    network: 'Cannot reach the Identra server. Check your connection and try again.',
    unavailable: 'The Identra server is not responding. Try again in a few minutes.',
    unusable: 'The Identra server answered, but this page cannot use its answer, so you are not signed in. Reload the page and try again.',
    school_not_here: 'This account belongs to {school}. This site cannot work with that university here yet, so you are not signed in and nothing was created. Use one of the sample accounts on this page.',
  },
  retryAfter: 'Wait {seconds} seconds, then try again.',
  sessionExpiredNotice: 'Your session has expired. Please sign in again.',
  signedOutNotice: 'You have signed out.',
  sampleAccountsTitle: 'Sample accounts',
  sampleAccountsIntro: 'Fictional records, public so that anyone can try them.',
  sharedAccountsNote: 'Many visitors share these accounts, but each sign-in only sees what it created itself, so after signing in again you no longer see your old diplomas to revoke them (ask the registrar\'s office).',
  samplePasswordLabel: 'Shared password:',
  roleStudent: 'Student',
  presenterNote: 'The registrar\'s account is for presenters.',
  useAccount: 'Use',
  useAccountLabel: 'Fill in the account {username}',
  howTitle: 'How to try it',
  howSteps: [
    'Sign in with a sample student account.',
    'Choose “Receive in my Identra wallet”, scan the QR code and enter the PIN in the wallet.',
    'Use the new diploma to apply on the sample employer page.',
  ],
  tryEmployerDemo: 'Open the sample employer page',
  signOut: 'Sign out',
  sessionUntil: 'Signed in until {time}',
  studentTitle: 'Graduation record',
  studentIntro: 'This is the record the university holds. The diploma in your wallet carries exactly these details.',
  recordTitle: 'University record',
  recordFields: {
    hoTen: 'Full name',
    ngaySinh: 'Date of birth',
    maSinhVien: 'Student number',
    nganh: 'Field of study',
    hangTotNghiep: 'Classification',
    namTotNghiep: 'Graduation year',
    soHieuBang: 'Diploma number',
  },
  walletTitle: 'Receive your diploma',
  walletIntro: 'The university issues you an electronic diploma that anyone can check, kept in the Identra app.',
  receive: 'Receive in my Identra wallet',
  creatingOffer: 'Preparing your code…',
  offerQrLabel: 'QR code to receive your diploma in the Identra wallet. Scan it with the Identra app.',
  pinLabel: 'PIN',
  pinHelp: 'The wallet asks for this after scanning. Do not share it.',
  expiresIn: 'Code valid for {time}',
  waitingForWallet: 'Waiting for the wallet to collect the diploma',
  reconnecting: 'Lost the connection to the server, retrying…',
  issuedTitle: 'Sent to your wallet',
  issuedBody: 'The university sent the diploma to your wallet. The university cannot tell whether the wallet saved it, so look in your wallet. Once it is saved there, you can use it to apply for a job.',
  issuedNotMine: 'In this demo the PIN is shown next to the QR code, so anyone who sees both can collect the diploma. Was it not you who collected it? Revoke this copy in the list below.',
  expiredTitle: 'This code has expired',
  expiredBody: 'Each code works for 10 minutes. Create a new one to try again.',
  lockedTitle: 'The code is locked: the PIN was entered wrongly more than 5 times.',
  lockedBody: 'If it was not you, someone may be using a picture of your code. Create a new code.',
  newOffer: 'New code',
  anotherCode: 'Get another code',
  anotherCodeHint: 'The code shown now will stop working.',
  offerLimitTitle: 'No new code for the moment',
  offerProblems: {
    too_many_offers: 'This sign-in is holding many unused diploma codes (or the network you are on is holding too many). Cancel an old code or wait a few minutes.',
    busy: 'The system is busy. Try again in a few minutes.',
    network: 'Cannot reach the Identra server. Check your connection and try again.',
    forbidden: 'This account cannot receive a diploma.',
    rejected: 'The server did not accept this request. Reload the page and try again.',
    unusable: 'The Identra server answered, but the diploma code in its answer cannot be used on this page, so no code is shown. Reload the page and try again.',
    unavailable: 'The Identra server is not responding. Try again in a few minutes.',
  },
  retryIn: 'You can try again in {time}.',
  openInWallet: 'Open in the Identra wallet',
  linkLabel: 'Link to receive the diploma',
  copyLink: 'Copy link',
  linkCopied: 'Link copied',
  qrUnavailable: 'The QR code cannot be shown. Use the link below instead.',
  reissue: 'Receive the diploma again',
  reissueHint: 'For a new or lost phone. Each time is a new copy of the diploma, and the wallet does not replace the old one. The old copy stays valid until you revoke it in the list below (only during this sign-in; after that, ask the registrar\'s office).',
  firstTimeTitle: 'New to the Identra wallet?',
  noAppTitle: 'No app yet?',
  noAppBody: 'The Identra app is in internal testing and not yet on the App Store or Google Play. You can still try the whole flow with the web trial wallet, guided step by step.',
  noAppAction: 'Use the web trial wallet',
  noAppNewTab: 'Opens in a new tab; the code above is kept. The trial wallet has its own university portal, so you still sign in there.',
  firstTimeSteps: [
    'Open the Identra app on your phone and tap Scan.',
    'Point the camera at the QR code above.',
    'Enter the 6-digit PIN when the wallet asks.',
    'Review the details and tap Accept. This page updates when the diploma is in the wallet.',
  ],
  myDiplomasTitle: 'Diplomas issued to you',
  myDiplomasNote: 'Only the diplomas you received during this sign-in are shown. After you sign in again, older diplomas no longer appear here; to revoke one, ask the registrar\'s office.',
  myDiplomasEmpty: 'You have not received a diploma during this sign-in yet.',
  issuedOn: 'Issued {date}',
  issuedAtTime: 'Issued at {time} on {date}',
  revokeAction: 'Revoke this diploma',
  revokeTitle: 'Revoke this diploma?',
  revokePoints: [
    'For when the phone holding this diploma is lost or in someone else\'s hands.',
    'Revoking is permanent: this diploma can never be used again, even if you find the phone.',
    'Only this copy is revoked. In this demo you can still receive a new diploma in your wallet afterwards.',
  ],
  revokeConfirm: 'Revoke permanently',
  revokeProblems: {
    already_revoked: 'This diploma was already revoked.',
    session_expired: 'Your session has expired. Please sign in again.',
    forbidden: 'This account may not revoke diplomas here. The diploma has not been revoked.',
    not_found: 'The server cannot find this diploma in your sign-in, so nothing was revoked. Reload the list and try again.',
    rejected: 'The server did not accept this request. The diploma has not been revoked.',
    rate_limited: 'Your network sent too many requests just now. The diploma has not been revoked.',
    no_answer: 'No clear answer came back from the Identra server, so it is not known whether the diploma was revoked. Try again: if it was, the page says so at once.',
    unavailable: 'The Identra server is busy and could not revoke it. The diploma is still valid.',
  },
  revokedAnnouncement: 'Revoked the diploma issued at {time}.',
  revokedHint: 'The next check on the sample employer page will refuse this diploma.',
  revokedTry: 'Try applying with this diploma',
  loadProblems: {
    network: 'Cannot reach the Identra server.',
    rate_limited: 'Too many requests in a short time. Wait a minute, then try again.',
    unavailable: 'The Identra server is not responding.',
    forbidden: 'This account may not see this.',
    rejected: 'The server did not accept this request. Reload the page and try again.',
    unusable: 'The Identra server answered, but this page cannot read the list in its answer.',
  },
  retry: 'Try again',
  loading: 'Loading…',
  registrarTitle: 'Issued diplomas',
  registrarIntro: 'Suspend, restore or revoke a diploma that has been issued.',
  refresh: 'Reload',
  updatedAt: 'Updated {time}',
  counts: '{valid} active · {suspended} suspended · {revoked} revoked',
  countsPartial: 'Of the {total} newest: {valid} active · {suspended} suspended · {revoked} revoked',
  loadMore: 'Show more',
  columnStudent: 'Student',
  columnIssued: 'Issued at',
  columnCode: 'Code',
  columnStatus: 'Status',
  columnActions: 'Actions',
  registrarEmpty: 'No diplomas issued yet. When a student receives one in their wallet, it appears here.',
  statusLabels: { valid: 'Active', suspended: 'Suspended', revoked: 'Revoked' },
  actionLabels: { suspend: 'Suspend', restore: 'Restore', revoke: 'Revoke' },
  revokedFinal: 'Cannot be changed',
  confirmTitle: {
    suspend: 'Suspend {name}\'s diploma?',
    restore: 'Restore {name}\'s diploma?',
    revoke: 'Permanently revoke {name}\'s diploma?',
  },
  confirmBody: {
    suspend: 'While suspended, verifiers see that this diploma is suspended. You can restore it later.',
    restore: 'The diploma becomes valid again.',
    revoke: 'Revoking is permanent and cannot be undone: this diploma will never be valid again. Only this copy is revoked; in this demo the student can still collect a new one.',
  },
  confirmAction: { suspend: 'Suspend diploma', restore: 'Restore diploma', revoke: 'Revoke permanently' },
  cancel: 'Cancel',
  saving: 'Sending to the server…',
  statusChangeProblems: {
    already_revoked: 'This diploma was already revoked, so it cannot be changed.',
    session_expired: 'Your session has expired. Please sign in again.',
    forbidden: 'This account may not change a diploma\'s status. The status has not changed.',
    not_found: 'This diploma can no longer be found. Reload the list and try again.',
    rejected: 'The server did not accept this change. The status has not changed.',
    rate_limited: 'Too many changes in a short time. The status has not changed.',
    no_answer: 'No clear answer came back from the Identra server, so it is not known whether the status changed. Reload the list to see the current status.',
    unavailable: 'The Identra server is busy. The status has not changed.',
  },
  statusChanged: 'Saved: {name}\'s diploma is now “{status}”.',
  timingNote: 'Identra\'s own checks see it at once; other verifiers may take up to 15 minutes.',
  certnetRevocation: {
    pending: 'Revocation recorded, waiting for CertNet to confirm',
    confirmed: 'Revoked (confirmed by CertNet)',
    failed: 'Could not be written to CertNet',
  },
  certnetRevocationHints: {
    pending: 'Until then, a verifier reading CertNet may still see the diploma as active. This page updates by itself when CertNet confirms.',
    failed: 'The university recorded the revocation but CertNet did not take it, so a verifier reading CertNet still sees the diploma as active.',
  },
  revokedAnnouncementCertNet: 'Diploma issued at {time}: {status}.',
  statusChangedCertNet: '{name}\'s diploma: {status}.',
};

export const SCHOOL_PORTAL_PAGE_TRANSLATIONS = {
  en,
  vi,
} as const satisfies Record<'en' | 'vi', SchoolPortalPageCopy>;

/**
 * The public sample student accounts seeded by the server (vc-api.md section 5). The registrar's account is
 * private (its password is set by the operator) and is never listed or prefilled here.
 */
export const SCHOOL_PORTAL_SAMPLE_ACCOUNTS = ['sv001', 'sv002', 'sv003'] as const;

export const SCHOOL_PORTAL_SAMPLE_PASSWORD = 'Identra@2026';
