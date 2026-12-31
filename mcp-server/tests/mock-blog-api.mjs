// Synthetic only, no real network calls or credentials.
globalThis.fetch = async (url, opts) => {
  const pathname = new URL(url).pathname;
  if (opts.redirect !== 'error' || !opts.signal) throw Error('Unsafe fetch options');
  if (pathname === '/api/auth/login') {
    const body = JSON.parse(opts.body);
    if (opts.headers.Cookie) throw Error('Previous cookie present on account switch');
    if (body.email === 'admin@example.com') {
      return new Response(JSON.stringify({success:true,user:{id:'demo',email:body.email,role:'admin',isAdmin:true}}),{headers:{'Set-Cookie':'modernblog_session=synthetic; HttpOnly; Secure'}});
    }
    return new Response(JSON.stringify({error:'invalid login'}),{status:401});
  }
  if(pathname==='/api/auth/logout') throw Error('Synthetic logout network failure');
  throw Error('Unexpected synthetic route');
};
