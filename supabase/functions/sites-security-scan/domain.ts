/** True when the host is the checked domain itself or one of its subdomains (such as www). */
export const withinDomain = (host: string, domain: string) => {
  const h = host.toLowerCase().replace(/\.$/, ""), d = domain.toLowerCase().replace(/\.$/, "");
  return h === d || h.endsWith(`.${d}`);
};
