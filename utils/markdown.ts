export function stripMarkdown(text: string): string {
  if (!text) return '';
  return text
    // Remove horizontal rules
    .replace(/^\s*[-*_]{3,}\s*$/gm, '')
    // Remove Headings (keep text)
    .replace(/^\s*#{1,6}\s+(.*)/gm, '$1')
    // Remove Blockquotes (keep text)
    .replace(/^\s*>\s+(.*)/gm, '$1')
    // Remove List Markers (unordered and ordered)
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    // Remove Code Blocks (keep content, strip the backticks and optional language)
    .replace(/```[a-zA-Z]*\s*([\s\S]*?)```/g, '$1')
    // Remove Inline Code (keep content)
    .replace(/`([^`]+)`/g, '$1')
    // Remove Images: ![alt](url) -> alt
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    // Remove Links: [text](url) -> text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    // Remove Bold and Italic (asterisks only to be safe)
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    // Remove Strikethrough
    .replace(/~~(.*?)~~/g, '$1')
    .trim();
}

export function excerpt(text: string, wordLimit: number = 50): string {
  const clean = stripMarkdown(text);
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length <= wordLimit) return clean;
  return words.slice(0, wordLimit).join(' ') + '...';
}
