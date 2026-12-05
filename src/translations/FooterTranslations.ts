/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PLATFORM_PRODUCT_VIEWS } from '../types/platformProducts';

export type FooterLanguage = 'en' | 'es' | 'ja' | 'de' | 'vi';

export type FooterTextKey =
  | 'readyToStart'
  | 'readyToStartDesc'
  | 'tryDemo'
  | 'tryItNow'
  | 'platform'
  | 'verifications'
  | 'riskReports'
  | 'useCases'
  | 'industries'
  | 'businessGoals'
  | 'resources'
  | 'company'
  | 'developers'
  | 'platformOverview'
  | 'dynamicFlow'
  | 'credentialIssuance'
  | 'interfaceStudio'
  | 'passiveSignals'
  | 'caseManagement'
  | 'graph'
  | 'workflows'
  | 'copilot'
  | 'identraMarketplace'
  | 'governmentId'
  | 'documentAi'
  | 'selfieLiveness'
  | 'selfieRecognition'
  | 'databaseChecks'
  | 'phoneEmail'
  | 'mobileDriversLicense'
  | 'nfc'
  | 'watchlists'
  | 'adverseMedia'
  | 'profileReport'
  | 'phoneEmailRisk'
  | 'addressLookup'
  | 'socialMediaLookup'
  | 'amlKycCompliance'
  | 'shareableKyc'
  | 'kyb'
  | 'businessFraudPrevention'
  | 'ageAssurance'
  | 'candidateVerification'
  | 'workforceIdv'
  | 'backgroundChecks'
  | 'reverification'
  | 'manualReview'
  | 'fintech'
  | 'marketplaces'
  | 'digitalHealth'
  | 'payments'
  | 'cryptocurrency'
  | 'government'
  | 'financialInstitutions'
  | 'eLearning'
  | 'higherEducation'
  | 'compliance'
  | 'trustSafety'
  | 'fraudPrevention'
  | 'globalExpansion'
  | 'blog'
  | 'ebooksReports'
  | 'research'
  | 'webinarsVideos'
  | 'identityGlossary'
  | 'helpCenter'
  | 'identraAcademy'
  | 'aboutUs'
  | 'login'
  | 'contactUs'
  | 'events'
  | 'security'
  | 'documentation'
  | 'apiReference'
  | 'serviceStatus'
  | 'websiteTerms'
  | 'privacyPolicy'
  | 'cookiePolicy'
  | 'doNotSell'
  | 'dataSubjectRequest'
  | 'consumerHealthPrivacy'
  | 'accessibilityStatement'
  | 'slogan'
  | 'pageUnavailableNotice'
  | 'copyright';

