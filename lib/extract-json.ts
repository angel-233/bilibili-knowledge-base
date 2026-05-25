export function robustExtractJson(text: string): string | null {
  // Try code block first
  const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlockMatch) {
    const inner = codeBlockMatch[1].trim();
    if (inner.startsWith('{') || inner.startsWith('[')) {
      return inner;
    }
  }

  // Find JSON object/array by bracket depth
  let braceDepth = 0;
  let bracketDepth = 0;
  let start = -1;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      // Skip string content
      i++;
      while (i < text.length && text[i] !== '"') {
        if (text[i] === '\\') i++;
        i++;
      }
      continue;
    }

    if (ch === '{') {
      if (braceDepth === 0 && bracketDepth === 0) {
        start = i;
      }
      braceDepth++;
    } else if (ch === '}') {
      braceDepth--;
      if (braceDepth === 0 && bracketDepth === 0 && start !== -1) {
        return text.slice(start, i + 1);
      }
    } else if (ch === '[') {
      if (bracketDepth === 0 && braceDepth === 0) {
        start = i;
      }
      bracketDepth++;
    } else if (ch === ']') {
      bracketDepth--;
      if (bracketDepth === 0 && braceDepth === 0 && start !== -1) {
        return text.slice(start, i + 1);
      }
    }
  }

  return null;
}
