// A `_redirects` rule is not documented to keep the query string.
export default {
  fetch(request) {
    const { pathname, search } = new URL(request.url);
    if (pathname !== '/') return new Response('Not Found', { status: 404 });
    return new Response(null, {
      status: 308,
      headers: { Location: `/base/${search}` },
    });
  },
};
