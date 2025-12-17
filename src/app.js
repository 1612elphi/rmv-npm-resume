import blessed from 'blessed';
import { createHomePage } from './pages/home.js';
import { createPortfolioPage } from './pages/portfolio.js';
import { createAboutPage } from './pages/about.js';
import { createSkillsPage } from './pages/skills.js';
import { createContactPage } from './pages/contact.js';
import { createGamePage } from './pages/game.js';
import { createTitleBar } from './components/titleBar.js';
import { createStatusBar } from './components/statusBar.js';

// Suppress blessed terminfo compilation errors (e.g., Setulc parsing failures)
// These occur because blessed's tput compiler can't parse complex terminfo capabilities
const originalConsoleError = console.error;
console.error = (...args) => {
  const msg = String(args[0] ?? '');

  // Filter blessed terminfo errors and their code dumps
  // Pattern 1: Error header
  if (msg.match(/^Error on \S+\.\S+:/)) return;
  // Pattern 2: JSON escape sequence (the raw terminfo value)
  if (msg.startsWith('"\\u001b') || msg.startsWith('"\\x1b')) return;
  // Pattern 3: Code dump patterns
  if (msg.match(/^(var v,|\s*stack\s*=|\s*out\s*=|\(stack\.push|out\.push|\(v\s*=|return out\.join|\s*v\),?)$/)) return;
  if (msg.includes('stack.pop()') || msg.includes('stack.push(')) return;

  return originalConsoleError.apply(console, args);
};

export function createApp() {
  // Check terminal size
  const minWidth = 80;
  const minHeight = 24;
  const termWidth = process.stdout.columns || 80;
  const termHeight = process.stdout.rows || 24;

  if (termWidth < minWidth || termHeight < minHeight) {
    console.error('\n❌ Terminal too small!');
    console.error(`\nMinimum size required: ${minWidth}x${minHeight}`);
    console.error(`Current size: ${termWidth}x${termHeight}`);
    console.error('\nPlease resize your terminal and try again.\n');
    process.exit(1);
  }

  // Create the screen
  const screen = blessed.screen({
    smartCSR: false,
    title: 'rmv - Ruby Morgan Voigt',
    fullUnicode: true,
    forceUnicode: true,
    warnings: false, // Suppress terminfo warnings
  });

  // App state
  const state = {
    currentPage: 'home',
    pages: ['home', 'portfolio', 'about', 'skills', 'contact'],
    pageIndex: 0,
    projectsCache: null,      // Cached API data
    projectsLoading: false,   // Loading state
    projectsError: null,      // Error message
  };

  // Create title bar and status bar
  const titleBar = createTitleBar(screen, state);
  const statusBar = createStatusBar(screen, state);

  // Create container for pages
  const pageContainer = blessed.box({
    top: 1,
    left: 0,
    width: '100%',
    height: '100%-2', // Leave room for title and status bars
  });
  screen.append(pageContainer);

  // Page instances
  let currentPageElement = null;

  // Async function to fetch projects from API
  async function fetchProjects() {
    // Return cache if already loaded
    if (state.projectsCache) return state.projectsCache;

    // Prevent duplicate fetches
    if (state.projectsLoading) return null;

    state.projectsLoading = true;
    state.projectsError = null;

    try {
      const response = await fetch('https://rmv.fyi/projects.json', {
        signal: AbortSignal.timeout(10000), // 10 second timeout
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      // API returns { projects: [...] } so extract the array
      const projects = data.projects || data;
      state.projectsCache = projects;
      return projects;
    } catch (error) {
      state.projectsError = error.message;
      return null;
    } finally {
      state.projectsLoading = false;
    }
  }

  // Function to switch pages
  function switchToPage(pageName) {
    // Remove and destroy current page
    if (currentPageElement) {
      currentPageElement.detach();
      if (currentPageElement.destroy) {
        currentPageElement.destroy();
      }
      currentPageElement = null;
    }

    // Update state
    state.currentPage = pageName;
    state.pageIndex = state.pages.indexOf(pageName);

    // Create new page
    switch (pageName) {
      case 'home':
        currentPageElement = createHomePage(pageContainer, state, switchToPage);
        break;
      case 'portfolio':
        currentPageElement = createPortfolioPage(pageContainer, state, switchToPage, fetchProjects);
        break;
      case 'about':
        currentPageElement = createAboutPage(pageContainer, state, switchToPage);
        break;
      case 'skills':
        currentPageElement = createSkillsPage(pageContainer, state, switchToPage);
        break;
      case 'contact':
        currentPageElement = createContactPage(pageContainer, state, switchToPage);
        break;
      case 'game':
        currentPageElement = createGamePage(pageContainer, state, switchToPage);
        break;
    }

    pageContainer.append(currentPageElement);
    titleBar.updateTitle();
    statusBar.updateStatus();

    // Force complete screen redraw
    screen.realloc();
    screen.render();
  }

  // Global keyboard handlers
  screen.key(['C-c'], () => {
    // Suppress stdout/stderr during cleanup to prevent blessed terminfo noise
    // No need to restore since we're exiting
    process.stdout.write = () => true;
    process.stderr.write = () => true;
    screen.destroy();
    process.exit(0);
  });

  screen.key(['q'], () => {
    // Block Q quit when in game (game handles its own Q key)
    if (state.currentPage === 'game') return;
    process.stdout.write = () => true;
    process.stderr.write = () => true;
    screen.destroy();
    process.exit(0);
  });

  screen.key(['left', 'h'], () => {
    // Block navigation when in game
    if (state.currentPage === 'game') return;
    const newIndex = (state.pageIndex - 1 + state.pages.length) % state.pages.length;
    switchToPage(state.pages[newIndex]);
  });

  screen.key(['right', 'l'], () => {
    // Block navigation when in game
    if (state.currentPage === 'game') return;
    const newIndex = (state.pageIndex + 1) % state.pages.length;
    switchToPage(state.pages[newIndex]);
  });

  // Number key shortcuts (blocked in game)
  screen.key(['1'], () => {
    if (state.currentPage === 'game') return;
    switchToPage('home');
  });
  screen.key(['2'], () => {
    if (state.currentPage === 'game') return;
    switchToPage('portfolio');
  });
  screen.key(['3'], () => {
    if (state.currentPage === 'game') return;
    switchToPage('about');
  });
  screen.key(['4'], () => {
    if (state.currentPage === 'game') return;
    switchToPage('skills');
  });
  screen.key(['5'], () => {
    if (state.currentPage === 'game') return;
    switchToPage('contact');
  });

  // Initialize with home page
  switchToPage('home');

  // Render the screen
  screen.render();

  return screen;
}
