/** Public step-by-step BYOK guide (hosted on production site; update via sync:public-guides + deploy:prod). */
export const GET_GEMINI_API_KEY_GUIDE_URL =
  'https://www.airesearchdog.net/extension/get-gemini-api-key#google';

/** Same as {@link GET_GEMINI_API_KEY_GUIDE_URL} (Options / side panel guide link). */
export const GET_GEMINI_API_KEY_GUIDE_EXTENSION_URL = GET_GEMINI_API_KEY_GUIDE_URL;

/** Top-level documentation index (all extension guides). */
export const EXTENSION_DOCS_HOME_URL =
  'https://www.airesearchdog.net/extension/guides.html';

/** Install from Chrome Web Store (public guide). */
export const INSTALL_CHROME_EXTENSION_GUIDE_URL =
  'https://www.airesearchdog.net/extension/install-chrome-extension';

/** Published listing ID (Chrome Web Store developer dashboard / chrome://extensions on store install). */
/** Public Web Store install ID (chrome://extensions on a store install; not the devconsole URL segment). */
export const CHROME_WEB_STORE_EXTENSION_ID = 'bbifcdiehelhdppkgahfilbikebgodme';

/** Chrome Web Store listing (invite email primary install link). */
export const CHROME_WEB_STORE_EXTENSION_URL = `https://chromewebstore.google.com/detail/${CHROME_WEB_STORE_EXTENSION_ID}`;

/** Sideload / get-latest ZIP (public guide); hash scrolls to the download link. */
export const GET_LATEST_EXTENSION_GUIDE_URL =
  'https://www.airesearchdog.net/extension/get-latest-extension#download';

/** Unpacked / developer install (public guide; not for Web Store users). */
export const INSTALL_CHROME_EXTENSION_DEVELOPER_GUIDE_URL =
  'https://www.airesearchdog.net/extension/install-chrome-extension-developer';

/** Extension privacy policy (Chrome Web Store / Options). */
export const EXTENSION_PRIVACY_POLICY_URL =
  'https://www.airesearchdog.net/extension/privacy';

/** Extension terms of use (Chrome Web Store / Options). */
export const EXTENSION_TERMS_URL = 'https://www.airesearchdog.net/extension/terms';

/** Extension contact (info@, help@, admin@). */
export const EXTENSION_CONTACT_URL = 'https://www.airesearchdog.net/extension/contact';

/** Side-panel workflow (public guide; not linked from side panel header). */
export const EXTENSION_HOW_TO_MODERATE_URL =
  'https://www.airesearchdog.net/extension/how-to-moderate-user-posts';

/** Invite email / Options preview — scroll to “Before you moderate” on the workflow guide. */
export const EXTENSION_HOW_TO_MODERATE_INVITE_URL =
  `${EXTENSION_HOW_TO_MODERATE_URL}#before-you-moderate`;

/** Pictorial moderation walkthrough (screenshots). */
export const EXTENSION_VISUAL_MODERATION_STEP_BY_STEP_URL =
  'https://www.airesearchdog.net/extension/visual-moderation-step-by-step';

/** Nextdoor policy guidelines reference (PDF; Options guide pill). */
export const EXTENSION_POLICY_COMPLIANCE_MATRIX_PDF_URL =
  'https://www.airesearchdog.net/extension/downloads/Nextdoor_Policy_Compliance_Matrix-v5.pdf';

/** Hover text for the policy matrix PDF pill (Options). */
export const EXTENSION_POLICY_COMPLIANCE_MATRIX_PDF_TOOLTIP =
  'Opens Nextdoor Policy Compliance Matrix v5 (PDF): printable structured guidelines for moderation decisions.';
