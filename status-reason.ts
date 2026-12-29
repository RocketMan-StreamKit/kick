/** Localized string used in `status.Update({ message })`. */
export type StatusReason = { en: string; ru: string; uk: string };

/**
 * Localized status-bar reasons for the Kick addon (hover of the status icon).
 * Must never contain tokens, secrets or stack traces.
 */
export const STATUS_REASONS = {
  /** No saved authorization. */
  notAuthorized: {
    en: 'Not authorized. Log in in the addon settings',
    ru: 'Не авторизован. Войдите в настройках аддона',
    uk: 'Не авторизовано. Увійдіть у налаштуваннях аддона',
  },
  /** Token expired or revoked, or required permissions are missing. */
  authExpired: {
    en: 'Kick authorization expired. Log in again in the addon settings',
    ru: 'Авторизация Kick слетела. Войдите заново в настройках аддона',
    uk: 'Авторизація Kick злетіла. Увійдіть знову в налаштуваннях аддона',
  },
  /** Tracking could not be started. */
  startFailed: {
    en: 'Could not connect to Kick. Check your network and try again',
    ru: 'Не удалось подключиться к Kick. Проверьте сеть и повторите',
    uk: 'Не вдалося підключитися до Kick. Перевірте мережу та повторіть',
  },
} satisfies Record<string, StatusReason>;
