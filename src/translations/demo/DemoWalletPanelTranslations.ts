/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { WalletCredentialStatus } from '@identra/sdk-app';
import type { DiplomaField, WalletCheckNote, WalletProblem } from '../../identra/demoWalletModel';

// The web trial wallet speaks like the Identra app (identra-app src/native/i18n, `wallet`), with the words
// changed only where a browser is not a phone (no fingerprint prompt, nothing kept after a reload).
// Offered in Vietnamese and English, like the guided demo that shows it.
export interface DemoWalletPanelCopy {
  phoneLabel: string;
  /** The wallet screen's scrollable area, for keyboard and screen reader users. */
  screenRegionLabel: string;
  trialBadge: string;
  trialStrip: string;
  /** Only in a build made with the test-only CertNet switch (config.ts). */
  testBuildMarker: string;
  honestyTitle: string;
  honestyBody: string;
  loadingWallet: string;
  loadFailed: string;
  retry: string;
  homeTitle: string;
  count: string;
  emptyTitle: string;
  emptyLead: string;
  documentTypes: { diploma: string; unknown: string };
  receivedOn: string;
  statuses: Record<WalletCredentialStatus, string>;
  openDocument: string;
  detailTitle: string;
  fieldsSection: string;
  issuerLabel: string;
  issuerUnknown: string;
  /** A CertNet document: HOW its issuer is looked up (not whether it passed: the status says that), above its identifier. */
  issuerCertNet: string;
  /** Under a CertNet issuer's identifier, when the lookup for this screen returned its name: who wrote that name. The name itself is shown above the identifier. */
  issuerNameNote: string;
  /** Where the name will appear, while the wallet asks CertNet for it. */
  lookingUpName: string;
  /** After a few seconds of waiting for CertNet: the wallet has not stopped. */
  slowCertNet: string;
  /** In place of the fields of a CertNet document whose details are still being read (the same wait for CertNet). */
  readingDocument: string;
  /** What CertNet is, on the detail screen of such a document. */
  certnetAbout: string;
  /** The detail of a CertNet document when CertNet did not answer the lookup of the issuer's name. */
  issuerNameFailed: string;
  /** The same, when the name is shown: it was written by the recognising body, and the identifier stays because names can be shared. */
  certnetAboutNamed: string;
  statusSection: string;
  checkedAt: string;
  checkAgain: string;
  checking: string;
  checkFailed: string;
  checkNotes: Record<WalletCheckNote, string>;
  backToList: string;
  receiveTitle: string;
  checkingOffer: string;
  offerTitle: string;
  lead: string;
  documentLabel: string;
  senderLabel: string;
  senderHint: string;
  /** An offer from an issuer checked through CertNet: nothing about the issuer is confirmed yet, and no name is promised. */
  senderHintCertNet: string;
  senderIdLabel: string;
  pinLabel: string;
  pinHint: string;
  pinIncomplete: string;
  keyNote: string;
  accept: string;
  accepting: string;
  cancel: string;
  savedTitle: string;
  savedIssuer: string;
  savedLead: string;
  savedLeadUnchecked: string;
  savedIssuerCertNet: string;
  savedIssuerCertNetUnchecked: string;
  savedLeadCertNet: string;
  /** Under the saved document of an issuer whose DID is on CertNet's test network. */
  certnetTestnetNote: string;
  savedLeadCertNetUnchecked: string;
  viewDocument: string;
  nothingSaved: string;
  offerFailedTitle: string;
  presentTitle: string;
  checkingRequest: string;
  verifiedMark: string;
  /** A verifier identified by its DID and recognised in the CertNet trust registry. */
  verifiedMarkCertNet: string;
  /** Under such a verifier's DID: how the wallet recognised it, and who wrote its name (or that there is none). */
  verifierCertNetNamed: string;
  verifierCertNetUnnamed: string;
  wantsToSee: string;
  wantsToSeeUnnamed: string;
  untrustedTitle: string;
  untrustedBody: string;
  purpose: string;
  expiresIn: string;
  documentInUse: string;
  fieldsTitle: string;
  requestedTitle: string;
  required: string;
  optionsTitle: string;
  optionFull: string;
  optionOnly: string;
  stayingLine: string;
  chooseFirst: string;
  requiredHint: string;
  share: string;
  sending: string;
  decline: string;
  /** After "the verifier could not check right now": the screen is locked to what was sent. */
  deliveredTitle: string;
  /** The locked screen after a send that may have reached them (no clear answer). */
  maybeSentTitle: string;
  deliveredNote: string;
  shareAgain: string;
  stop: string;
  /** What an earlier send left with the verifier, on the screen that ends the request. */
  deliveredBefore: string;
  stoppedTitle: string;
  /** "Stopped" after a share reached the verifier: nothing more now; opening the request again only offers the same share. */
  stoppedBody: string;
  /** Above the document's status on the locked share screen: that status is the wallet's own check, not the verifier's. */
  ownCheckLabel: string;
  /** The title when a request that already reached the verifier can no longer be sent again. */
  usedUpTitle: string;
  noMatchTitle: string;
  noMatchBody: string;
  blocked: { revoked: string; suspended: string; invalid: string };
  sentTitle: string;
  sentTitleUnnamed: string;
  sentBody: string;
  sentFields: string;
  declinedTitle: string;
  declinedBody: string;
  requestFailedTitle: string;
  backHome: string;
  problems: Record<WalletProblem, string>;
  claims: Record<DiplomaField, string>;
  listJoiner: string;
  inboxAnnouncement: string;
}

