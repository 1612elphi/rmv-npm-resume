import blessed from 'blessed';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function loadSkillsData() {
  const skillsPath = join(__dirname, '../data/skills.json');
  return JSON.parse(readFileSync(skillsPath, 'utf8'));
}

export function createSkillsPage(parent, state, switchToPage) {
  const page = blessed.box({
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  });

  const data = loadSkillsData();

  // Calculate layout for 2-column grid
  const cols = 2;
  const categoryWidth = Math.floor(100 / cols);

  data.categories.forEach((category, index) => {
    const row = Math.floor(index / cols);
    const col = index % cols;

    const categoryBox = blessed.box({
      top: row * 10 + 1,
      left: `${col * categoryWidth}%+2`,
      width: `${categoryWidth}%-4`,
      height: 10,
      tags: true,
      style: {
        fg: 'white',
      },
    });

    // Category header
    const header = blessed.text({
      top: 0,
      left: 0,
      content: category.name,
      style: {
        fg: 'yellow',
        bold: true,
      },
    });

    // Skills list
    let skillsContent = '';
    category.skills.forEach((skill) => {
      skillsContent += `  * ${skill}\n`;
    });

    const skillsList = blessed.box({
      top: 2,
      left: 0,
      width: '100%',
      height: 7,
      content: skillsContent,
      style: {
        fg: 'white',
      },
    });

    categoryBox.append(header);
    categoryBox.append(skillsList);
    page.append(categoryBox);
  });

  return page;
}
