import { KickApi } from './api';
import {
  buildAuthServerSelectOptions,
  DEFAULT_API_SERVER,
  REQUIRED_SCOPES,
  resolveApiServerUrl,
  SCOPES,
} from './constants';
import { logoutButtonLabel } from './i18n';
import { mergeKickParams } from './params';
import { STATUS_REASONS } from './status-reason';
import { startKickTracking, stopKickTracking } from './tracking';

const OPTIONAL_SCOPES = SCOPES.filter(
  scope => !REQUIRED_SCOPES.includes(scope as (typeof REQUIRED_SCOPES)[number])
);

const resolveKickUsername = (user: Awaited<ReturnType<typeof KickApi.GetMe>>) =>
  user?.username?.trim() || user?.name?.trim() || '';

/** True after a failed authorization, so the follow-up config regeneration keeps the error reason. */
let keepAuthErrorStatus = false;

const clearKickAuth = () => {
  stopKickTracking({ keepStatus: true });
  status.Update({ current: 'error', message: STATUS_REASONS.authExpired });
  keepAuthErrorStatus = true;
  return mergeKickParams({
    access_token: '',
    refresh_token: '',
    token_expires_at: 0,
    pkce_verifier: '',
    oauth_state: '',
    kick_username: '',
  }).then(() => {
    KickApi.accessToken = null;
    KickApi.refreshToken = null;
    KickApi.grantedScopes.clear();
    RegenerateConfig();
  });
};

const buildConfigFields = (
  access_token: string,
  kick_username: string
): Parameters<typeof GenerateConfig>[0] => {
  const fields: Parameters<typeof GenerateConfig>[0] = [];

  if (isDeveloperMode) {
    fields.push({
      key: 'api_server',
      type: 'select',
      default: DEFAULT_API_SERVER,
      options: buildAuthServerSelectOptions(isDeveloperMode),
      editor: {
        label: {
          en: 'API Server',
          ru: 'API сервер',
          uk: 'API сервер',
        },
        description: {
          en: 'Auth server URL (domain + port)',
          ru: 'URL сервера авторизации (домен + порт)',
          uk: 'URL сервера авторизації (домен + порт)',
        },
      },
    });
  }

  fields.push(
    {
      key: 'access_token',
      type: 'text',
      default: '',
    },
    {
      key: 'refresh_token',
      type: 'text',
      default: '',
    },
    {
      key: 'token_expires_at',
      type: 'number',
      default: 0,
    },
    {
      key: 'pkce_verifier',
      type: 'text',
      default: '',
    },
    {
      key: 'oauth_state',
      type: 'text',
      default: '',
    }
  );

  if (access_token) {
    fields.push({
      type: 'button',
      key: 'logout',
      event: 'kickLogout',
      editor: { label: logoutButtonLabel(kick_username) },
    });
  } else {
    fields.push({
      type: 'button',
      key: 'login',
      event: 'kickLogin',
      editor: {
        label: {
          en: 'Login via Kick',
          ru: 'Войти через Kick',
          uk: 'Увійти через Kick',
        },
      },
    });
  }

  return fields;
};

export const RegenerateConfig = () => {
  api.config.getParams().then(params => {
    const access_token = params.access_token || '';
    const refresh_token = params.refresh_token || '';
    const api_server = resolveApiServerUrl(params.api_server);
    const token_expires_at =
      typeof params.token_expires_at === 'number' ? params.token_expires_at : 0;
    const kick_username =
      typeof params.kick_username === 'string'
        ? params.kick_username.trim()
        : '';

    KickApi.setApiServer(api_server);
    KickApi.accessToken = access_token || null;
    KickApi.refreshToken = refresh_token || null;

    if (KickApi.accessToken) {
      KickApi.ensureAccessToken(token_expires_at).then(async ok => {
        if (!ok) {
          await clearKickAuth();
          return;
        }

        const scopesOk = await KickApi.validateTokenScopes(
          REQUIRED_SCOPES,
          OPTIONAL_SCOPES
        );
        if (!scopesOk) {
          await clearKickAuth();
          return;
        }

        const user = await KickApi.GetMe();
        if (!user) {
          await clearKickAuth();
          return;
        }

        const resolvedUsername = resolveKickUsername(user);
        if (resolvedUsername && resolvedUsername !== kick_username) {
          await mergeKickParams({ kick_username: resolvedUsername });
          GenerateConfig(buildConfigFields(access_token, resolvedUsername));
        }

        startKickTracking(user);
      });
    } else {
      stopKickTracking({ keepStatus: true });
      if (!keepAuthErrorStatus) {
        status.Update({
          current: 'offline',
          message: STATUS_REASONS.notAuthorized,
        });
      }
      keepAuthErrorStatus = false;
    }

    GenerateConfig(buildConfigFields(access_token, kick_username));
  });
};
