import { BookProvider } from './contexts/BookContext';
import { Dashboard } from './components/Dashboard';

function App() {
  return (
    <BookProvider>
      <Dashboard />
    </BookProvider>
  );
}

export default App;
