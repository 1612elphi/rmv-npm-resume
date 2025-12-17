import blessed from 'blessed';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function loadLogo() {
  const logoPath = join(__dirname, '../data/logo.txt');
  return readFileSync(logoPath, 'utf8');
}

function getRandomFact() {
  const factsPath = join(__dirname, '../data/facts.json');
  const facts = JSON.parse(readFileSync(factsPath, 'utf8'));
  return facts[Math.floor(Math.random() * facts.length)];
}

function getRandomByline() {
  const bylinesPath = join(__dirname, '../data/bylines.json');
  const bylines = JSON.parse(readFileSync(bylinesPath, 'utf8'));
  return bylines[Math.floor(Math.random() * bylines.length)];
}

export function createHomePage(parent, state, switchToPage) {
  const page = blessed.box({
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  });

  // Load ASCII art banner
  const banner = loadLogo();

  // Banner box
  const bannerBox = blessed.box({
    top: 2,
    left: 'center',
    width: 'shrink',
    height: 'shrink',
    content: banner,
    style: {
      fg: 'yellow',
      bold: false,
    },
  });

  // Handle/tagline
  const tagline = blessed.text({
    top: 7,
    left: 'center',
    content: '@1612elphi',
    style: {
      fg: 'yellow',
    },
  });

  // Subtitle
  const subtitle = blessed.text({
    top: 8,
    left: 'center',
    content: 'Ruby Morgan Voigt',
    style: {
      fg: 'white',
      bold: true,
    },
  });

  // Role
  const role = blessed.text({
    top: 9,
    left: 'center',
    content: 'Graphic Designer / Writer',
    style: {
      fg: 'white',
    },
  });

  // Random byline
  const bylineBox = blessed.text({
    top: 10,
    left: 'center',
    content: getRandomByline(),
    style: {
      fg: 'gray',
    },
  });

  // Update byline every 3 seconds
  const bylineInterval = setInterval(() => {
    bylineBox.setContent(getRandomByline());
    if (page.screen) {
      page.screen.render();
    }
  }, 3000);

  // Fun fact at bottom
  const fact = getRandomFact();
  const factBox = blessed.text({
    bottom: 2,
    left: 'center',
    content: `* ${fact}`,
    style: {
      fg: 'yellow',
    },
  });

  page.append(bannerBox);
  page.append(subtitle);
  page.append(tagline);
  page.append(role);
  page.append(bylineBox);
  page.append(factBox);

  // Clean up interval when page is destroyed
  page.on('destroy', () => {
    clearInterval(bylineInterval);
  });

  return page;
}
