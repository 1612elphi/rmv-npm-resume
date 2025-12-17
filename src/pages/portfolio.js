import blessed from 'blessed';
import { exec } from 'child_process';
import { transformApiProject } from '../utils/projectTransform.js';

function openUrl(url) {
  const command = process.platform === 'darwin' ? 'open' :
                 process.platform === 'win32' ? 'start' : 'xdg-open';
  exec(`${command} "${url}"`);
}

export function createPortfolioPage(parent, state, switchToPage, fetchProjects) {
  const page = blessed.box({
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  });

  let projects = [];
  let selectedIndex = 0;

  // Left pane - Project list
  const listBox = blessed.box({
    top: 1,
    left: 2,
    width: '35%-2',
    height: '100%-3',
  });

  const projectList = blessed.list({
    top: 0,
    left: 0,
    width: '100%',
    height: '100%-5',
    keys: true,
    vi: true,
    mouse: true,
    style: {
      selected: {
        fg: 'black',
        bg: 'yellow',
        bold: true,
      },
      item: {
        fg: 'white',
      },
    },
    items: [],
  });

  // Hint at bottom of list
  const hintBox = blessed.box({
    bottom: 0,
    left: 0,
    width: '100%',
    height: 4,
    content: '\n  {gray-fg}press {yellow-fg}return{/yellow-fg}\n  to open project\n  on my website{/gray-fg}',
    tags: true,
    style: {
      fg: 'gray',
    },
  });

  listBox.append(projectList);
  listBox.append(hintBox);
  page.append(listBox);

  // Right pane - Scrollable content
  const rightPane = blessed.box({
    top: 1,
    left: '38%',
    width: '60%',
    height: '100%-3',
  });

  // Scrollable content box
  const contentBox = blessed.box({
    top: 0,
    left: 0,
    width: '100%-2',
    height: '100%',
    scrollable: true,
    alwaysScroll: true,
    keys: true,
    vi: true,
    mouse: true,
    tags: true,
    style: {
      fg: 'white',
    },
  });

  rightPane.append(contentBox);
  page.append(rightPane);

  // Loading state UI
  const loadingBox = blessed.box({
    top: 'center',
    left: 'center',
    width: 40,
    height: 5,
    border: { type: 'line' },
    style: { border: { fg: 'yellow' } },
    content: '\n  Loading projects...\n  Please wait...',
    tags: true,
    hidden: true,
  });
  page.append(loadingBox);

  // Error state UI
  const errorBox = blessed.box({
    top: 'center',
    left: 'center',
    width: 50,
    height: 9,
    border: { type: 'line' },
    style: { border: { fg: 'red' } },
    tags: true,
    hidden: true,
  });
  page.append(errorBox);

  function showLoadingState() {
    loadingBox.show();
    listBox.hide();
    rightPane.hide();
    errorBox.hide();
    if (page.screen) page.screen.render();
  }

  function hideLoadingState() {
    loadingBox.hide();
    listBox.show();
    rightPane.show();
  }

  function showErrorState() {
    const errorMsg = state.projectsError || 'Unknown error';
    errorBox.setContent(
      `\n{red-fg}{bold}  Failed to load projects{/bold}{/red-fg}\n\n` +
      `  ${errorMsg}\n\n` +
      `  {yellow-fg}Press R to retry{/yellow-fg}\n` +
      `  {yellow-fg}Press <- to go back{/yellow-fg}`
    );
    errorBox.show();
    loadingBox.hide();
    listBox.hide();
    rightPane.hide();
    if (page.screen) page.screen.render();
  }

  function hideErrorState() {
    errorBox.hide();
    listBox.show();
    rightPane.show();
  }

  function populateList() {
    projectList.setItems(projects.map(p => ` ${p.title} `));
    projectList.select(0);
  }

  function updatePreview() {
    const project = projects[selectedIndex];

    // Build text content
    let content = '';
    content += `{bold}{white-fg}${project.title}{/white-fg}{/bold}`;
    if (project.year) content += ` {gray-fg}(${project.year}){/gray-fg}`;
    content += '\n\n';

    if (project.tags.length > 0) {
      content += `{yellow-fg}${project.tags.join(' • ')}{/yellow-fg}\n\n`;
    }

    content += `{yellow-fg}${'-'.repeat(40)}{/yellow-fg}\n\n`;

    if (project.preview) {
      content += `{bold}${project.preview}{/bold}\n\n`;
    }

    if (project.blurb && project.blurb !== project.preview) {
      content += `${project.blurb}\n\n`;
    }

    if (project.text) {
      content += `${project.text}\n`;
    }

    contentBox.setContent(content);

    // Reset scroll to top if possible
    if (contentBox.setScroll) {
      contentBox.setScroll(0);
    }

    if (page.screen) {
      page.screen.render();
    }
  }

  // Event handlers
  projectList.on('select item', (item, index) => {
    selectedIndex = index;
    updatePreview();
  });

  projectList.key(['enter', 'o'], () => {
    const project = projects[selectedIndex];
    if (project && project.url) {
      openUrl(project.url);
    }
  });

  // Retry handler for error state
  page.key(['r', 'R'], async () => {
    if (!errorBox.hidden) {
      // Clear error and retry
      state.projectsError = null;
      state.projectsCache = null;
      state.projectsLoading = false;

      showLoadingState();

      const data = await fetchProjects();

      if (data && page.screen) {
        projects = data.map(transformApiProject);
        hideLoadingState();
        populateList();
        updatePreview();
        projectList.focus();
        page.screen.render();
      } else if (state.projectsError && page.screen) {
        hideLoadingState();
        showErrorState();
        page.screen.render();
      }
    }
  });

  // Initialize based on state
  if (state.projectsCache) {
    // Instant render with cached data
    projects = state.projectsCache.map(transformApiProject);
    populateList();
    updatePreview();
    projectList.focus();
  } else if (state.projectsError) {
    // Show error state
    showErrorState();
  } else {
    // Show loading and trigger fetch
    showLoadingState();

    // Fetch in next tick (after render)
    process.nextTick(async () => {
      const data = await fetchProjects();

      if (data && page.screen) {
        projects = data.map(transformApiProject);
        hideLoadingState();
        populateList();
        updatePreview();
        projectList.focus();
        page.screen.render();
      } else if (state.projectsError && page.screen) {
        hideLoadingState();
        showErrorState();
        page.screen.render();
      }
    });
  }

  return page;
}
