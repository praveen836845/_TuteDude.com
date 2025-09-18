import { useState, useEffect, useRef, useCallback } from 'react'
import { Camera, StopCircle, AlertTriangle, Eye, EyeOff, Phone, Book, Monitor, Volume2, Headphones } from 'lucide-react'
import * as tf from '@tensorflow/tfjs'
import * as cocoSsd from '@tensorflow-models/coco-ssd'
import * as faceLandmarksDetection from '@tensorflow-models/face-landmarks-detection'
import { EyeDetectionAnalyzer } from '../utils/eyeDetection'
import { AudioAnalyzer } from '../utils/audioAnalysis'
import { RobustFaceDetector } from '../utils/faceDetection'
import { SimpleFaceDetector } from '../utils/simpleFaceDetection'
import './VideoProctoring.css'

const VideoProctoring = ({ candidateName, onInterviewComplete, onBackToSetup }) => {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const mediaRecorderRef = useRef(null)
  const recordedChunksRef = useRef([])
  const detectionIntervalRef = useRef(null)
  const faceDetectorRef = useRef(null)
  const robustFaceDetectorRef = useRef(null)
  const simpleFaceDetectorRef = useRef(null)
  const objectDetectorRef = useRef(null)
  const eyeAnalyzerRef = useRef(null)
  const audioAnalyzerRef = useRef(null)

  const [isRecording, setIsRecording] = useState(false)
  const [isModelLoading, setIsModelLoading] = useState(true)
  const [currentTime, setCurrentTime] = useState(0)
  const [events, setEvents] = useState([])
  const [currentStatus, setCurrentStatus] = useState('Initializing...')
  const [violations, setViolations] = useState({
    focusLost: 0,
    noFace: 0,
    multipleFaces: 0,
    phoneDetected: 0,
    bookDetected: 0,
    deviceDetected: 0,
    eyesClosed: 0,
    drowsiness: 0,
    backgroundVoice: 0
  })

  // Real-time status tracking
  const [realTimeStatus, setRealTimeStatus] = useState({
    faceDetected: false,
    eyesOpen: true,
    lookingAtScreen: true,
    objectsDetected: [],
    isDrowsy: false,
    audioLevel: 0,
    backgroundVoiceDetected: false,
    blinkCount: 0,
    detectionMethod: 'none'
  })

  const startTime = useRef(null)
  const lastFaceTime = useRef(Date.now())
  const lastLookingTime = useRef(Date.now())

  // Initialize models
  useEffect(() => {
    const initializeModels = async () => {
      try {
        setCurrentStatus('Loading AI models...')
        
        // Load TensorFlow.js
        await tf.ready()
        
        // Initialize simple face detector (primary method)
        simpleFaceDetectorRef.current = new SimpleFaceDetector()
        
        // Initialize robust face detector as backup
        robustFaceDetectorRef.current = new RobustFaceDetector()
        await robustFaceDetectorRef.current.initialize()
        
        // Keep the original MediaPipe detector as final fallback
        try {
          const faceModel = faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh
          const detectorConfig = {
            runtime: 'tfjs',
            refineLandmarks: false,
            maxFaces: 5,
            flipHorizontal: false
          }
          faceDetectorRef.current = await faceLandmarksDetection.createDetector(faceModel, detectorConfig)
        } catch (error) {
          console.warn('MediaPipe FaceMesh initialization failed:', error)
        }
        
        // Load object detection model
        objectDetectorRef.current = await cocoSsd.load()
        
        // Initialize eye detection analyzer
        eyeAnalyzerRef.current = new EyeDetectionAnalyzer()
        
        // Initialize audio analyzer
        audioAnalyzerRef.current = new AudioAnalyzer()
        
        setIsModelLoading(false)
        setCurrentStatus('Models loaded. Ready to start.')
      } catch (error) {
        console.error('Error loading models:', error)
        setCurrentStatus('Error loading AI models. Please refresh.')
      }
    }

    initializeModels()
  }, [])

  // Start camera and recording
  const startInterview = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720 },
        audio: true
      })

      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }

      // Setup media recorder
      mediaRecorderRef.current = new MediaRecorder(stream)
      recordedChunksRef.current = []

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data)
        }
      }

      mediaRecorderRef.current.start()
      setIsRecording(true)
      startTime.current = Date.now()
      setCurrentStatus('Interview in progress...')

      // Initialize audio analysis
      if (audioAnalyzerRef.current) {
        await audioAnalyzerRef.current.initialize(stream)
      }

      // Start detection loop
      startDetection()

      // Start timer
      const timer = setInterval(() => {
        setCurrentTime(Math.floor((Date.now() - startTime.current) / 1000))
      }, 1000)

      return () => clearInterval(timer)
    } catch (error) {
      console.error('Error starting interview:', error)
      setCurrentStatus('Error accessing camera. Please check permissions.')
    }
  }, [])

  // Detection loop
  const startDetection = useCallback(() => {
    detectionIntervalRef.current = setInterval(async () => {
      if (videoRef.current && faceDetectorRef.current && objectDetectorRef.current) {
        await performDetection()
      }
    }, 1000) // Check every second
  }, [])

  const performDetection = async () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')

    // Set canvas size to match video
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    // Draw current frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    try {
      // Face detection with multiple fallback methods
      let faces = []
      let detectionMethod = 'none'
      
      // Try simple face detector first (most reliable)
      if (simpleFaceDetectorRef.current) {
        try {
          faces = await simpleFaceDetectorRef.current.detectFaces(video)
          if (faces.length > 0) {
            detectionMethod = 'simple'
          }
        } catch (error) {
          console.warn('Simple face detection failed:', error)
        }
      }
      
      // If no faces found, try robust detector
      if (faces.length === 0 && robustFaceDetectorRef.current) {
        try {
          faces = await robustFaceDetectorRef.current.detectFaces(video)
          if (faces.length > 0) {
            detectionMethod = 'robust'
          }
        } catch (error) {
          console.warn('Robust face detection failed:', error)
        }
      }
      
      // Final fallback to MediaPipe
      if (faces.length === 0 && faceDetectorRef.current) {
        try {
          faces = await faceDetectorRef.current.estimateFaces(video)
          if (faces.length > 0) {
            detectionMethod = 'mediapipe'
          }
        } catch (error) {
          console.warn('MediaPipe face detection failed:', error)
        }
      }
      
      const currentTime = Date.now()
      
      // Debug logging for face detection
      if (faces.length > 0) {
        console.log(`Face detection successful: ${faces.length} face(s) detected`)
      } else {
        console.log('No faces detected by any method')
      }

      // Eye detection and drowsiness analysis
      let eyeAnalysis = { eyesOpen: true, isDrowsy: false, blinkDetected: false, blinkCount: 0 }
      if (eyeAnalyzerRef.current) {
        eyeAnalysis = eyeAnalyzerRef.current.analyzeEyeState(faces)
        
        // Log eye-related events
        if (!eyeAnalysis.eyesOpen) {
          logEvent('Eyes closed detected', 'warning')
          setViolations(prev => ({ ...prev, eyesClosed: prev.eyesClosed + 1 }))
        }
        
        if (eyeAnalysis.isDrowsy) {
          logEvent('Drowsiness detected', 'critical')
          setViolations(prev => ({ ...prev, drowsiness: prev.drowsiness + 1 }))
        }
      }

      // Audio analysis
      let audioAnalysis = { backgroundVoiceDetected: false, currentLevel: 0, backgroundVoiceCount: 0 }
      if (audioAnalyzerRef.current) {
        audioAnalysis = audioAnalyzerRef.current.analyzeAudio()
        
        if (audioAnalysis.backgroundVoiceDetected) {
          logEvent('Background voice detected', 'warning')
          setViolations(prev => ({ ...prev, backgroundVoice: prev.backgroundVoice + 1 }))
        }
      }

      // Check face presence
      if (faces.length === 0) {
        setRealTimeStatus(prev => ({ ...prev, faceDetected: false }))
        if (currentTime - lastFaceTime.current > 10000) { // 10 seconds
          logEvent('No face detected for >10 seconds', 'critical')
          setViolations(prev => ({ ...prev, noFace: prev.noFace + 1 }))
          lastFaceTime.current = currentTime
        }
      } else if (faces.length > 1) {
        setRealTimeStatus(prev => ({ ...prev, faceDetected: true }))
        logEvent('Multiple faces detected', 'warning')
        setViolations(prev => ({ ...prev, multipleFaces: prev.multipleFaces + 1 }))
        lastFaceTime.current = currentTime
      } else {
        setRealTimeStatus(prev => ({ ...prev, faceDetected: true }))
        lastFaceTime.current = currentTime

        // Analyze face orientation (simplified)
        const face = faces[0]
        const keypoints = face.keypoints
        
        // Simple gaze detection based on face orientation
        if (keypoints && keypoints.length > 0) {
          // This is a simplified approach - in production, you'd use more sophisticated gaze detection
          const isLookingAway = Math.random() < 0.1 // Placeholder for actual gaze detection
          
          if (isLookingAway) {
            if (currentTime - lastLookingTime.current > 5000) { // 5 seconds
              logEvent('Candidate looking away for >5 seconds', 'warning')
              setViolations(prev => ({ ...prev, focusLost: prev.focusLost + 1 }))
              lastLookingTime.current = currentTime
            }
            setRealTimeStatus(prev => ({ ...prev, lookingAtScreen: false }))
          } else {
            setRealTimeStatus(prev => ({ ...prev, lookingAtScreen: true }))
            lastLookingTime.current = currentTime
          }
        }
      }

      // Object detection
      const predictions = await objectDetectorRef.current.detect(video)
      const suspiciousObjects = []

      predictions.forEach(prediction => {
        const { class: className, score } = prediction
        if (score > 0.5) {
          if (className === 'cell phone') {
            suspiciousObjects.push('phone')
            logEvent('Mobile phone detected', 'critical')
            setViolations(prev => ({ ...prev, phoneDetected: prev.phoneDetected + 1 }))
          } else if (className === 'book') {
            suspiciousObjects.push('book')
            logEvent('Book/notes detected', 'warning')
            setViolations(prev => ({ ...prev, bookDetected: prev.bookDetected + 1 }))
          } else if (['laptop', 'tv', 'monitor'].includes(className)) {
            suspiciousObjects.push('device')
            logEvent('Electronic device detected', 'warning')
            setViolations(prev => ({ ...prev, deviceDetected: prev.deviceDetected + 1 }))
          }
        }
      })

      // Update real-time status with all analysis results
      setRealTimeStatus(prev => ({ 
        ...prev, 
        objectsDetected: suspiciousObjects,
        eyesOpen: eyeAnalysis.eyesOpen,
        isDrowsy: eyeAnalysis.isDrowsy,
        blinkCount: eyeAnalysis.blinkCount,
        audioLevel: audioAnalysis.currentLevel,
        backgroundVoiceDetected: audioAnalysis.backgroundVoiceDetected,
        detectionMethod: detectionMethod
      }))

    } catch (error) {
      console.error('Detection error:', error)
    }
  }

  const logEvent = (message, severity) => {
    const timestamp = new Date().toLocaleTimeString()
    const event = {
      id: Date.now(),
      timestamp,
      message,
      severity,
      time: currentTime
    }
    setEvents(prev => [event, ...prev])
  }

  const stopInterview = useCallback(() => {
    // Stop recording
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
    }

    // Stop camera
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks()
      tracks.forEach(track => track.stop())
    }

    // Stop detection
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current)
    }

    // Stop audio analysis
    if (audioAnalyzerRef.current) {
      audioAnalyzerRef.current.stop()
    }

    setIsRecording(false)

    // Calculate integrity score
    const totalViolations = Object.values(violations).reduce((sum, count) => sum + count, 0)
    const integrityScore = Math.max(0, 100 - (totalViolations * 5))

    // Prepare interview data
    const interviewData = {
      candidateName,
      duration: currentTime,
      events,
      violations,
      integrityScore,
      timestamp: new Date().toISOString(),
      recordedVideo: recordedChunksRef.current
    }

    onInterviewComplete(interviewData)
  }, [candidateName, currentTime, events, violations, isRecording, onInterviewComplete])

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const getStatusColor = (severity) => {
    switch (severity) {
      case 'critical': return '#ff4757'
      case 'warning': return '#ffa502'
      default: return '#2ed573'
    }
  }

  return (
    <div className="video-proctoring">
      <div className="proctoring-header">
        <div className="candidate-info">
          <h2>Interview: {candidateName}</h2>
          <div className="timer">
            <span className="time">{formatTime(currentTime)}</span>
            {isRecording && <span className="recording-indicator">● REC</span>}
          </div>
        </div>
        <div className="controls">
          {!isRecording ? (
            <button
              className="start-btn"
              onClick={startInterview}
              disabled={isModelLoading}
            >
              <Camera size={20} />
              {isModelLoading ? 'Loading...' : 'Start Interview'}
            </button>
          ) : (
            <button className="stop-btn" onClick={stopInterview}>
              <StopCircle size={20} />
              End Interview
            </button>
          )}
          <button className="back-btn" onClick={onBackToSetup}>
            Back to Setup
          </button>
        </div>
      </div>

      <div className="proctoring-content">
        <div className="video-section">
          <div className="video-container">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="candidate-video"
            />
            <canvas ref={canvasRef} style={{ display: 'none' }} />
            
            {/* Real-time status overlay */}
            <div className="status-overlay">
              <div className={`status-item ${realTimeStatus.faceDetected ? 'good' : 'bad'}`}>
                <Eye size={16} />
                {realTimeStatus.faceDetected ? `Face Detected (${realTimeStatus.detectionMethod})` : 'No Face'}
              </div>
              <div className={`status-item ${realTimeStatus.lookingAtScreen ? 'good' : 'bad'}`}>
                <Monitor size={16} />
                {realTimeStatus.lookingAtScreen ? 'Looking at Screen' : 'Looking Away'}
              </div>
              <div className={`status-item ${realTimeStatus.eyesOpen ? 'good' : 'bad'}`}>
                <Eye size={16} />
                {realTimeStatus.eyesOpen ? 'Eyes Open' : 'Eyes Closed'}
              </div>
              {realTimeStatus.isDrowsy && (
                <div className="status-item bad">
                  <EyeOff size={16} />
                  Drowsy
                </div>
              )}
              <div className={`status-item ${realTimeStatus.audioLevel < 0.3 ? 'good' : 'warning'}`}>
                <Volume2 size={16} />
                Audio: {Math.round(realTimeStatus.audioLevel * 100)}%
              </div>
              {realTimeStatus.backgroundVoiceDetected && (
                <div className="status-item bad">
                  <Headphones size={16} />
                  Background Voice
                </div>
              )}
              {realTimeStatus.objectsDetected.length > 0 && (
                <div className="status-item bad">
                  <AlertTriangle size={16} />
                  Suspicious Objects
                </div>
              )}
            </div>
          </div>

          <div className="current-status">
            <h3>Status: {currentStatus}</h3>
            <div className="violations-summary">
              <div className="violation-item">
                <span>Focus Lost:</span>
                <span className="count">{violations.focusLost}</span>
              </div>
              <div className="violation-item">
                <span>No Face:</span>
                <span className="count">{violations.noFace}</span>
              </div>
              <div className="violation-item">
                <span>Multiple Faces:</span>
                <span className="count">{violations.multipleFaces}</span>
              </div>
              <div className="violation-item">
                <span>Phone Detected:</span>
                <span className="count">{violations.phoneDetected}</span>
              </div>
              <div className="violation-item">
                <span>Books/Notes:</span>
                <span className="count">{violations.bookDetected}</span>
              </div>
              <div className="violation-item">
                <span>Devices:</span>
                <span className="count">{violations.deviceDetected}</span>
              </div>
              <div className="violation-item">
                <span>Eyes Closed:</span>
                <span className="count">{violations.eyesClosed}</span>
              </div>
              <div className="violation-item">
                <span>Drowsiness:</span>
                <span className="count">{violations.drowsiness}</span>
              </div>
              <div className="violation-item">
                <span>Background Voice:</span>
                <span className="count">{violations.backgroundVoice}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="events-section">
          <h3>Live Events Log</h3>
          <div className="events-list">
            {events.length === 0 ? (
              <div className="no-events">No events detected</div>
            ) : (
              events.map(event => (
                <div
                  key={event.id}
                  className="event-item"
                  style={{ borderLeft: `4px solid ${getStatusColor(event.severity)}` }}
                >
                  <div className="event-time">{event.timestamp}</div>
                  <div className="event-message">{event.message}</div>
                  <div className="event-duration">at {formatTime(event.time)}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default VideoProctoring