export const FOOTER_TRANSLATIONS: Record<FooterLanguage, Record<FooterTextKey, string>> = {
  en: {
    readyToStart: "Want to learn more about Identra?",
    readyToStartDesc: "Try the simulations or read the documentation to explore how Identra could fit your service.",
    tryDemo: 'Try the demo',
    tryItNow: "Read the docs",
    platform: 'Platform',
    verifications: 'Verifications',
    riskReports: 'Risk & Reports',
    useCases: 'Use Cases',
    industries: 'Industries',
    businessGoals: 'Business Goals',
    resources: 'Resources',
    company: 'Company',
    developers: 'Developers',
    platformOverview: 'Platform Overview',
    dynamicFlow: 'Dynamic Flow',
    credentialIssuance: 'Credential Issuance',
    interfaceStudio: 'Interface Studio',
    passiveSignals: 'Passive signals',
    caseManagement: 'Case management',
    graph: 'Graph',
    workflows: 'Workflows',
    copilot: 'Copilot',
    identraMarketplace: 'Identra Marketplace',
    governmentId: 'Government ID',
    documentAi: 'Document AI',
    selfieLiveness: 'Selfie liveness',
    selfieRecognition: 'Selfie recognition',
    databaseChecks: 'Database checks',
    phoneEmail: 'Phone & email',
    mobileDriversLicense: "Mobile driver's license",
    nfc: 'NFC',
    watchlists: 'Watchlists',
    adverseMedia: 'Adverse media',
    profileReport: 'Profile report',
    phoneEmailRisk: 'Phone & email risk',
    addressLookup: 'Address lookup',
    socialMediaLookup: 'Social media lookup',
    amlKycCompliance: 'AML/KYC compliance',
    shareableKyc: 'Shareable KYC',
    kyb: 'Know Your Business (KYB)',
    businessFraudPrevention: 'Business fraud prevention',
    ageAssurance: 'Age assurance',
    candidateVerification: 'Candidate verification',
    workforceIdv: 'Workforce IDV',
    backgroundChecks: 'Background checks',
    reverification: 'Reverification',
    manualReview: 'Manual review',
    fintech: 'Fintech',
    marketplaces: 'Marketplaces',
    digitalHealth: 'Digital health',
    payments: 'Payments',
    cryptocurrency: 'Cryptocurrency',
    government: 'Government',
    financialInstitutions: 'Financial institutions',
    eLearning: 'E-learning',
    higherEducation: 'Higher education',
    compliance: 'Compliance',
    trustSafety: 'Trust & safety',
    fraudPrevention: 'Fraud prevention',
    globalExpansion: 'Global expansion',
    blog: 'Blog',
    ebooksReports: 'E-books & reports',
    research: 'Research',
    webinarsVideos: 'Webinars & videos',
    identityGlossary: 'Identity glossary',
    helpCenter: 'Help center',
    identraAcademy: 'Identra Academy',
    aboutUs: 'About',
    login: 'Login',
    contactUs: 'Contact',
    events: 'Events',
    security: 'Security',
    documentation: 'Documentation',
    apiReference: 'API reference',
    serviceStatus: 'Service status',
    websiteTerms: 'Website terms of service',
    privacyPolicy: 'Privacy policy',
    cookiePolicy: 'Cookie policy',
    doNotSell: 'Do not sell or share my personal info',
    dataSubjectRequest: 'Data subject request',
    consumerHealthPrivacy: 'Consumer health privacy',
    accessibilityStatement: 'Identra website accessibility statement',
    slogan: 'Humanizing online identity',
    pageUnavailableNotice: 'This page is not available yet. Please check back later.',

    copyright: '© 2026 AwnCorp. All rights reserved.'
  },
  es: {
    readyToStart: "¿Quiere conocer mejor Identra?",
    readyToStartDesc: "Pruebe las simulaciones o consulte la documentación para conocer cómo aplicar Identra a su servicio.",
    tryDemo: 'Probar la demo',
    tryItNow: "Ver documentación",
    platform: 'Plataforma',
    verifications: 'Verificaciones',
    riskReports: 'Riesgo e informes',
    useCases: 'Casos de uso',
    industries: 'Sectores',
    businessGoals: 'Objetivos empresariales',
    resources: 'Recursos',
    company: 'Empresa',
    developers: 'Desarrolladores',
    platformOverview: 'Resumen de la plataforma',
    dynamicFlow: 'Flujo dinámico',
    credentialIssuance: 'Credential Issuance',
    interfaceStudio: 'Interface Studio',
    passiveSignals: 'Señales pasivas',
    caseManagement: 'Gestión de casos',
    graph: 'Gráfico',
    workflows: 'Flujos de trabajo',
    copilot: 'Copilot',
    identraMarketplace: 'Mercado de Identra',
    governmentId: 'Identificación gubernamental',
    documentAi: 'IA de documentos',
    selfieLiveness: 'Liveness de selfie',
    selfieRecognition: 'Reconocimiento de selfie',
    databaseChecks: 'Verificaciones de base de datos',
    phoneEmail: 'Teléfono y correo electrónico',
    mobileDriversLicense: 'Licencia de conducir móvil',
    nfc: 'NFC',
    watchlists: 'Listas de vigilancia',
    adverseMedia: 'Medios adversos',
    profileReport: 'Informe de perfil',
    phoneEmailRisk: 'Riesgo de teléfono y correo electrónico',
    addressLookup: 'Búsqueda de dirección',
    socialMediaLookup: 'Búsqueda en redes sociales',
    amlKycCompliance: 'Cumplimiento de AML/KYC',
    shareableKyc: 'KYC compartible',
    kyb: 'Conozca su negocio (KYB)',
    businessFraudPrevention: 'Prevención de fraude empresarial',
    ageAssurance: 'Garantía de edad',
    candidateVerification: 'Verificación de candidatos',
    workforceIdv: 'IDV de la fuerza laboral',
    backgroundChecks: 'Verificaciones de antecedentes',
    reverification: 'Reverificación',
    manualReview: 'Revisión manual',
    fintech: 'Fintech',
    marketplaces: 'Mercados',
    digitalHealth: 'Salud digital',
    payments: 'Pagos',
    cryptocurrency: 'Criptomonedas',
    government: 'Gobierno',
    financialInstitutions: 'Instituciones financieras',
    eLearning: 'E-learning',
    higherEducation: 'Educación superior',
    compliance: 'Cumplimiento',
    trustSafety: 'Confianza y seguridad',
    fraudPrevention: 'Prevención del fraude',
    globalExpansion: 'Expansión global',
    blog: 'Blog',
    ebooksReports: 'Libros electrónicos e informes',
    research: 'Investigación',
    webinarsVideos: 'Webinarios y videos',
    identityGlossary: 'Glosario de identidad',
    helpCenter: 'Centro de ayuda',
    identraAcademy: 'Academia de Identra',
    aboutUs: 'Acerca de',
    login: 'Iniciar sesión',
    contactUs: 'Contacto',
    events: 'Eventos',
    security: 'Seguridad',
    documentation: 'Documentación',
    apiReference: 'Referencia de API',
    serviceStatus: 'Estado del servicio',
    websiteTerms: 'Términos de servicio del sitio web',
    privacyPolicy: 'Política de privacidad',
    cookiePolicy: 'Política de cookies',
    doNotSell: 'No vender ni compartir mi información personal',
    dataSubjectRequest: 'Solicitud del titular de datos',
    consumerHealthPrivacy: 'Privacidad de salud del consumidor',
    accessibilityStatement: 'Declaración de accesibilidad del sitio web de Identra',
    slogan: 'Humanizando la identidad en línea',
    pageUnavailableNotice: 'Esta página aún no está disponible. Vuelve a consultarla más tarde.',

    copyright: '© 2026 AwnCorp. Todos los derechos reservados.'
  },
  ja: {
    readyToStart: "Identraについてもっと知りたい方へ",
    readyToStartDesc: "シミュレーションやドキュメントで、Identraをサービスにどう活用できるかをご確認ください。",
    tryDemo: 'デモを試す',
    tryItNow: "ドキュメントを見る",
    platform: 'プラットフォーム',
    verifications: '本人確認',
    riskReports: 'リスクとレポート',
    useCases: 'ユースケース',
    industries: '業界',
    businessGoals: 'ビジネス目標',
    resources: 'リソース',
    company: '会社情報',
    developers: '開発者向け',
    platformOverview: 'プラットフォーム概要',
    dynamicFlow: 'ダイナミックフロー',
    credentialIssuance: 'Credential Issuance',
    interfaceStudio: 'Interface Studio',
    passiveSignals: 'パッシブシグナル',
    caseManagement: 'ケース管理',
    graph: 'リンクグラフ',
    workflows: 'ワークフロー',
    copilot: 'Copilot',
    identraMarketplace: 'Identra マーケットプレイス',
    governmentId: '政府発行ID',
    documentAi: 'ドキュメントAI',
    selfieLiveness: 'セルフィーライブネス',
    selfieRecognition: 'セルフィー認識',
    databaseChecks: 'データベース照合',
    phoneEmail: '電話＆メール認証',
    mobileDriversLicense: 'モバイル運転免許証',
    nfc: 'NFCチップ確認',
    watchlists: 'ウォッチリスト',
    adverseMedia: 'ネガティブニュース・アドバースメディア',
    profileReport: 'プロファイルレポート',
    phoneEmailRisk: '電話＆メールリスク',
    addressLookup: '住所検索',
    socialMediaLookup: 'SNSアカウント検索',
    amlKycCompliance: 'AML/KYCコンプライアンス',
    shareableKyc: '共有可能なKYC',
    kyb: '企業本人確認 (KYB)',
    businessFraudPrevention: 'ビジネス不正防止',
    ageAssurance: '年齢確認',
    candidateVerification: '候補者検証',
    workforceIdv: '従業員本人確認',
    backgroundChecks: 'バックグラウンドチェック',
    reverification: '再検証・再確認',
    manualReview: '手動レビュー',
    fintech: 'フィンテック',
    marketplaces: 'マーケットプレイス',
    digitalHealth: 'デジタルヘルス',
    payments: '決済',
    cryptocurrency: '暗号資産',
    government: '政府機関',
    financialInstitutions: '金融機関',
    eLearning: 'Eラーニング',
    higherEducation: '高等教育',
    compliance: 'コンプライアンス',
    trustSafety: '信頼＆安全性',
    fraudPrevention: '不正防止',
    globalExpansion: 'グローバル展開',
    blog: 'ブログ',
    ebooksReports: 'Eブック＆レポート',
    research: 'リサーチ',
    webinarsVideos: 'ウェビナー＆ビデオ',
    identityGlossary: 'アイデンティティ用語集',
    helpCenter: 'ヘルプセンター',
    identraAcademy: 'Identra アカデミー',
    aboutUs: '会社概要',
    login: 'ログイン',
    contactUs: 'お問い合わせ',
    events: 'イベント',
    security: 'セキュリティ',
    documentation: 'ドキュメント',
    apiReference: 'APIリファレンス',
    serviceStatus: 'サービスステータス',
    websiteTerms: 'Webサイト利用規約',
    privacyPolicy: 'プライバシーポリシー',
    cookiePolicy: 'Cookieポリシー',
    doNotSell: '個人情報を販売または共有しない',
    dataSubjectRequest: 'データ主体リクエスト',
    consumerHealthPrivacy: '消費者健康情報のプライバシー',
    accessibilityStatement: 'Identra Webサイトのアクセシビリティ声明',
    slogan: 'オンライン本人確認に人間らしさを',
    pageUnavailableNotice: 'このページはまだ利用できません。しばらくしてからもう一度ご確認ください。',

    copyright: '© 2026 AwnCorp. 無断転載を禁じます。'
  },
  de: {
    readyToStart: "Möchten Sie Identra näher kennenlernen?",
    readyToStartDesc: "Probieren Sie die Simulationen aus oder lesen Sie die Dokumentation, um Einsatzmöglichkeiten für Ihren Dienst kennenzulernen.",
    tryDemo: 'Demo testen',
    tryItNow: "Dokumentation lesen",
    platform: 'Plattform',
    verifications: 'Verifizierungen',
    riskReports: 'Risiko & Berichte',
    useCases: 'Anwendungsfälle',
    industries: 'Branchen',
    businessGoals: 'Geschäftsziele',
    resources: 'Ressourcen',
    company: 'Unternehmen',
    developers: 'Entwickler',
    platformOverview: 'Plattformübersicht',
    dynamicFlow: 'Dynamischer Flow',
    credentialIssuance: 'Credential Issuance',
    interfaceStudio: 'Interface Studio',
    passiveSignals: 'Passive Signale',
    caseManagement: 'Fallmanagement',
    graph: 'Link-Graph',
    workflows: 'Workflows',
    copilot: 'Copilot',
    identraMarketplace: 'Identra-Marktplatz',
    governmentId: 'Behördlicher Ausweis',
    documentAi: 'Dokumenten-KI',
    selfieLiveness: 'Selfie-Lebendigkeit',
    selfieRecognition: 'Selfie-Erkennung',
    databaseChecks: 'Datenbankprüfungen',
    phoneEmail: 'Telefon & E-Mail',
    mobileDriversLicense: 'Mobiler Führerschein',
    nfc: 'NFC-Prüfung',
    watchlists: 'Watchlists',
    adverseMedia: 'Adverse Medien',
    profileReport: 'Profilbericht',
    phoneEmailRisk: 'Telefon- & E-Mail-Risiko',
    addressLookup: 'Adresssuche',
    socialMediaLookup: 'Social-Media-Suche',
    amlKycCompliance: 'AML/KYC-Konformität',
    shareableKyc: 'Teilbares KYC',
    kyb: 'Know Your Business (KYB)',
    businessFraudPrevention: 'Betrugsprävention für Unternehmen',
    ageAssurance: 'Altersnachweis',
    candidateVerification: 'Kandidatenverifizierung',
    workforceIdv: 'Mitarbeiter-IDV',
    backgroundChecks: 'Hintergrundprüfungen',
    reverification: 'Re-Verifizierung',
    manualReview: 'Manuelle Prüfung',
    fintech: 'Fintech',
    marketplaces: 'Marktplätze',
    digitalHealth: 'Digitale Gesundheit',
    payments: 'Zahlungen',
    cryptocurrency: 'Kryptowährungen',
    government: 'Regierung',
    financialInstitutions: 'Finanzinstitute',
    eLearning: 'E-Learning',
    higherEducation: 'Hochschulbildung',
    compliance: 'Compliance',
    trustSafety: 'Vertrauen & Sicherheit',
    fraudPrevention: 'Betrugsprävention',
    globalExpansion: 'Globale Expansion',
    blog: 'Blog',
    ebooksReports: 'E-Books & Berichte',
    research: 'Forschung',
    webinarsVideos: 'Webinare & Videos',
    identityGlossary: 'Identitäts-Glossar',
    helpCenter: 'Hilfe-Center',
    identraAcademy: 'Identra-Akademie',
    aboutUs: 'Über uns',
    login: 'Anmelden',
    contactUs: 'Kontakt',
    events: 'Events',
    security: 'Sicherheit',
    documentation: 'Dokumentation',
    apiReference: 'API-Referenz',
    serviceStatus: 'Dienststatus',
    websiteTerms: 'Nutzungsbedingungen der Website',
    privacyPolicy: 'Datenschutzrichtlinie',
    cookiePolicy: 'Cookie-Richtlinie',
    doNotSell: 'Meine personenbezogenen Daten nicht verkaufen oder teilen',
    dataSubjectRequest: 'Anfrage der betroffenen Person',
    consumerHealthPrivacy: 'Gesundheitsdatenschutz für Verbraucher',
    accessibilityStatement: 'Erklärung zur Barrierefreiheit der Identra-Website',
    slogan: 'Online-Identität menschlicher machen',
    pageUnavailableNotice: 'Diese Seite ist noch nicht verfügbar. Bitte schauen Sie später wieder vorbei.',

    copyright: '© 2026 AwnCorp. Alle Rechte vorbehalten.'
  },
  vi: {
    readyToStart: "Bạn muốn tìm hiểu thêm về Identra?",
    readyToStartDesc: "Trải nghiệm các tình huống mô phỏng hoặc đọc tài liệu để tìm hiểu cách ứng dụng Identra vào dịch vụ của bạn.",
    tryDemo: 'Trải nghiệm demo',
    tryItNow: "Xem tài liệu",
    platform: 'Nền tảng',
    verifications: 'Xác minh',
    riskReports: 'Rủi ro & Báo cáo',
    useCases: 'Trường hợp sử dụng',
    industries: 'Lĩnh vực',
    businessGoals: 'Mục tiêu kinh doanh',
    resources: 'Tài nguyên',
    company: 'Công ty',
    developers: 'Nhà phát triển',
    platformOverview: 'Tổng quan nền tảng',
    dynamicFlow: 'Dynamic Flow',
    credentialIssuance: 'Credential Issuance',
    interfaceStudio: 'Interface Studio',
    passiveSignals: 'Tín hiệu thụ động',
    caseManagement: 'Quản lý hồ sơ',
    graph: 'Graph',
    workflows: 'Workflows',
    copilot: 'Copilot',
    identraMarketplace: 'Identra Marketplace',
    governmentId: 'Giấy tờ định danh',
    documentAi: 'AI xử lý tài liệu',
    selfieLiveness: 'Kiểm tra người thật qua selfie',
    selfieRecognition: 'Nhận diện selfie',
    databaseChecks: 'Đối chiếu cơ sở dữ liệu',
    phoneEmail: 'Điện thoại và email',
    mobileDriversLicense: 'Bằng lái điện tử',
    nfc: 'NFC',
    watchlists: 'Danh sách cảnh báo',
    adverseMedia: 'Tin tức bất lợi',
    profileReport: 'Báo cáo hồ sơ',
    phoneEmailRisk: 'Rủi ro điện thoại và email',
    addressLookup: 'Tra cứu địa chỉ',
    socialMediaLookup: 'Tra cứu mạng xã hội',
    amlKycCompliance: 'Tuân thủ AML/KYC',
    shareableKyc: 'KYC có thể chia sẻ',
    kyb: 'Xác minh doanh nghiệp (KYB)',
    businessFraudPrevention: 'Chống gian lận doanh nghiệp',
    ageAssurance: 'Đảm bảo độ tuổi',
    candidateVerification: 'Xác minh ứng viên',
    workforceIdv: 'Xác minh nhân sự',
    backgroundChecks: 'Kiểm tra lý lịch',
    reverification: 'Xác minh lại',
    manualReview: 'Duyệt thủ công',
    fintech: 'Fintech',
    marketplaces: 'Marketplace',
    digitalHealth: 'Y tế số',
    payments: 'Thanh toán',
    cryptocurrency: 'Tài sản mã hóa',
    government: 'Khu vực công',
    financialInstitutions: 'Tổ chức tài chính',
    eLearning: 'Học trực tuyến',
    higherEducation: 'Giáo dục đại học',
    compliance: 'Tuân thủ',
    trustSafety: 'Tin cậy và an toàn',
    fraudPrevention: 'Chống gian lận',
    globalExpansion: 'Mở rộng quốc tế',
    blog: 'Blog',
    ebooksReports: 'Ebook và báo cáo',
    research: 'Nghiên cứu',
    webinarsVideos: 'Webinar và video',
    identityGlossary: 'Từ điển định danh',
    helpCenter: 'Trung tâm hỗ trợ',
    identraAcademy: 'Identra Academy',
    aboutUs: 'Về Identra',
    login: 'Đăng nhập',
    contactUs: 'Liên hệ',
    events: 'Sự kiện',
    security: 'Bảo mật',
    documentation: 'Tài liệu kỹ thuật',
    apiReference: 'Tham chiếu API',
    serviceStatus: 'Trạng thái dịch vụ',
    websiteTerms: 'Điều khoản dịch vụ website',
    privacyPolicy: 'Chính sách quyền riêng tư',
    cookiePolicy: 'Chính sách cookie',
    doNotSell: 'Không bán hoặc chia sẻ thông tin cá nhân của tôi',
    dataSubjectRequest: 'Yêu cầu của chủ thể dữ liệu',
    consumerHealthPrivacy: 'Quyền riêng tư sức khỏe người tiêu dùng',
    accessibilityStatement: 'Tuyên bố khả năng truy cập website Identra',
    slogan: 'Trao lại quyền tự chủ dữ liệu cho người dùng',
    pageUnavailableNotice: 'Trang này chưa khả dụng. Vui lòng quay lại sau.',

    copyright: '© 2026 AwnCorp. Bảo lưu mọi quyền.'
  }
};