const vi: DemoWalletPanelCopy = {
  phoneLabel: 'Ví thử trên web, mô phỏng màn hình điện thoại',
  screenRegionLabel: 'Nội dung màn hình của ví thử',
  trialBadge: 'Ví thử trên web',
  trialStrip: 'Chỉ để trình diễn, không phải ứng dụng Identra',
  testBuildMarker: 'Bản dựng kiểm thử: CertNet trên trang này là bản giả lập để chạy thử, nên mọi kết quả qua CertNet ở đây không có giá trị thật.',
  honestyTitle: 'Ví thử này là gì?',
  honestyBody: 'Ví chạy ngay trong trình duyệt để bạn trải nghiệm khi chưa có ứng dụng, với cùng phần mềm ví và cùng các bước kiểm tra như ứng dụng. Khóa và giấy tờ chỉ nằm trong bộ nhớ của tab này và mất khi bạn tải lại trang. Ứng dụng Identra thật giữ khóa trong phần cứng bảo mật của điện thoại; ứng dụng đang được thử nghiệm nội bộ và chưa có trên App Store hay Google Play.',
  loadingWallet: 'Đang mở ví thử…',
  loadFailed: 'Chưa mở được ví thử. Kiểm tra mạng rồi thử lại.',
  retry: 'Thử lại',
  homeTitle: 'Giấy tờ của tôi',
  count: '{count} giấy tờ trong ví',
  emptyTitle: 'Ví chưa có giấy tờ nào',
  emptyLead: 'Khi trường đưa mã nhận bằng vào ví, ví sẽ cho bạn xem trước rồi hỏi mã PIN.',
  documentTypes: { diploma: 'Bằng tốt nghiệp', unknown: 'Loại giấy tờ khác' },
  receivedOn: 'Nhận lúc {time}',
  statuses: {
    valid: 'Hợp lệ',
    unknown: 'Chưa kiểm tra được trạng thái',
    revoked: 'Đã thu hồi',
    suspended: 'Đang tạm dừng',
    invalid: 'Không hợp lệ',
  },
  openDocument: 'Xem {document}',
  detailTitle: 'Giấy tờ',
  fieldsSection: 'Thông tin trên giấy tờ',
  issuerLabel: 'Nơi cấp',
  issuerUnknown: 'Chưa xác nhận được nơi cấp',
  issuerCertNet: 'Nơi cấp tra cứu qua CertNet',
  issuerNameNote: 'Tên này do bên công nhận ghi trên CertNet.',
  lookingUpName: 'Đang tra tên nơi cấp trên CertNet…',
  slowCertNet: 'CertNet đang trả lời chậm. Ví vẫn đang đợi, bạn có thể đợi thêm một lát.',
  readingDocument: 'Đang đọc thông tin trên giấy tờ…',
  certnetAbout: 'Nơi cấp của giấy tờ này được kiểm tra qua CertNet (sổ đăng ký nơi cấp, bản thử nghiệm), thay cho danh sách nơi cấp được Identra công nhận. Lúc này ví chưa có tên nơi cấp từ CertNet (CertNet chưa trả lời, hoặc chưa ghi tên), nên chỉ hiện mã định danh (DID) của họ.',
  issuerNameFailed: 'Chưa tra được tên nơi cấp: CertNet chưa trả lời. Mã định danh vẫn đúng.',
  certnetAboutNamed: 'Nơi cấp của giấy tờ này được kiểm tra qua CertNet (sổ đăng ký nơi cấp, bản thử nghiệm), thay cho danh sách nơi cấp được Identra công nhận. Tên nơi cấp do bên công nhận ghi trên CertNet. Mã định danh (DID) luôn hiện kèm vì nhiều nơi cấp có thể trùng tên.',
  statusSection: 'Hiệu lực',
  checkedAt: 'Lần kiểm tra gần nhất lúc {time}',
  checkAgain: 'Kiểm tra lại',
  checking: 'Đang kiểm tra…',
  checkFailed: 'Chưa kiểm tra được. Kiểm tra mạng rồi thử lại.',
  checkNotes: {
    certnetUnavailable: 'CertNet chưa trả lời nên ví chưa kiểm được nơi cấp. Hãy thử lại sau.',
    issuerNotRecognised: 'Nơi cấp này không được CertNet công nhận cho loại giấy tờ này, hoặc đã hết thời hạn công nhận.',
  },
  backToList: 'Về danh sách giấy tờ',
  receiveTitle: 'Nhận giấy tờ',
  checkingOffer: 'Đang kiểm tra mã nhận bằng…',
  offerTitle: 'Bạn được mời nhận {document}',
  lead: 'Xem máy chủ gửi và loại giấy tờ trước khi nhận.',
  documentLabel: 'Giấy tờ',
  senderLabel: 'Máy chủ gửi',
  senderHint: 'Lúc này ví mới chỉ biết địa chỉ máy chủ gửi. Trước khi lưu, ví kiểm tra nơi cấp có được Identra công nhận, rồi cho bạn biết tên chính thức.',
  senderHintCertNet: 'Lúc này ví mới chỉ biết địa chỉ máy chủ gửi và mã định danh (DID) mà nơi cấp tự khai. Khi bạn nhận giấy tờ, ví sẽ kiểm tra nơi cấp qua CertNet (sổ đăng ký nơi cấp, bản thử nghiệm).',
  senderIdLabel: 'Mã định danh nơi cấp tự khai',
  pinLabel: 'Mã PIN 6 chữ số nơi cấp đưa cho bạn',
  pinHint: 'Mã PIN hiện ngay cạnh mã nhận bằng trên trang của trường (trên điện thoại: tab Trường).',
  pinIncomplete: 'Nhập đủ mã PIN để tiếp tục.',
  keyNote: 'Ví tạo một khóa riêng cho giấy tờ này. Ở ứng dụng thật, điện thoại hỏi vân tay hoặc khuôn mặt để tạo khóa; ví thử tạo khóa ngay trong trình duyệt.',
  accept: 'Nhận giấy tờ',
  accepting: 'Đang nhận và kiểm tra giấy tờ…',
  cancel: 'Hủy',
  savedTitle: 'Đã lưu vào ví',
  savedIssuer: 'Nơi cấp: {name}, được Identra công nhận.',
  savedLead: 'Giấy tờ đã qua kiểm tra: chữ ký của nơi cấp khớp, nơi cấp được Identra công nhận và giấy tờ còn hiệu lực.',
  savedLeadUnchecked: 'Giấy tờ đã được lưu. Ví chưa kiểm được trạng thái của nó lúc nhận; hãy kiểm tra lại khi có mạng.',
  savedIssuerCertNet: 'Nơi cấp được công nhận trên CertNet, mã định danh:',
  savedIssuerCertNetUnchecked: 'Nơi cấp tra cứu qua CertNet, mã định danh:',
  certnetTestnetNote: 'CertNet ở đây là mạng thử nghiệm (testnet), chưa phải mạng chính thức.',
  savedLeadCertNet: 'Giấy tờ đã qua kiểm tra: chữ ký khớp với khóa của nơi cấp trên CertNet, nơi cấp được công nhận cho loại giấy tờ này và giấy tờ còn hiệu lực.',
  savedLeadCertNetUnchecked: 'Giấy tờ đã được lưu nhưng chưa kiểm xong: lúc nhận, CertNet hoặc nơi cấp chưa trả lời. Hãy kiểm tra lại sau.',
  viewDocument: 'Xem giấy tờ',
  nothingSaved: 'Chưa có gì được lưu vào ví.',
  offerFailedTitle: 'Không nhận được giấy tờ',
  presentTitle: 'Chia sẻ giấy tờ',
  checkingRequest: 'Đang xem bên kiểm tra có được công nhận không…',
  verifiedMark: 'Bên kiểm tra được Identra công nhận',
  verifiedMarkCertNet: 'Bên kiểm tra được công nhận trên CertNet',
  verifierCertNetNamed: 'Ví nhận ra bên kiểm tra qua CertNet: yêu cầu được ký bằng khóa của mã định danh (DID) này. Tên do bên công nhận ghi trên CertNet; mã định danh luôn hiện kèm vì nhiều bên có thể trùng tên.',
  verifierCertNetUnnamed: 'Ví nhận ra bên kiểm tra qua CertNet: yêu cầu được ký bằng khóa của mã định danh (DID) này. CertNet chưa ghi tên bên kiểm tra nên chỉ hiện được mã định danh.',
  wantsToSee: '{name} muốn xem giấy tờ của bạn',
  wantsToSeeUnnamed: 'Có một bên kiểm tra muốn xem giấy tờ của bạn',
  untrustedTitle: 'Bên kiểm tra này chưa được Identra công nhận',
  untrustedBody: 'Ví thử không chia sẻ với bên kiểm tra chưa được công nhận. Chưa có gì được gửi.',
  purpose: 'Mục đích: {purpose}',
  expiresIn: 'Còn {time}',
  documentInUse: 'Giấy tờ sẽ dùng',
  fieldsTitle: 'Thông tin sẽ rời ví',
  requestedTitle: 'Bên kiểm tra yêu cầu',
  required: 'Bắt buộc',
  optionsTitle: 'Bạn muốn gửi bao nhiêu?',
  optionFull: 'Gửi đủ {count} thông tin bên kiểm tra hỏi: {fields}',
  optionOnly: 'Chỉ gửi {fields}',
  stayingLine: 'Không rời ví lần này: {fields}',
  chooseFirst: 'Chọn mức chia sẻ để tiếp tục.',
  requiredHint: 'Thông tin bắt buộc không bỏ được. Nếu không muốn gửi, hãy từ chối.',
  share: 'Chia sẻ',
  sending: 'Đang ký và gửi…',
  decline: 'Từ chối',
  deliveredTitle: 'Đã chia sẻ với bên kiểm tra',
  maybeSentTitle: 'Có thể đã chia sẻ với bên kiểm tra',
  deliveredNote: 'Ví chỉ chia sẻ lại đúng giấy tờ này với đúng những thông tin trên. Nếu không muốn chia sẻ lại, bấm Dừng; những gì đã gửi vẫn ở phía bên kiểm tra.',
  shareAgain: 'Chia sẻ lại',
  stop: 'Dừng',
  deliveredBefore: 'Đã chia sẻ trước đó và vẫn ở phía bên kiểm tra: {fields}',
  stoppedTitle: 'Đã dừng',
  stoppedBody: 'Ví không gửi thêm gì lúc này. Nếu bạn mở lại yêu cầu này, ví chỉ cho chia sẻ lại đúng những thông tin đã gửi, hoặc dừng.',
  ownCheckLabel: 'Lần kiểm tra gần nhất của ví:',
  usedUpTitle: 'Không chia sẻ lại được nữa',
  noMatchTitle: 'Ví chưa có giấy tờ được yêu cầu',
  noMatchBody: 'Bên kiểm tra cần một bằng tốt nghiệp mà ví chưa có. Hãy nhận bằng từ trường trước.',
  blocked: {
    revoked: 'Bằng này đã bị nơi cấp thu hồi. Bên kiểm tra sẽ từ chối nếu bạn gửi, nên ví không gửi đi.',
    suspended: 'Bằng này đang bị nơi cấp tạm dừng. Bên kiểm tra sẽ từ chối nếu bạn gửi, nên ví không gửi đi.',
    invalid: 'Giấy tờ này không còn qua được kiểm tra nên bên kiểm tra sẽ không chấp nhận. Ví không gửi đi.',
  },
  sentTitle: 'Đã chia sẻ với {name}',
  sentTitleUnnamed: 'Đã chia sẻ',
  sentBody: 'Kết quả kiểm tra hiện ở phía bên kiểm tra, không phải trong ví.',
  sentFields: 'Đã chia sẻ: {fields}',
  declinedTitle: 'Đã từ chối',
  declinedBody: 'Không có thông tin nào rời ví.',
  requestFailedTitle: 'Không chia sẻ được',
  backHome: 'Về giấy tờ của tôi',
  problems: {
    pinWrong: 'Mã PIN không khớp. Kiểm tra mã PIN cạnh mã nhận bằng rồi nhập lại.',
    pinRequired: 'Nhập mã PIN 6 chữ số rồi bấm Nhận giấy tờ.',
    offerExpired: 'Mã nhận bằng đã hết hạn hoặc đã được dùng. Hãy xin trường một mã mới.',
    offerLocked: 'Mã này bị khóa vì đã nhập sai PIN quá 5 lần. Nếu không phải bạn nhập, có thể ai đó đang dùng ảnh mã của bạn. Hãy xin trường một mã mới.',
    offerIssuerNotRecognised: 'CertNet không công nhận nơi cấp này cho loại giấy tờ này, hoặc đã hết thời hạn công nhận, nên ví không mở mã. Mã PIN chưa bị dùng và chưa có gì được lưu.',
    offerCertnetUnavailable: 'CertNet chưa trả lời nên ví chưa kiểm được nơi cấp. Mã PIN chưa bị dùng và chưa có gì được lưu. Hãy đưa lại mã nhận bằng vào ví sau ít phút.',
    offerInvalid: 'Đây không phải mã nhận giấy tờ mà ví dùng được.',
    offerNeedsCertNet: 'Ví thử ở trang này không nhận được giấy tờ này. Nơi cấp tự khai là cần tra cứu họ qua CertNet (sổ đăng ký nơi cấp, bản thử nghiệm), nhưng ví thử ở đây không tra cứu được như vậy. Ví chưa xác nhận được gì về nơi cấp này.',
    notAllowed: 'Mã này dẫn tới một địa chỉ không phải máy chủ Identra nên ví không mở.',
    network: 'Không kết nối được máy chủ Identra. Kiểm tra mạng rồi thử lại.',
    tokenNoAnswer: 'Mất kết nối khi đang gửi mã. Có thể nơi cấp đã nhận mã. Bấm Thử lại; nếu ví báo mã đã được dùng, hãy xin trường một mã mới.',
    certnetUnavailable: 'CertNet chưa trả lời nên ví chưa kiểm được nơi cấp. Chưa có gì được lưu. Bấm Nhận giấy tờ để thử lại, không cần nhập lại mã PIN.',
    issuerError: 'Nơi cấp trả lời không như mong đợi. Hãy thử lại sau ít phút.',
    issuerNotRecognised: 'Nơi cấp này không được CertNet công nhận cho loại giấy tờ này, hoặc đã hết thời hạn công nhận, nên ví không nhận giấy tờ.',
    credentialInvalid: 'Giấy tờ nhận được không qua được kiểm tra nên chưa được lưu.',
    storage: 'Ví thử chưa lưu hay mở được giấy tờ. Hãy thử lại.',
    requestInvalid: 'Yêu cầu này không đúng dạng nên ví không mở. Chưa có gì được gửi.',
    requestExpired: 'Yêu cầu này đã được trả lời hoặc đã hết hạn. Chưa có gì mới được gửi.',
    verifierUntrusted: 'Bên kiểm tra chưa được Identra công nhận nên ví không gửi gì.',
    trustListUnavailable: 'Ví chưa tải được danh sách bên kiểm tra được Identra công nhận nên chưa biết ai đang hỏi. Chưa có gì được gửi; hãy thử lại.',
    requestCertnetUnavailable: 'CertNet chưa trả lời nên ví chưa kiểm được ai đang hỏi. Chưa có gì được gửi; hãy thử lại sau ít phút.',
    certificateInvalid: 'Không xác nhận được danh tính của bên kiểm tra. Chưa có gì được gửi.',
    submitNetwork: 'Mất kết nối khi đang gửi, nên chưa rõ bên kiểm tra đã nhận chưa. Bấm Chia sẻ lại: ví chia sẻ lại đúng câu trả lời đó, và nếu họ đã nhận thì ví sẽ báo đã gửi.',
    submitVerifierError: 'Bên kiểm tra không xác nhận đã nhận. Bấm Chia sẻ lại: ví chia sẻ lại đúng câu trả lời đó, và nếu họ đã nhận thì ví sẽ báo đã gửi. Bạn cũng có thể xem kết quả ở phía họ.',
    verifierCouldNotCheck: 'Bên kiểm tra đã nhận giấy tờ nhưng lúc này chưa kiểm tra được, nên chưa có kết luận nào. Bạn không cần chọn lại: hãy đợi một lát rồi bấm Chia sẻ lại.',
    sentMaybeBefore: 'Lần trước, giấy tờ có thể đã tới bên kiểm tra này dù họ không xác nhận đã nhận. Để họ không nhận thêm thông tin nào khác, ví chỉ cho chia sẻ lại đúng giấy tờ và đúng những thông tin đã gửi lúc đó.',
    requestClosed: 'Yêu cầu này đã được trả lời hoặc không còn dùng được. Hãy tạo yêu cầu mới.',
    requestAnswered: 'Yêu cầu này đã được trả lời trước đó (có thể từ một điện thoại khác). Thông tin bạn gửi lần này không được dùng.',
    notSent: 'Chưa gửi được: máy đang mất mạng. Chưa có gì được gửi. Bấm Chia sẻ lại khi có mạng.',
    requestUsedUp: 'Yêu cầu này đã hết lượt gửi hoặc không còn dùng được. Ví không lấy lại được những gì đã gửi. Nếu bên kiểm tra vẫn cần xem giấy tờ, họ cần tạo yêu cầu mới.',
    other: 'Ví thử chưa làm được việc này. Chưa có gì thay đổi; hãy thử lại.',
  },
  claims: {
    ho_ten: 'Họ và tên',
    ngay_sinh: 'Ngày sinh',
    ma_sinh_vien: 'Mã sinh viên',
    nganh: 'Ngành',
    hang_tot_nghiep: 'Hạng tốt nghiệp',
    nam_tot_nghiep: 'Năm tốt nghiệp',
    so_hieu_bang: 'Số hiệu bằng',
  },
  listJoiner: ', ',
  inboxAnnouncement: 'Ví thử vừa nhận một mã mới.',
};

