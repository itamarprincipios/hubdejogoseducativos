// ============================================================
// GLOBAL SERVICE WORKER — sw.js
// Cacheia todos os jogos do Hub para uso offline.
// ============================================================

const CACHE_NAME = "hub-jogos-v38";
const VOSK_CACHE = "vosk-model-v1";
const IMAGE_CACHE = "hub-images-v1";

const STATIC_ASSETS = [
    "./",
    "./index.html",
    "./jogos.html",
    "./aluno.html",
    "./professor.html",
    "./conta.js?v=27",
    "./progresso.js?v=35",
    "./professor.js?v=27",
    "./hub.css?v=38",
    
    // Jogo de Leitura
    "./jogo-leitura/",
    "./jogo-leitura/index.html",
    "./jogo-leitura/estilo.css?v=30",
    "./jogo-leitura/dados.js?v=34",
    "./jogo-leitura/leitura.js?v=33",
    "./jogo-leitura/jogo.js?v=34",
    "./jogo-leitura/vosk/rivais.js?v=34",
    "./jogo-leitura/vosk/ouvido-vosk.js?v=33",
    
    // Jogo de Associação
    "./jogo-associacao/",
    "./jogo-associacao/index.html",
    "./jogo-associacao/base.css?v=24",
    "./jogo-associacao/associacao.css?v=34",
    "./jogo-associacao/palavras.js?v=24",
    "./jogo-associacao/jogo.js?v=34",
    
    // Outros jogos
    "./jogo-calculo/",
    "./jogo-calculo/index.html",
    "./jogo-calculo/base.css?v=25",
    "./jogo-calculo/calculo.css?v=32",
    "./jogo-calculo/contas.js?v=32",
    "./jogo-calculo/jogo.js?v=32",
    
    "./jogo-colorir/",
    "./jogo-colorir/colorir.css?v=28",
    "./jogo-colorir/desenhos.js?v=28",
    "./jogo-colorir/jogo.js?v=29",
    
    "./jogo-encaixe/",
    "./jogo-encaixe/encaixe.css?v=36",
    "./jogo-encaixe/estados.js?v=29",
    "./jogo-encaixe/jogo.js?v=36",
    
    // Viagem pelo Mapa
    "./jogo-geografia/",
    "./jogo-geografia/base.css?v=35",
    "./jogo-geografia/geografia.css?v=35",
    "./jogo-geografia/mapas.js?v=35",
    "./jogo-geografia/perguntas.js?v=35",
    "./jogo-geografia/jogo.js?v=36",
    
    // Jogo da Forca
    "./jogo-forca/",
    "./jogo-forca/base.css?v=36",
    "./jogo-forca/forca.css?v=36",
    "./jogo-forca/palavras.js?v=36",
    "./jogo-forca/jogo.js?v=36",
    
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
    if (url.includes("/api.php")) return; // cadastro: sempre direto no servidor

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
        fetch(event.request).catch(() => caches.match(event.request, { ignoreSearch: event.request.mode === "navigate" }))
    );
});
