import { useState } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ResizerWorkspace from './components/ResizerWorkspace';
import HowItWorks from './components/HowItWorks';
import ProjectInfo from './components/ProjectInfo';
import AboutProject from './components/AboutProject';

export default function App() {
  const [activeTab, setActiveTab] = useState('resizer');

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === 'resizer' && <ResizerWorkspace />}
        {activeTab === 'how-it-works' && <HowItWorks />}
        {activeTab === 'project-info' && <ProjectInfo />}
        {activeTab === 'about' && <AboutProject />}
      </main>

      <Footer onSelectTab={setActiveTab} />
    </div>
  );
}