const en: DemoWalletPanelCopy = {
  phoneLabel: 'Web trial wallet, shown as a phone screen',
  screenRegionLabel: 'Content of the trial wallet screen',
  trialBadge: 'Web trial wallet',
  trialStrip: 'For the demo only, not the Identra app',
  testBuildMarker: 'Test build: CertNet on this page is a stand-in for testing, so no CertNet result here counts for anything.',
  honestyTitle: 'What is this trial wallet?',
  honestyBody: 'It runs right in your browser so you can try Identra without the app, using the same wallet software and the same checks as the app. Keys and documents live only in this tab\'s memory and are gone when you reload the page. The real Identra app keeps keys in the phone\'s secure hardware; it is in internal testing and not yet on the App Store or Google Play.',
  loadingWallet: 'Opening the trial wallet…',
  loadFailed: 'The trial wallet did not open. Check your connection and try again.',
  retry: 'Try again',
  homeTitle: 'My documents',
  count: '{count} documents in the wallet',
  emptyTitle: 'No documents yet',
  emptyLead: 'When the university puts a diploma code into the wallet, the wallet shows you what it is and asks for the PIN.',
  documentTypes: { diploma: 'Diploma', unknown: 'Other document' },
  receivedOn: 'Received at {time}',
  statuses: {
    valid: 'Valid',
    unknown: 'Could not check',
    revoked: 'Revoked',
    suspended: 'Suspended',
    invalid: 'Not valid',
  },
  openDocument: 'Open {document}',
  detailTitle: 'Document',
  fieldsSection: 'What the document says',
  issuerLabel: 'Issued by',
  issuerUnknown: 'Issuer not confirmed yet',
  issuerCertNet: 'Issuer looked up through CertNet',
  issuerNameNote: 'This name was recorded on CertNet by the body that recognises the issuer.',
  lookingUpName: 'Looking up the issuer\'s name on CertNet…',
  slowCertNet: 'CertNet is slow to answer. The wallet is still waiting; you can wait a little longer.',
  readingDocument: 'Reading the document\'s details…',
  certnetAbout: 'This document\'s issuer is checked through CertNet (an issuer registry, test build), instead of the recognised issuers list. The wallet has no name for the issuer from CertNet right now (CertNet did not answer, or records no name), so it shows only the issuer\'s decentralized ID (DID).',
  issuerNameFailed: 'Could not look up the issuer\'s name: CertNet did not answer. The identifier is still correct.',
  certnetAboutNamed: 'This document\'s issuer is checked through CertNet (an issuer registry, test build), instead of the recognised issuers list. The issuer\'s name was recorded on CertNet by the body that recognises it. The decentralized ID (DID) is always shown with it because several issuers can share a name.',
  statusSection: 'Validity',
  checkedAt: 'Latest check at {time}',
  checkAgain: 'Check again',
  checking: 'Checking…',
  checkFailed: 'Could not check. Check your connection and try again.',
  checkNotes: {
    certnetUnavailable: 'CertNet is not answering, so the wallet could not check the issuer. Try again later.',
    issuerNotRecognised: 'CertNet does not recognise this issuer for this kind of document, or its recognition has ended.',
  },
  backToList: 'Back to my documents',
  receiveTitle: 'Receive a document',
  checkingOffer: 'Checking the code…',
  offerTitle: 'You are invited to receive a {document}',
  lead: 'Look at the sending server and what the document is before you accept.',
  documentLabel: 'Document',
  senderLabel: 'Sending server',
  senderHint: 'For now the wallet only knows the sending server\'s address. Before saving, it checks that Identra recognises the issuer, then tells you its official name.',
  senderHintCertNet: 'For now the wallet only knows the sending server\'s address and the decentralized ID (DID) the issuer gives for itself. When you receive the document, the wallet will check the issuer through CertNet (an issuer registry, test build).',
  senderIdLabel: 'Identifier the issuer gives for itself',
  pinLabel: 'The 6-digit PIN the issuer gave you',
  pinHint: 'The PIN is shown right next to the diploma code on the university\'s page (on a phone: the University tab).',
  pinIncomplete: 'Enter the whole PIN to continue.',
  keyNote: 'The wallet makes a key for this document alone. In the real app the phone asks for your fingerprint or face to make it; the trial wallet makes it in the browser.',
  accept: 'Accept document',
  accepting: 'Receiving and checking the document…',
  cancel: 'Cancel',
  savedTitle: 'Saved to the wallet',
  savedIssuer: 'Issued by {name}, recognised by Identra.',
  savedLead: 'The document passed the checks: the issuer\'s signature matches, Identra recognises the issuer and the document is valid.',
  savedLeadUnchecked: 'The document is saved. The wallet could not check its status on receipt; check again when you are online.',
  savedIssuerCertNet: 'Issuer recognised on CertNet, identifier:',
  savedIssuerCertNetUnchecked: 'Issuer looked up through CertNet, identifier:',
  certnetTestnetNote: 'CertNet here is a test network (testnet), not a production network.',
  savedLeadCertNet: 'The document passed the checks: the signature matches the issuer\'s key on CertNet, the issuer is recognised for this kind of document and the document is valid.',
  savedLeadCertNetUnchecked: 'The document is saved but not fully checked: CertNet or the issuer was not answering on receipt. Check again later.',
  viewDocument: 'View document',
  nothingSaved: 'Nothing was saved to the wallet.',
  offerFailedTitle: 'Document not received',
  presentTitle: 'Share a document',
  checkingRequest: 'Checking whether the verifier is recognised…',
  verifiedMark: 'Verifier recognised by Identra',
  verifiedMarkCertNet: 'Verifier recognised on CertNet',
  verifierCertNetNamed: 'The wallet recognised the verifier through CertNet: the request was signed with the key of this decentralized ID (DID). The name was recorded on CertNet by the body that recognises the verifier; the ID is always shown with it because several parties can share a name.',
  verifierCertNetUnnamed: 'The wallet recognised the verifier through CertNet: the request was signed with the key of this decentralized ID (DID). CertNet records no name for the verifier yet, so only its ID is shown.',
  wantsToSee: '{name} wants to see your document',
  wantsToSeeUnnamed: 'A verifier wants to see your document',
  untrustedTitle: 'Identra does not recognise this verifier',
  untrustedBody: 'The trial wallet does not share with a verifier Identra does not recognise. Nothing was sent.',
  purpose: 'Purpose: {purpose}',
  expiresIn: '{time} left',
  documentInUse: 'Document to use',
  fieldsTitle: 'What leaves the wallet',
  requestedTitle: 'What the verifier asks for',
  required: 'Required',
  optionsTitle: 'How much do you want to send?',
  optionFull: 'Send all {count} details the verifier asked for: {fields}',
  optionOnly: 'Send only {fields}',
  stayingLine: 'Not leaving the wallet this time: {fields}',
  chooseFirst: 'Choose how much to share to continue.',
  requiredHint: 'Required details cannot be left out. If you do not want to send them, decline.',
  share: 'Share',
  sending: 'Signing and sending…',
  decline: 'Decline',
  deliveredTitle: 'Already shared with the verifier',
  maybeSentTitle: 'Possibly already shared with the verifier',
  deliveredNote: 'The wallet only shares this same document with these same details again. If you do not want to share it again, press Stop; what was sent stays with the verifier.',
  shareAgain: 'Share again',
  stop: 'Stop',
  deliveredBefore: 'Shared earlier, and still with the verifier: {fields}',
  stoppedTitle: 'Stopped',
  stoppedBody: 'The wallet sends nothing more now. If you open this request again, the wallet only lets you share the same details again, or stop.',
  ownCheckLabel: 'The wallet\'s own latest check:',
  usedUpTitle: 'It cannot be shared again',
  noMatchTitle: 'The wallet does not hold what the verifier asks for',
  noMatchBody: 'The verifier needs a diploma the wallet does not hold yet. Receive one from the university first.',
  blocked: {
    revoked: 'The issuer has revoked this diploma. The verifier will refuse it if you share it, so the wallet does not send it.',
    suspended: 'The issuer has suspended this diploma. The verifier will refuse it if you share it, so the wallet does not send it.',
    invalid: 'This document no longer passes the checks, so the verifier will not accept it. The wallet does not send it.',
  },
  sentTitle: 'Shared with {name}',
  sentTitleUnnamed: 'Shared',
  sentBody: 'The result of the check appears on the verifier\'s side, not in the wallet.',
  sentFields: 'Shared: {fields}',
  declinedTitle: 'Declined',
  declinedBody: 'Nothing left the wallet.',
  requestFailedTitle: 'Not shared',
  backHome: 'Back to my documents',
  problems: {
    pinWrong: 'The PIN does not match. Check the PIN next to the diploma code and enter it again.',
    pinRequired: 'Enter the 6-digit PIN, then press Accept document.',
    offerExpired: 'This diploma code has expired or was already used. Ask the university for a new one.',
    offerLocked: 'This code is locked because the PIN was entered wrongly more than 5 times. If it was not you, someone may be using a picture of your code. Ask the university for a new code.',
    offerIssuerNotRecognised: 'CertNet does not recognise this issuer for this kind of document, or its recognition has ended, so the wallet did not open the code. The PIN has not been used and nothing was saved.',
    offerCertnetUnavailable: 'CertNet is not answering, so the wallet could not check the issuer. The PIN has not been used and nothing was saved. Bring the diploma code into the wallet again in a few minutes.',
    offerInvalid: 'This is not a document code the wallet can use.',
    offerNeedsCertNet: 'This trial wallet cannot receive this document here. The issuer says it is to be looked up through CertNet (an issuer registry, test build), which this trial wallet cannot do here. The wallet has confirmed nothing about this issuer.',
    notAllowed: 'This code points somewhere other than the Identra server, so the wallet does not open it.',
    network: 'Cannot reach the Identra server. Check your connection and try again.',
    tokenNoAnswer: 'The connection dropped while sending the code. The issuer may have received it. Press Try again; if the wallet says the code was already used, ask the university for a new code.',
    certnetUnavailable: 'CertNet is not answering, so the wallet could not check the issuer. Nothing was saved. Press Accept document to try again; you do not need the PIN again.',
    issuerError: 'The issuer answered in an unexpected way. Try again in a few minutes.',
    issuerNotRecognised: 'CertNet does not recognise this issuer for this kind of document, or its recognition has ended, so the wallet did not accept the document.',
    credentialInvalid: 'The document received did not pass the checks, so it was not saved.',
    storage: 'The trial wallet could not save or open the document. Try again.',
    requestInvalid: 'This request is malformed, so the wallet does not open it. Nothing was sent.',
    requestExpired: 'This request was already answered or has expired. Nothing new was sent.',
    verifierUntrusted: 'Identra does not recognise the verifier, so the wallet sends nothing.',
    trustListUnavailable: 'The wallet could not load the list of verifiers Identra recognises, so it cannot tell who is asking. Nothing was sent; try again.',
    requestCertnetUnavailable: 'CertNet is not answering, so the wallet could not check who is asking. Nothing was sent; try again in a few minutes.',
    certificateInvalid: 'The verifier\'s identity could not be confirmed. Nothing was sent.',
    submitNetwork: 'The connection dropped while sending, so it is not clear whether they received it. Press Share again: the wallet shares the very same answer again, and if they already had it the wallet will say it was sent.',
    submitVerifierError: 'They did not confirm receipt. Press Share again: the wallet shares the very same answer again, and if they already had it the wallet will say it was sent. You can also look at their side for a result.',
    verifierCouldNotCheck: 'They received your document but could not check it right now, so nothing has been decided. You do not need to choose again: wait a moment, then press Share again.',
    sentMaybeBefore: 'Last time, your document may have reached them even though they did not confirm it. So that they get nothing else, the wallet only lets you share the same document with the same details again.',
    requestClosed: 'This request was already answered or can no longer be used. Create a new one.',
    requestAnswered: 'This request was already answered earlier (possibly from another phone). What you sent this time was not used.',
    notSent: 'Not sent: this device has no connection. Nothing was sent. Press Share again when you are back online.',
    requestUsedUp: 'This request has used up its sends or can no longer be used. The wallet cannot take back what was sent. If they still need to check, they have to create a new request.',
    other: 'The trial wallet could not do this. Nothing changed; try again.',
  },
  claims: {
    ho_ten: 'Full name',
    ngay_sinh: 'Date of birth',
    ma_sinh_vien: 'Student number',
    nganh: 'Major',
    hang_tot_nghiep: 'Degree classification',
    nam_tot_nghiep: 'Graduation year',
    so_hieu_bang: 'Diploma number',
  },
  listJoiner: ', ',
  inboxAnnouncement: 'The trial wallet just received a new code.',
};

export const DEMO_WALLET_PANEL_TRANSLATIONS = {
  en,
  vi,
} as const satisfies Record<'en' | 'vi', DemoWalletPanelCopy>;
