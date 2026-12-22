export const LANGUAGES = [
  ['en', 'English'], ['fr', 'Français'], ['es', 'Español'], ['pt', 'Português'],
  ['ar', 'العربية'], ['zh', '中文'], ['de', 'Deutsch'], ['sw', 'Kiswahili'],
  ['ja', '日本語'], ['ru', 'Русский']
];

// Local strings used by the language selector and the new chat access screen.
const messages = {
  en: { chatEyebrow:'PAL MESSENGER FOR ANDROID', chatTitle:'Continue your conversations in the app.', chatBody:'The web version does not provide chat access. Use Pal Messenger on your Android device for the complete messaging experience.', download:'Download Pal Messenger', open:'I already have the app — Open it', fallback:'If the app is not installed, the open button will redirect you to the download.', language:'Language' },
  fr: { chatEyebrow:'PAL MESSENGER POUR ANDROID', chatTitle:'Poursuis tes conversations dans l’application.', chatBody:'La version web ne donne pas accès aux discussions. Utilise Pal Messenger sur Android pour profiter de toute la messagerie.', download:'Télécharger Pal Messenger', open:'J’ai déjà l’application — Ouvrir', fallback:'Si l’application n’est pas installée, le bouton Ouvrir te redirigera vers le téléchargement.', language:'Langue' },
  es: { chatEyebrow:'PAL MESSENGER PARA ANDROID', chatTitle:'Continúa tus conversaciones en la aplicación.', chatBody:'La versión web no permite acceder a los chats. Usa Pal Messenger en Android para disfrutar de todas las funciones de mensajería.', download:'Descargar Pal Messenger', open:'Ya tengo la aplicación — Abrir', fallback:'Si la aplicación no está instalada, el botón Abrir te llevará a la descarga.', language:'Idioma' },
  pt: { chatEyebrow:'PAL MESSENGER PARA ANDROID', chatTitle:'Continua as tuas conversas na aplicação.', chatBody:'A versão web não permite aceder às conversas. Usa o Pal Messenger no Android para ter a experiência completa de mensagens.', download:'Descarregar Pal Messenger', open:'Já tenho a aplicação — Abrir', fallback:'Se a aplicação não estiver instalada, o botão Abrir encaminha-te para a transferência.', language:'Idioma' },
  ar: { chatEyebrow:'PAL MESSENGER لنظام أندرويد', chatTitle:'تابع محادثاتك داخل التطبيق.', chatBody:'لا يتيح إصدار الويب الوصول إلى الدردشة. استخدم Pal Messenger على جهاز Android للاستفادة من تجربة المراسلة الكاملة.', download:'تنزيل Pal Messenger', open:'لدي التطبيق بالفعل — افتحه', fallback:'إذا لم يكن التطبيق مثبتًا، فسيتم توجيهك إلى التنزيل.', language:'اللغة' },
  zh: { chatEyebrow:'适用于 Android 的 PAL MESSENGER', chatTitle:'在应用中继续你的对话。', chatBody:'网页版暂不提供聊天功能。请在 Android 设备上使用 Pal Messenger，体验完整的消息功能。', download:'下载 Pal Messenger', open:'我已经安装 — 打开应用', fallback:'如果尚未安装应用，打开按钮会将你带到下载页面。', language:'语言' },
  de: { chatEyebrow:'PAL MESSENGER FÜR ANDROID', chatTitle:'Setze deine Unterhaltungen in der App fort.', chatBody:'Die Webversion bietet keinen Chat-Zugriff. Nutze Pal Messenger auf deinem Android-Gerät für den vollständigen Nachrichtenumfang.', download:'Pal Messenger herunterladen', open:'Ich habe die App bereits — Öffnen', fallback:'Wenn die App nicht installiert ist, führt die Öffnen-Schaltfläche zum Download.', language:'Sprache' },
  sw: { chatEyebrow:'PAL MESSENGER KWA ANDROID', chatTitle:'Endelea na mazungumzo yako kwenye programu.', chatBody:'Toleo la wavuti halitoi ufikiaji wa gumzo. Tumia Pal Messenger kwenye kifaa chako cha Android kupata huduma kamili ya ujumbe.', download:'Pakua Pal Messenger', open:'Tayari nina programu — Fungua', fallback:'Ikiwa programu haijasakinishwa, kitufe cha kufungua kitakupeleka kwenye ukurasa wa kupakua.', language:'Lugha' },
  ja: { chatEyebrow:'Android 版 PAL MESSENGER', chatTitle:'アプリで会話を続けましょう。', chatBody:'ウェブ版ではチャットを利用できません。Android 端末で Pal Messenger を使うと、すべてのメッセージ機能を利用できます。', download:'Pal Messenger をダウンロード', open:'アプリをインストール済み — 開く', fallback:'アプリがインストールされていない場合、開くボタンからダウンロードページに移動します。', language:'言語' },
  ru: { chatEyebrow:'PAL MESSENGER ДЛЯ ANDROID', chatTitle:'Продолжайте общение в приложении.', chatBody:'Веб-версия не поддерживает чаты. Используйте Pal Messenger на Android, чтобы получить полный доступ к сообщениям.', download:'Скачать Pal Messenger', open:'Приложение уже установлено — Открыть', fallback:'Если приложение не установлено, кнопка открытия перенаправит вас на страницу загрузки.', language:'Язык' }
};

export function getLanguage() {
  const saved = localStorage.getItem('pal-web-language');
  return messages[saved] ? saved : 'en';
}
export function setLanguage(language) {
  const next = messages[language] ? language : 'en';
  localStorage.setItem('pal-web-language', next);
  return next;
}
export function t(key, language = getLanguage()) {
  return messages[language]?.[key] || messages.en[key] || key;
}
