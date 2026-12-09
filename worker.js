export default {
  async fetch(request, env) {
    const cacheName = 'rajendra-properties-v1';
    const staticAssets = [
      '/',
      '/index.html',
      '/manifest.json',
      '/robots.txt',
      '/sitemap.xml',
    ];

    // Handle static assets with cache-first strategy
    const url = new URL(request.url);
    
    // Skip non-GET requests
    if (request.method !== 'GET') {
      return env.ASSETS.fetch(request);
    }

    // Check if it's a static asset
    const isStaticAsset = url.pathname.startsWith('/images/') || 
                          url.pathname.endsWith('.css') || 
                          url.pathname.endsWith('.js') ||
                          url.pathname.endsWith('.webp') ||
                          url.pathname.endsWith('.jpg') ||
                          url.pathname.endsWith('.png');

    if (isStaticAsset) {
      const cache = caches.open(cacheName);
      const cachedResponse = await (await cache).match(request);
      
      if (cachedResponse) {
        return cachedResponse;
      }

      const response = await env.ASSETS.fetch(request);
      if (response.ok) {
        (await cache).put(request, response.clone());
      }
      return response;
    }

    // For HTML pages, use network-first with offline fallback
    try {
      const response = await env.ASSETS.fetch(request);
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
      return response;
    } catch (error) {
      const cache = await caches.open(cacheName);
      const cachedResponse = await cache.match(request);
      if (cachedResponse) {
        return cachedResponse;
      }
      
      // Return offline page for navigation requests
      if (request.mode === 'navigate') {
        const offlineResponse = await cache.match('/index.html');
        if (offlineResponse) {
          return new Response(offlineResponse.body, {
            status: 200,
            headers: { 'Content-Type': 'text/html' }
          });
        }
      }
      
      return new Response('Offline', { status: 503 });
    }
  }
};