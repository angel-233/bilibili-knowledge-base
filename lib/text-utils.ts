export function truncateText(text: string, maxChars: number = 15000): string {
  if (text.length <= maxChars) return text;
  return '...（前面内容省略）\n\n' + text.slice(-maxChars);
}

export function splitSubtitle(subtitle: string, maxChunkLength: number = 3000): string[] {
  const chunks: string[] = [];
  const sentences = subtitle.split(/(?<=[。！？.!?]\s*)/);
  let currentChunk = '';

  for (const sentence of sentences) {
    if ((currentChunk + sentence).length > maxChunkLength && currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
      currentChunk = sentence;
    } else {
      currentChunk += sentence;
    }
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

export function splitSubtitleByChunks(
  subtitle: string,
  chunkSize: number = 3000
): Array<{ start: number; end: number; text: string }> {
  const chunks: Array<{ start: number; end: number; text: string }> = [];
  let start = 0;
  while (start < subtitle.length) {
    const end = Math.min(start + chunkSize, subtitle.length);
    let breakPoint = end;
    if (end < subtitle.length) {
      const searchRange = subtitle.slice(Math.max(start, end - 200), end + 200);
      const lastNewline = searchRange.lastIndexOf('\n', 200);
      const lastPeriod = searchRange.lastIndexOf('。', 200);
      const bestBreak = Math.max(lastNewline, lastPeriod);
      if (bestBreak > 100) {
        breakPoint = Math.max(start, end - 200) + bestBreak + 1;
      }
    }
    chunks.push({ start, end: breakPoint, text: subtitle.slice(start, breakPoint) });
    start = breakPoint;
  }
  return chunks;
}
