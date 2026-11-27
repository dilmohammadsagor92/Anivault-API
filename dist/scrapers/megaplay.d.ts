export interface MegaPlayStream {
    embedUrl: string;
    m3u8: string | null;
    referer?: string;
    subtitles: {
        lang: string;
        url: string;
        default?: boolean;
    }[];
    serverName: string;
    type: 'hls' | 'iframe';
}
/** Fetch the direct MAL/AniList player endpoint and resolve its player page. */
export declare function getMegaPlayStream(malId: number | null | undefined, anilistId: number | null | undefined, episode: number, language: 'sub' | 'dub' | 'raw'): Promise<MegaPlayStream | null>;
//# sourceMappingURL=megaplay.d.ts.map