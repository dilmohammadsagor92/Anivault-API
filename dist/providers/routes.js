"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zokoanime_1 = require("./zokoanime");
const mapper_1 = require("../utils/mapper");
const routes_1 = require("../routes");
const router = (0, express_1.Router)();
function safeError(error) {
    return error?.response?.status
        ? 'Upstream returned HTTP ' + error.response.status
        : error?.message || 'Provider request failed';
}
async function resolveZokoMalId(req) {
    const malId = String(req.query.malId || '');
    if (/^\d+$/.test(malId))
        return malId;
    const anilistId = Number(req.query.anilistId);
    if (!Number.isSafeInteger(anilistId) || anilistId < 1)
        return null;
    const ids = await (0, mapper_1.getSiteIds)(anilistId);
    return ids?.malId ? String(ids.malId) : null;
}
router.get('/zokoanime/servers', async (req, res) => {
    try {
        const malId = await resolveZokoMalId(req);
        const episode = Number(req.query.ep);
        if (!malId)
            return res.status(400).json({ error: 'Provide a valid ?malId= or a resolvable ?anilistId=' });
        if (!Number.isSafeInteger(episode) || episode < 1) {
            return res.status(400).json({ error: 'Required query param: ?ep={episodeNumber}' });
        }
        const servers = (0, zokoanime_1.getZokoAnimeServers)(malId, episode);
        return res.json({ source: 'zokoanime', malId: Number(malId), episode, count: servers.length, servers });
    }
    catch (error) {
        return res.status(502).json({ error: safeError(error) });
    }
});
router.get('/zokoanime/watch', async (req, res) => {
    const sourceId = String(req.query.serverId || '');
    if (!sourceId)
        return res.status(400).json({ error: 'Missing ?serverId=' });
    try {
        const stream = await (0, zokoanime_1.getZokoAnimeStream)(sourceId);
        if (!stream)
            return res.status(400).json({ error: 'Invalid ZokoAnime server ID' });
        const [malId, episode, type] = sourceId.split('::');
        return res.json({
            source: 'zokoanime',
            malId: Number(malId),
            episode: Number(episode),
            type,
            ...stream,
            // The shared HLS proxy rewrites every nested playlist/segment URI and
            // forwards ZokoAnime's required Referer and Origin headers.
            hlsProxyUrl: (0, routes_1.proxiedHlsUrl)(req, stream.m3u8, stream.embedUrl),
            subtitles: stream.subtitles.map((track) => ({
                ...track,
                url: (0, routes_1.proxiedSubtitleUrl)(req, track.src, stream.embedUrl),
            })),
            iframeOnly: false,
        });
    }
    catch (error) {
        return res.status(502).json({ source: 'zokoanime', error: safeError(error) });
    }
});
exports.default = router;
//# sourceMappingURL=routes.js.map