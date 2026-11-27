export interface ZokoAnimeServer {
    name: string;
    sourceId: string;
    type: 'sub' | 'dub';
}
export interface ZokoAnimeSubtitle {
    lang: string;
    label: string;
    default: boolean;
    src: string;
}
export interface ZokoAnimeStream {
    embedUrl: string;
    m3u8: string;
    subtitles: ZokoAnimeSubtitle[];
    downloadUrl: string | null;
    videoId: number | null;
    skip: {
        intro: unknown;
        outro: unknown;
    } | null;
    playbackMode: 'hls';
    serverName: 'ZokoAnime';
}
export declare function getZokoAnimeServers(malId: string, episode: number): ZokoAnimeServer[];
export declare function getZokoAnimeStream(sourceId: string): Promise<ZokoAnimeStream | null>;
//# sourceMappingURL=zokoanime.d.ts.map