import { useState, useEffect, useRef } from 'react'
import VideoProctoring from './components/VideoProctoring'
import Dashboard from './components/Dashboard'
import { generateSampleInterviewData, generateExcellentInterviewData, generatePoorInterviewData } from './utils/demoData'
import './App.css'

function App() {
  const [currentView, setCurrentView] = useState('setup')
  const [candidateName, setCandidateName] = useState('')
  const [interviewData, setInterviewData] = useState(null)

  return (
    <div className="app">
      <header className="app-header">
        <h1>TuteDude Video Proctoring System</h1>
        <p>AI-Powered Interview Monitoring</p>
      </header>

      {currentView === 'setup' && (
        <div className="setup-container">
          <div className="setup-card">
            <h2>Interview Setup</h2>
            <div className="form-group">
              <label htmlFor="candidateName">Candidate Name:</label>
              <input
                type="text"
                id="candidateName"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                placeholder="Enter candidate's full name"
              />
            </div>
            <button
              className="start-btn"
              onClick={() => setCurrentView('interview')}
              disabled={!candidateName.trim()}
            >
              Start Interview
            </button>
            
            <div className="demo-section">
              <h3>Or View Sample Reports</h3>
              <div className="demo-buttons">
                <button
                  className="demo-btn excellent"
                  onClick={() => {
                    const data = generateExcellentInterviewData("Jane Smith (Demo)")
                    setInterviewData(data)
                    setCurrentView('dashboard')
                  }}
                >
                  Excellent Report
                </button>
                <button
                  className="demo-btn good"
                  onClick={() => {
                    const data = generateSampleInterviewData("John Doe (Demo)")
                    setInterviewData(data)
                    setCurrentView('dashboard')
                  }}
                >
                  Good Report
                </button>
                <button
                  className="demo-btn poor"
                  onClick={() => {
                    const data = generatePoorInterviewData("Bob Johnson (Demo)")
                    setInterviewData(data)
                    setCurrentView('dashboard')
                  }}
                >
                  Poor Report
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {currentView === 'interview' && (
        <VideoProctoring
          candidateName={candidateName}
          onInterviewComplete={(data) => {
            setInterviewData(data)
            setCurrentView('dashboard')
          }}
          onBackToSetup={() => setCurrentView('setup')}
        />
      )}

      {currentView === 'dashboard' && interviewData && (
        <Dashboard
          interviewData={interviewData}
          onNewInterview={() => {
            setCandidateName('')
            setInterviewData(null)
            setCurrentView('setup')
          }}
        />
      )}
    </div>
  )
}

export default App
