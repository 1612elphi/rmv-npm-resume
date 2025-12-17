import blessed from 'blessed';

export function createTitleBar(screen, state) {
  const titleBar = blessed.box({
    top: 0,
    left: 0,
    width: '100%',
    height: 1,
    style: {
      fg: 'black',
      bg: 'yellow',
    },
    tags: true,
  });

  function updateTitle() {
    const pageTitles = {
      home: 'ruby morgan voigt',
      portfolio: 'portfolio',
      about: 'about',
      skills: 'skills',
      contact: 'reach out',
      game: 'typequest',
    };

    const pageHints = {
      home: '',
      portfolio: '{bold}j/k{/bold} scroll  {bold}enter{/bold} open  ',
      about: '{bold}j/k{/bold} scroll  ',
      skills: '',
      contact: '{bold}j/k{/bold} scroll  {bold}b{/bold} game  ',
      game: '{bold}esc{/bold} back  ',
    };

    const title = pageTitles[state.currentPage] || state.currentPage;
    const hint = pageHints[state.currentPage] || '';
    const globalHints = '{bold}<-/->{/bold} Navigate  {bold}Q{/bold} Quit';

    // Left side: rmv | page name
    const leftContent = ` {bold}rmv{/bold}  |  ${title} `;

    // Right side: page hints + global hints
    const rightContent = hint + globalHints + ' ';

    // Calculate padding to push right content to the right edge
    // Strip tags for length calculation
    const stripTags = (str) => str.replace(/\{[^}]*\}/g, '');
    const leftLength = stripTags(leftContent).length;
    const rightLength = stripTags(rightContent).length;
    const termWidth = screen.width;
    const padding = Math.max(0, termWidth - leftLength - rightLength);

    titleBar.setContent(leftContent + ' '.repeat(padding) + rightContent);
    screen.render();
  }

  titleBar.updateTitle = updateTitle;
  screen.append(titleBar);

  return titleBar;
}
