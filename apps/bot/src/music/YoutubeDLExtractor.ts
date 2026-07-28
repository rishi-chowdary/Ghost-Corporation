import { BaseExtractor, ExtractorInfo, ExtractorSearchContext, SearchQueryType, Track } from "discord-player";
import youtubedl from "youtube-dl-exec";
import { Readable } from "stream";
import { logger } from "@ghost-corp/shared";

export class YoutubeDLExtractor extends BaseExtractor {
  static identifier = "com.ghost-corp.youtubedl" as const;

  async validate(query: string, _type?: SearchQueryType | null): Promise<boolean> {
    return typeof query === "string" && query.trim().length > 0;
  }

  async handle(query: string, context: ExtractorSearchContext): Promise<ExtractorInfo> {
    try {
      const isUrl = query.startsWith("http://") || query.startsWith("https://");
      const target = isUrl ? query : `ytsearch1:${query}`;

      const output = await youtubedl(target, {
        dumpSingleJson: true,
        noWarnings: true,
        noCheckCertificates: true,

        preferFreeFormats: true,
        youtubeSkipDashManifest: true,
      });

      const info = (output as any).entries ? (output as any).entries[0] : output;
      if (!info) return this.createResponse(null, []);

      const track = new Track(this.context.player, {
        title: info.title,
        description: info.description || "",
        author: info.uploader || info.artist || "YouTube",
        url: info.webpage_url || query,
        thumbnail: info.thumbnail || "",
        duration: info.duration_string || "0:00",
        views: info.view_count || 0,
        requestedBy: context.requestedBy,
        source: "youtube",
      });

      track.extractor = this;

      return this.createResponse(null, [track]);
    } catch (err) {
      logger.error({ err, query }, "YoutubeDLExtractor search error");
      return this.createResponse(null, []);
    }
  }

  async stream(info: Track): Promise<Readable> {
    try {
      const output = await youtubedl(info.url, {
        dumpSingleJson: true,
        noWarnings: true,
        noCheckCertificates: true,

        preferFreeFormats: true,
        youtubeSkipDashManifest: true,
      });

      const formats = (output as any).formats.filter((f: any) => f.acodec !== "none");
      const bestAudio = formats[formats.length - 1];

      const res = await fetch(bestAudio.url, {
        headers: (output as any).http_headers || {},
      });

      return Readable.fromWeb(res.body as any);
    } catch (err: any) {
      logger.error({ err, url: info.url }, "YoutubeDLExtractor streaming error");
      throw err;
    }
  }
}
