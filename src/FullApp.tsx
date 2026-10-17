// Components
import ErrorBoundary from '@components/errors/ErrorBoundary';
// Pages
import App from '@pages/App';
// Sass
import 'styles/index.scss';

/**
 * Loads the original application and its providers only when needed.
 */
export function FullApp() {
  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}
