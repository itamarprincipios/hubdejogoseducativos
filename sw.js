// ============================================================
// GLOBAL SERVICE WORKER — sw.js
// Cacheia todos os jogos do Hub para uso offline.
// ============================================================

const CACHE_NAME = "hub-jogos-v23";
const VOSK_CACHE = "vosk-model-v1";
const IMAGE_CACHE = "hub-images-v1";

const STATIC_ASSETS = [
    "./",
    "./index.html",
    "./hub.css?v=22",
    
    // Jogo de Leitura
    "./jogo-leitura/",
    "./jogo-leitura/index.html",
    "./jogo-leitura/estilo.css?v=19",
    "./jogo-leitura/dados.js?v=19",
    "./jogo-leitura/leitura.js?v=19",
    "./jogo-leitura/jogo.js?v=19",
    "./jogo-leitura/vosk/rivais.js?v=19",
    "./jogo-leitura/vosk/ouvido-vosk.js?v=19",
    
    // Jogo de Associação
    "./jogo-associacao/",
    "./jogo-associacao/index.html",
    "./jogo-associacao/base.css?v=23",
    "./jogo-associacao/associacao.css?v=23",
    "./jogo-associacao/palavras.js?v=23",
    "./jogo-associacao/jogo.js?v=23",
    
    // Outros jogos
    "./jogo-calculo/",
    "./jogo-calculo/index.html",
    "./jogo-calculo/base.css?v=20",
    "./jogo-calculo/calculo.css?v=20",
    "./jogo-calculo/contas.js?v=20",
    "./jogo-calculo/jogo.js?v=20",
    "./jogo-quiz/index.html",
    "./jogo-balao/index.html",
    
    // Assets Comuns
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => cache.addAll(STATIC_ASSETS))
    );
    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys.filter(k => k !== CACHE_NAME && k !== VOSK_CACHE && k !== IMAGE_CACHE)
                    .map(k => caches.delete(k))
            )
        )
    );
    self.clients.claim();
});

self.addEventListener("fetch", (event) => {
    const url = event.request.url;

    // Imagens (Locais e Externas) → Cache-First
    if (url.includes(".png") || url.includes(".webp") || url.includes(".jpg") || url.includes("unsplash.com")) {
        event.respondWith(
            caches.open(IMAGE_CACHE).then(async cache => {
                const cached = await cache.match(event.request);
                if (cached) return cached;
                try {
                    const response = await fetch(event.request);
                    if (response.ok) cache.put(event.request, response.clone());
                    return response;
                } catch (e) {
                    return cached;
                }
            })
        );
        return;
    }

    // Modelo e biblioteca Vosk (grandes, não mudam) → Cache-First
    if (url.endsWith("/vosk/modelo-pt.tar.gz") || url.endsWith("/vosk/vosk.js")) {
        event.respondWith(
            caches.open(VOSK_CACHE).then(async cache => {
                const cached = await cache.match(event.request);
                if (cached) return cached;
                const response = await fetch(event.request);
                if (response.ok) cache.put(event.request, response.clone());
                return response;
            })
        );
        return;
    }

    // Estratégia Network-First para o resto
    event.respondWith(
        fetch(event.request).catch(() => caches.match(event.request))
    );
});
