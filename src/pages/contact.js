import blessed from 'blessed';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function loadContactData() {
  const contactPath = join(__dirname, '../data/contact.json');
  return JSON.parse(readFileSync(contactPath, 'utf8'));
}

export function createContactPage(parent, state, switchToPage) {
  const page = blessed.box({
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  });

  const data = loadContactData();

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
  content += `\n{yellow-fg}{bold}get in touch{/bold}{/yellow-fg}\n\n`;
  content += `${data.pretext}\n\n`;
  content += '-'.repeat(50) + '\n\n';

  // Email section
  content += `{yellow-fg}email{/yellow-fg} `;
  content += `  ${data.email}\n\n`;

  // Availability
  content += `{yellow-fg}availability{/yellow-fg}\n\n`;
  content += `${data.availability}\n\n`;

  // Contacts section
  content += `{yellow-fg}other platforms{/yellow-fg}\n\n`;
  data.contacts.forEach(contact => {
    content += `{yellow-fg}${contact.platform}{/yellow-fg} ${contact.handle}\n`;
  });

  // Game hint at the end
  content += '\n' + '-'.repeat(50) + '\n\n';
  content += `{yellow-fg}press {bold}b{/bold} to play a little game{/yellow-fg}\n\n`;

  scrollBox.setContent(content);

  page.append(scrollBox);
  scrollBox.focus();

  // Key handler to switch to game (on both page and scrollBox)
  const gameHandler = () => {
    switchToPage('game');
  };

  page.key(['b', 'B'], gameHandler);
  scrollBox.key(['b', 'B'], gameHandler);

  return page;
}
