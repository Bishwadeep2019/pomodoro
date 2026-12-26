import { Provider } from '../state/Provider.jsx';
import Shell from './Shell.jsx';

export default function App() {
  return (
    <Provider>
      <Shell />
    </Provider>
  );
}
