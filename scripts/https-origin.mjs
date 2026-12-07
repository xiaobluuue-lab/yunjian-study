export function httpsOrigin(value, name) {
  const url = URL.canParse(value ?? "") ? new URL(value) : null;
  if (url?.protocol !== "https:" || url.href !== url.origin + "/") {
    throw new Error(name + " 必须是 HTTPS 站点地址，只包含域名和可选端口。");
  }
  return url.origin;
}
