import axios from 'axios';

const BILIBILI_API_BASE = 'https://api.bilibili.com';

export interface SubtitleEntry {
  from: number;
  to: number;
  content: string;
}

export interface VideoInfo {
  bvid: string;
  title: string;
  cid: number;
  duration: number;
}

function buildHeaders(bvid?: string, sessdata?: string): Record<string, string> {
  const headers: Record<string, string> = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
    'Referer': bvid ? `https://www.bilibili.com/video/${bvid}` : 'https://www.bilibili.com',
    'Origin': 'https://www.bilibili.com',
  };
  if (sessdata) {
    headers.Cookie = `SESSDATA=${sessdata}`;
  }
  return headers;
}

export async function resolveBvid(input: string): Promise<string | null> {
  // 1. Direct BV match
  const bvMatch = input.match(/BV[0-9A-Za-z]{10}/);
  if (bvMatch) return bvMatch[0];

  // 2. b23.tv short link — follow redirect
  if (input.includes('b23.tv')) {
    try {
      const res = await axios.head(input, {
        maxRedirects: 0,
        validateStatus: (s: number) => s >= 300 && s < 400,
        timeout: 10000,
        headers: buildHeaders(),
      });
      const location = res.headers?.location || '';
      const locBv = location.match(/BV[0-9A-Za-z]{10}/);
      if (locBv) return locBv[0];
      const locAv = location.match(/av(\d+)/i);
      if (locAv) {
        const avRes = await axios.get(`${BILIBILI_API_BASE}/x/web-interface/view`, {
          params: { aid: locAv[1] },
          headers: buildHeaders(),
          timeout: 15000,
        });
        if (avRes.data?.data?.bvid) return avRes.data.data.bvid;
      }
    } catch (err) {
      console.error('短链解析失败', err);
    }
  }

  // 3. AV number
  const avMatch = input.match(/av(\d+)/i);
  if (avMatch) {
    const res = await axios.get(`${BILIBILI_API_BASE}/x/web-interface/view`, {
      params: { aid: avMatch[1] },
      headers: buildHeaders(),
      timeout: 15000,
    });
    if (res.data?.data?.bvid) return res.data.data.bvid;
  }

  return null;
}

// Deprecated: kept for compat, use resolveBvid instead
export function parseBvid(input: string): string | null {
  const match = input.match(/BV[0-9A-Za-z]{10}/);
  return match ? match[0] : null;
}

export async function getVideoInfo(bvidOrUrl: string, sessdata?: string): Promise<VideoInfo> {
  const bvid = await resolveBvid(bvidOrUrl);
  if (!bvid) {
    throw new Error('无法解析视频链接，请检查格式（支持BV号、AV号、b23.tv短链）');
  }

  const res = await axios.get(`${BILIBILI_API_BASE}/x/web-interface/view`, {
    params: { bvid },
    headers: buildHeaders(bvid, sessdata),
    timeout: 15000,
  });

  const data = res.data;
  if (data?.code !== 0 || !data?.data) {
    throw new Error(data?.message || '获取视频信息失败');
  }

  const videoData = data.data;
  if (!videoData.cid) {
    throw new Error('无法获取视频分P信息');
  }

  return {
    bvid,
    title: videoData.title || bvid,
    cid: videoData.cid,
    duration: videoData.duration || 0,
  };
}

export async function getSubtitleList(cid: number, bvid: string, sessdata?: string) {
  const res = await axios.get(`${BILIBILI_API_BASE}/x/player/wbi/v2`, {
    params: { cid, bvid },
    headers: buildHeaders(bvid, sessdata),
    timeout: 15000,
  });

  const data = res.data;
  if (data?.code !== 0 || !data?.data) {
    throw new Error(data?.message || '获取字幕列表失败');
  }

  const subtitle = data.data.subtitle;
  const needLogin = data.data.need_login_subtitle;

  if (!subtitle?.subtitles || subtitle.subtitles.length === 0) {
    if (needLogin) {
      throw new Error('该视频有字幕但需要登录（SESSDATA）才能获取');
    }
    return null;
  }

  return subtitle.subtitles as Array<{ id: number; lan: string; lan_doc: string; subtitle_url: string }>;
}

export async function downloadSubtitle(subtitleUrl: string): Promise<SubtitleEntry[]> {
  const url = subtitleUrl.startsWith('http') ? subtitleUrl : `https:${subtitleUrl}`;
  const res = await axios.get(url, {
    headers: buildHeaders(),
    timeout: 15000,
  });

  const body = res.data;
  if (!body?.body || !Array.isArray(body.body)) {
    throw new Error('字幕格式异常');
  }

  return body.body.map((item: any) => ({
    from: item.from,
    to: item.to,
    content: item.content?.trim() || '',
  }));
}

export async function extractSubtitle(
  bvidOrUrl: string,
  sessdata?: string
): Promise<{ bvid: string; title: string; subtitle: string; duration: number }> {
  const info = await getVideoInfo(bvidOrUrl, sessdata);
  const subtitles = await getSubtitleList(info.cid, info.bvid, sessdata);

  if (!subtitles) {
    throw new Error('该视频没有可用字幕，请尝试手动粘贴字幕');
  }

  const bestSub = subtitles.find((s) => s.lan === 'zh-CN') || subtitles[0];
  const entries = await downloadSubtitle(bestSub.subtitle_url);

  if (entries.length === 0) {
    throw new Error('字幕内容为空');
  }

  const text = entries.map((e) => e.content).join('\n');

  return {
    bvid: info.bvid,
    title: info.title,
    subtitle: text,
    duration: info.duration,
  };
}
