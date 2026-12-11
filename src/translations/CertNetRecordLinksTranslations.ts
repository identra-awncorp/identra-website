/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// "Check on CertNet": the two public records an outsider can open for an issuer recognised through CertNet.
export interface CertNetRecordLinksCopy {
  title: string;
  didDocument: string;
  accreditation: string;
  note: string;
  newTab: string;
  /** The same two records for a verifier recognised through CertNet (its request signed with its DID's key). */
  verifier: { didDocument: string; accreditation: string; note: string };
}

export const CERTNET_RECORD_LINKS_TRANSLATIONS = {
  en: {
    title: 'Check on CertNet',
    didDocument: 'Issuer\'s identifier and signing key',
    accreditation: 'Issuer\'s recognition record',
    note: 'Anyone can open these two public records on CertNet to compare the issuer\'s signing key and its recognition for themselves. The document itself is not stored on CertNet.',
    newTab: '(opens in a new tab)',
    verifier: {
      didDocument: 'Verifier\'s identifier and signing key',
      accreditation: 'Verifier\'s recognition record',
      note: 'Anyone can open these two public records on CertNet to compare the key that signed the request and the verifier\'s recognition for themselves.',
    },
  },
  es: {
    title: 'Comprobar en CertNet',
    didDocument: 'Identificador y clave de firma del emisor',
    accreditation: 'Registro de reconocimiento del emisor',
    note: 'Cualquiera puede abrir estos dos registros públicos en CertNet para comparar por sí mismo la clave de firma del emisor y su reconocimiento. El documento en sí no se guarda en CertNet.',
    newTab: '(se abre en una pestaña nueva)',
    verifier: {
      didDocument: 'Identificador y clave de firma del verificador',
      accreditation: 'Registro de reconocimiento del verificador',
      note: 'Cualquiera puede abrir estos dos registros públicos en CertNet para comparar por sí mismo la clave que firmó la solicitud y el reconocimiento del verificador.',
    },
  },
  ja: {
    title: 'CertNetで確認',
    didDocument: '発行者の識別子と署名鍵',
    accreditation: '発行者の認定記録',
    note: 'この2つの公開記録はCertNet上で誰でも開けるので、発行者の署名鍵と認定状況をご自身で照合できます。書類そのものはCertNetに保存されていません。',
    newTab: '（新しいタブで開きます）',
    verifier: {
      didDocument: '確認者の識別子と署名鍵',
      accreditation: '確認者の認定記録',
      note: 'この2つの公開記録はCertNet上で誰でも開けるので、依頼に署名した鍵と確認者の認定状況をご自身で照合できます。',
    },
  },
  de: {
    title: 'Auf CertNet prüfen',
    didDocument: 'Kennung und Signaturschlüssel des Ausstellers',
    accreditation: 'Anerkennungseintrag des Ausstellers',
    note: 'Jede und jeder kann diese beiden öffentlichen Einträge auf CertNet öffnen und den Signaturschlüssel des Ausstellers sowie seine Anerkennung selbst abgleichen. Das Dokument selbst ist nicht auf CertNet gespeichert.',
    newTab: '(öffnet in einem neuen Tab)',
    verifier: {
      didDocument: 'Kennung und Signaturschlüssel der prüfenden Stelle',
      accreditation: 'Anerkennungseintrag der prüfenden Stelle',
      note: 'Jede und jeder kann diese beiden öffentlichen Einträge auf CertNet öffnen und den Schlüssel, mit dem die Anfrage signiert wurde, sowie die Anerkennung der prüfenden Stelle selbst abgleichen.',
    },
  },
  vi: {
    title: 'Kiểm trên CertNet',
    didDocument: 'Mã định danh và khóa ký của nơi cấp',
    accreditation: 'Bản ghi công nhận nơi cấp',
    note: 'Ai cũng có thể tự mở hai bản ghi công khai này trên CertNet để đối chiếu khóa ký của nơi cấp và việc nơi cấp được công nhận. Bản thân giấy tờ không được lưu trên CertNet.',
    newTab: '(mở trong thẻ mới)',
    verifier: {
      didDocument: 'Mã định danh và khóa ký của bên kiểm tra',
      accreditation: 'Bản ghi công nhận bên kiểm tra',
      note: 'Ai cũng có thể tự mở hai bản ghi công khai này trên CertNet để đối chiếu khóa đã ký yêu cầu và việc bên kiểm tra được công nhận.',
    },
  },
} as const satisfies Record<'en' | 'es' | 'ja' | 'de' | 'vi', CertNetRecordLinksCopy>;
