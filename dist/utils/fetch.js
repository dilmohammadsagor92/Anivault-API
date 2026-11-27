"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.anilistClient = void 0;
exports.attachProxyFallback = attachProxyFallback;
exports.makeClient = makeClient;
exports.makeAjaxClient = makeAjaxClient;
const axios_1 = __importDefault(require("axios"));
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
// Some hosts (this VM) can only reach the internet through an egress proxy
// named by the standard *_proxy env vars. Axios ignores those vars by
// default, so wire them in explicitly when present. On normal hosts
// (Vercel/Render/Railway) the vars are unset and requests go direct.
function envProxy() {
    const raw = process.env.https_proxy || process.env.HTTPS_PROXY || process.env.http_proxy || process.env.HTTP_PROXY || '';
    if (!raw)
        return undefined;
    try {
        const u = new URL(raw);
        return {
            protocol: u.protocol.replace(':', ''),
            host: u.hostname,
            port: parseInt(u.port || '3128', 10),
            ...(u.username
                ? { auth: { username: decodeURIComponent(u.username), password: decodeURIComponent(u.password) } }
                : {}),
        };
    }
    catch {
        return undefined;
    }
}
const ENV_PROXY = envProxy();
// Per-host reality on proxied egress: some upstreams die through the proxy
// (socket hang up) but work direct, others only work through the proxy.
// Retry a network-level failure once on the opposite path before giving up.
function attachProxyFallback(instance) {
    if (!ENV_PROXY)
        return;
    instance.interceptors.response.use(undefined, async (error) => {
        const cfg = error?.config;
        if (!cfg || cfg.__proxyRetried || error?.response)
            throw error;
        cfg.__proxyRetried = true;
        cfg.proxy = cfg.proxy ? false : ENV_PROXY;
        return instance.request(cfg);
    });
}
attachProxyFallback(axios_1.default);
const FLARESOLVERR_URL = process.env.FLARESOLVERR_URL || '';
// Cache CF clearance cookies per domain for 25 minutes
const cfCache = new Map();
async function getCfClearance(baseURL) {
    if (!FLARESOLVERR_URL)
        return null;
    let domain;
    try {
        domain = new URL(baseURL).hostname;
    }
    catch {
        return null;
    }
    // Return cached cookies if still valid
    const cached = cfCache.get(domain);
    if (cached && cached.expiresAt > Date.now()) {
        console.log(`[FlareSolverr] Using cached cookies for ${domain} (expires in ${Math.round((cached.expiresAt - Date.now()) / 1000)}s)`);
        return { cookies: cached.cookies, userAgent: cached.userAgent };
    }
    console.log(`[FlareSolverr] Solving challenge for ${domain}...`);
    try {
        const res = await axios_1.default.post(`${FLARESOLVERR_URL}/v1`, {
            cmd: 'request.get',
            url: baseURL,
            maxTimeout: 60000,
        }, { timeout: 70000 });
        const solution = res.data?.solution;
        if (!solution)
            return null;
        const cookies = solution.cookies
            .map((c) => `${c.name}=${c.value}`)
            .join('; ');
        const result = { cookies, userAgent: solution.userAgent };
        // Cache for 25 minutes
        cfCache.set(domain, { ...result, expiresAt: Date.now() + 25 * 60 * 1000 });
        console.log(`[FlareSolverr] ✅ Cookies cached for ${domain} for 25 minutes`);
        return result;
    }
    catch (e) {
        console.error('[FlareSolverr] failed:', e.message);
        return null;
    }
}
// Creates an axios instance that injects CF clearance cookies.
// CF clearance is fetched ONCE per domain and cached — subsequent requests
// reuse the cached cookies without calling FlareSolverr again.
//
// `useFlareSolverr` is opt-in (defaults to false). Only pass `true` for sites
// that are actually behind Cloudflare's bot challenge. Sites
// that don't need it (e.g. AnimeHeaven) should NOT set this — otherwise every
// request pays the cost of a slow/cold FlareSolverr round trip for no reason.
function makeClient(baseURL, referer, useFlareSolverr = false, extra) {
    const instance = axios_1.default.create({
        baseURL,
        timeout: 45000,
        headers: {
            'User-Agent': UA,
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
            'Referer': referer,
            'Origin': new URL(referer).origin,
            'X-Requested-With': 'XMLHttpRequest',
            ...extra,
        },
    });
    attachProxyFallback(instance);
    if (useFlareSolverr) {
        // Inject CF clearance before every request — uses baseURL (not per-path URL)
        // so the domain cache key is always consistent
        instance.interceptors.request.use(async (config) => {
            const cf = await getCfClearance(baseURL);
            if (cf) {
                config.headers['Cookie'] = cf.cookies;
                config.headers['User-Agent'] = cf.userAgent;
            }
            return config;
        });
    }
    return instance;
}
function makeAjaxClient(baseURL, referer, useFlareSolverr = false, extra) {
    return makeClient(baseURL, referer, useFlareSolverr, {
        'Accept': 'application/json, text/javascript, */*; q=0.01',
        ...extra,
    });
}
exports.anilistClient = axios_1.default.create({
    baseURL: 'https://graphql.anilist.co',
    timeout: 45000,
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Origin': 'https://anilist.co',
        'Referer': 'https://anilist.co/',
    },
});
//# sourceMappingURL=fetch.js.map