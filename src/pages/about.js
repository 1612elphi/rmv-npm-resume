import blessed from 'blessed';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function loadAboutData() {
  const aboutPath = join(__dirname, '../data/about.json');
  return JSON.parse(readFileSync(aboutPath, 'utf8'));
}

export function createAboutPage(parent, state, switchToPage) {
  const page = blessed.box({
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  });

  const data = loadAboutData();

  // Main scrollable content
  const scrollBox = blessed.box({
    top: 0,
    left: 4,
    width: '100%-8',
    height: '100%',
    scrollable: true,
    alwaysScroll: true,
    keys: true,
    vi: true,
    mouse: true,
    style: {
      fg: 'white',
    },
    tags: true,
  });

  // Build content
  let content = '';

  // Intro
  content += `\n{yellow-fg}{bold}who ruby is{/bold}{/yellow-fg}\n\n{yellow-fg}${data.intro}{/yellow-fg}\n\n`;
  content += '-'.repeat(50) + '\n\n';

  // Bio section
  content += `${data.bio}\n\n\n`;
  
  // Field section
  content += `{yellow-fg}what ruby does{/yellow-fg}\n\n`;
  data.field.forEach(field => {
    content += `  * ${field}\n`;
  });
  content += '\n';
  
  // Tooling section
  content += `{yellow-fg}what ruby uses{/yellow-fg}\n\n`;
  data.tooling.forEach(tooling => {
    content += `  * ${tooling}\n`;
  });
  content += '\n';

  // Interests section
  content += `{yellow-fg}what ruby likes{/yellow-fg}\n\n`;
  data.interests.forEach(interest => {
    content += `  * ${interest}\n`;
  });
  content += '\n';
  
  content += `{yellow-fg}what's the matter with you{/yellow-fg}\n\n`;
  content += `${data.whatisthis}\n\n\n`;

  scrollBox.setContent(content);

  page.append(scrollBox);
  scrollBox.focus();

  return page;
}
