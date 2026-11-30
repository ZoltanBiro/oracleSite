/** Create mount-relative links for embedded and standalone publication modes. */
function createNztPath(baseUrl = '') {
  const prefix = baseUrl.replace(/\/$/, '');
  return function nztPath(relative = '/') {
    const suffix = relative.startsWith('/') ? relative : `/${relative}`;
    return prefix + suffix;
  };
}

module.exports = { createNztPath };
