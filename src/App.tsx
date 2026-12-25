import React from 'react';
import {HashRouter, Navigate, Route, Routes} from 'react-router-dom';
import {parseDrop} from './aser/contract';
import {GuidedMissionHost} from './aser/GuidedMissionHost';
import {TopBar} from './components/TopBar';
import {AskTutorDrawer} from './components/AskTutorDrawer';
import {MyPlanDrawer} from './components/MyPlanDrawer';
import {CockpitHome} from './pages/CockpitHome';
import {LibraryPage} from './pages/LibraryPage';
import {ArchetypePage} from './pages/ArchetypePage';
import {RescuePage} from './pages/RescuePage';
import {ScaffoldedMockPage} from './pages/ScaffoldedMockPage';
import {MirrorHubPage} from './pages/MirrorHubPage';
import {SealedMirrorExamPage} from './pages/SealedMirrorExamPage';

export default function App() {
  if (parseDrop(window.location.search)) {
    return <GuidedMissionHost />;
  }
  return (
    <HashRouter>
      <div className="min-h-screen bg-[#0F172A] text-slate-100 flex flex-col">
        <TopBar />

        <main className="flex-1 pb-10">
          <Routes>
            <Route path="/" element={<CockpitHome />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/archetype/:id" element={<ArchetypePage />} />
            <Route path="/rescue/:id" element={<RescuePage />} />
            <Route path="/mock" element={<ScaffoldedMockPage />} />
            <Route path="/mirror" element={<MirrorHubPage />} />
            <Route path="/mirror/:modelId" element={<SealedMirrorExamPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        {/* Dual Permanently Pinned AI Assistant Drawers */}
        <AskTutorDrawer />
        <MyPlanDrawer />
      </div>
    </HashRouter>
  );
}
