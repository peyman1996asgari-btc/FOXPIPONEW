/** The article format: blank-line paragraphs, "## " headings, "- " bullets. No HTML. */
export type Block =
  { type: 'heading'; text: string } | { type: 'paragraph'; text: string } | { type: 'list'; items: string[] };

export function toBlocks(body: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let items: string[] = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ type: 'paragraph', text: paragraph.join(' ') });
    if (items.length) blocks.push({ type: 'list', items });
    paragraph = [];
    items = [];
  };
  for (const line of body.replace(/\r/g, '').split('\n')) {
    const text = line.trim();
    if (!text) flush();
    else if (text.startsWith('## ')) {
      flush();
      blocks.push({ type: 'heading', text: text.slice(3) });
    } else if (text.startsWith('- ')) {
      if (paragraph.length) flush();
      items.push(text.slice(2));
    } else {
      if (items.length) flush();
      paragraph.push(text);
    }
  }
  flush();
  return blocks;
}