export const FOOTER_SECTIONS = [
  {
    titleKey: 'platform',
    titleView: 'platform',
    wide: true,
    links: [
      { key: 'platformOverview', view: 'platform' },
      { key: 'interfaceStudio', view: PLATFORM_PRODUCT_VIEWS.interfaceStudio },
      { key: 'dynamicFlow', view: PLATFORM_PRODUCT_VIEWS.dynamicFlow },
      { key: 'credentialIssuance', view: PLATFORM_PRODUCT_VIEWS.credentialIssuance },
      { key: 'workflows', view: PLATFORM_PRODUCT_VIEWS.workflows },
      { key: 'caseManagement', view: PLATFORM_PRODUCT_VIEWS.caseManagement },
      { key: 'copilot', view: PLATFORM_PRODUCT_VIEWS.copilot },
      { key: 'passiveSignals', view: PLATFORM_PRODUCT_VIEWS.passiveSignals },
      { key: 'graph', view: PLATFORM_PRODUCT_VIEWS.graph },
      { key: 'identraMarketplace', view: PLATFORM_PRODUCT_VIEWS.marketplace }
    ]
  },
  {
    titleKey: 'verifications',
    wide: true,
    links: [
      { key: 'governmentId', view: 'government-id' },
      { key: 'documentAi', view: 'document-ai' },
      { key: 'selfieLiveness', view: 'selfie-age-estimation' },
      { key: 'selfieRecognition', view: 'selfie-recognition' },
      { key: 'databaseChecks', view: 'database-checks' },
      { key: 'phoneEmail', view: 'phone-email' },
      { key: 'mobileDriversLicense', view: 'mobile-drivers-license' },
      { key: 'nfc', view: 'nfc' }
    ]
  },
  {
    titleKey: 'riskReports',
    links: [
      { key: 'watchlists', view: 'watchlists' },
      { key: 'adverseMedia', view: 'adverse-media' },
      { key: 'profileReport', view: 'profile-report' },
      { key: 'phoneEmailRisk', view: 'phone-email-risk' },
      { key: 'addressLookup', view: 'address-lookup' },
      { key: 'socialMediaLookup', view: 'social-media-lookup' }
    ]
  },
  {
    titleKey: 'useCases',
    links: [
      { key: 'amlKycCompliance', view: 'compliance' },
      { key: 'shareableKyc', view: 'connect' },
      { key: 'kyb', view: 'kyb' },
      { key: 'businessFraudPrevention', view: 'business-fraud' },
      { key: 'ageAssurance', view: 'age-assurance' },
      { key: 'candidateVerification', view: 'candidate-verification' },
      { key: 'workforceIdv', view: 'workforce-idv' },
      { key: 'backgroundChecks', view: 'background-checks' },
      { key: 'reverification', view: 'reverification' },
      { key: 'manualReview', view: 'manual-review' }
    ]
  },
  {
    titleKey: 'industries',
    links: [
      { key: 'fintech', view: 'fintech' },
      { key: 'marketplaces', view: 'marketplaces' },
      { key: 'digitalHealth', view: 'digital-health' },
      { key: 'payments', view: 'payments' },
      { key: 'cryptocurrency', view: 'cryptocurrency' },
      { key: 'government', view: 'government' },
      { key: 'financialInstitutions', view: 'financial-institutions' },
      { key: 'eLearning', view: 'e-learning' },
      { key: 'higherEducation', view: 'higher-education' }
    ]
  },
  {
    titleKey: 'businessGoals',
    links: [
      { key: 'compliance', view: 'compliance-goal' },
      { key: 'trustSafety', view: 'trust' },
      { key: 'fraudPrevention', view: 'fraud-prevent' },
      { key: 'globalExpansion', view: 'global-expansion' }
    ]
  },
  {
    titleKey: 'resources',
    links: [
      { key: 'blog', view: 'blog' },
      { key: 'ebooksReports', view: 'ebooks' },
      { key: 'research', view: 'research' },
      { key: 'webinarsVideos', view: 'events' },
      { key: 'identityGlossary', view: 'resource-center' },
      { key: 'helpCenter', view: 'docs' },
      { key: 'identraAcademy', view: 'academy' }
    ]
  },
  {
    titleKey: 'company',
    links: [
      { key: 'aboutUs', view: 'about' },
      { key: 'login', view: 'login' },
      { key: 'contactUs', view: 'contact' },
      { key: 'events', view: 'events' },
      { key: 'security', view: 'security' },
    ]
  },
  {
    titleKey: 'developers',
    compact: true,
    links: [
      { key: 'documentation', view: 'docs' },
      { key: 'apiReference', view: 'docs' }
    ]
  }
] as const satisfies readonly {
  titleKey: FooterTextKey;
  titleView?: string;
  wide?: boolean;
  compact?: boolean;
  links: readonly { key: FooterTextKey; view?: string }[];
}[];

export const FOOTER_LEGAL_LINKS = [
  { key: 'privacyPolicy', view: 'privacy-overview' },
  { key: 'doNotSell', view: 'privacy-overview' },
  { key: 'dataSubjectRequest', view: 'privacy-overview' }
] as const satisfies readonly { key: FooterTextKey; view?: string }[];
