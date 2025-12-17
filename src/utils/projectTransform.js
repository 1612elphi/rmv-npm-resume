export function transformApiProject(apiProject) {
  return {
    id: apiProject.slug,
    title: apiProject.title,
    year: apiProject.year,
    url: apiProject.url,
    tags: apiProject.tags || [],
    preview: apiProject.preview || '',
    text: stripHtml(apiProject.text || ''),
    blurb: apiProject.blurb || '',
    coverUrl: apiProject.cover?.url || null,
    coverAlt: apiProject.cover?.alt || apiProject.title,
  };
}

function stripHtml(html) {
  if (!html) return '';

  return html
    .replace(/<br\s*\/?>/gi, '\n')        // Convert <br> to newlines
    .replace(/<\/p>/gi, '\n\n')           // Paragraphs get double newline
    .replace(/<[^>]*>/g, '')              // Remove all HTML tags
    .replace(/&nbsp;/g, ' ')              // HTML entities
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}
