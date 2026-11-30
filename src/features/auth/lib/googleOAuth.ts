export function startGoogleOAuth(apiBaseUrl: string): void {
  let authorizationUrl: URL;
  try {
    const base = new URL(apiBaseUrl, window.location.origin);
    if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash) {
      throw new Error();
    }
    base.pathname = `${base.pathname.replace(/\/+$/, '')}/oauth2/authorization/google`;
    authorizationUrl = base;
  } catch {
    throw new Error('Địa chỉ kết nối ViGo chưa hợp lệ. Vui lòng liên hệ hỗ trợ.');
  }

  window.location.assign(authorizationUrl.href);
}
