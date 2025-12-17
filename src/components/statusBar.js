import blessed from 'blessed';

export function createStatusBar(screen, state) {
  const statusBar = blessed.box({
    bottom: 0,
    left: 0,
    width: '100%',
    height: 1,
    style: {
      fg: 'black',
      bg: 'yellow',
    },
    tags: true,
  });

  function updateStatus() {
    const pageLabels = {
      home: 'home',
      portfolio: 'portfolio',
      about: 'about',
      skills: 'skills',
      contact: 'contact',
    };

    // Build powerline-style page list
    let content = ' ';

    state.pages.forEach((pageName, index) => {
      const label = pageLabels[pageName] || pageName;
      const isCurrent = pageName === state.currentPage;

      if (isCurrent) {
        // Current page: yellow background, black text
        content += `{yellow-fg}{black-bg} ${label} {/black-bg}{/yellow-fg}`;
      } else {
        // Other pages: black background, white text
        content += `{black-fg}{yellow-bg} ${label} {/black-fg}{/yellow-bg}`;
      }

    });

    content += ' ';

    statusBar.setContent(content);
    screen.render();
  }

  statusBar.updateStatus = updateStatus;
  screen.append(statusBar);

  return statusBar;
}
