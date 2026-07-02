import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import Explorer from './components/Explorer';
import DeviceDetail from './components/DeviceDetail';
import PackageDetail from './components/PackageDetail';

function App() {
  return (
    <Router>
      <div className="pi-shell min-h-screen w-screen text-left">
        <Routes>
          <Route path="/" element={<Explorer />} />
          <Route path="/device/:id" element={<DeviceDetail />} />
          <Route path="/package/:category/:name/:version" element={<PackageDetail />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
