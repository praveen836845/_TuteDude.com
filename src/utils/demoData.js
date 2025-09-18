/**
 * Demo Data Generator for Sample Proctoring Report
 * Creates realistic sample data for demonstration purposes
 */

export const generateSampleInterviewData = (candidateName = "John Doe") => {
  const startTime = new Date()
  startTime.setMinutes(startTime.getMinutes() - 45) // 45 minutes ago

  const events = [
    {
      id: 1,
      timestamp: new Date(startTime.getTime() + 5 * 60000).toLocaleTimeString(),
      message: "Interview started successfully",
      severity: "info",
      time: 0
    },
    {
      id: 2,
      timestamp: new Date(startTime.getTime() + 8 * 60000).toLocaleTimeString(),
      message: "Candidate looking away for >5 seconds",
      severity: "warning",
      time: 180
    },
    {
      id: 3,
      timestamp: new Date(startTime.getTime() + 12 * 60000).toLocaleTimeString(),
      message: "Mobile phone detected",
      severity: "critical",
      time: 420
    },
    {
      id: 4,
      timestamp: new Date(startTime.getTime() + 18 * 60000).toLocaleTimeString(),
      message: "No face detected for >10 seconds",
      severity: "critical",
      time: 780
    },
    {
      id: 5,
      timestamp: new Date(startTime.getTime() + 22 * 60000).toLocaleTimeString(),
      message: "Background voice detected",
      severity: "warning",
      time: 1020
    },
    {
      id: 6,
      timestamp: new Date(startTime.getTime() + 28 * 60000).toLocaleTimeString(),
      message: "Drowsiness detected",
      severity: "warning",
      time: 1380
    },
    {
      id: 7,
      timestamp: new Date(startTime.getTime() + 35 * 60000).toLocaleTimeString(),
      message: "Book/notes detected",
      severity: "warning",
      time: 1800
    },
    {
      id: 8,
      timestamp: new Date(startTime.getTime() + 40 * 60000).toLocaleTimeString(),
      message: "Multiple faces detected",
      severity: "warning",
      time: 2100
    }
  ]

  const violations = {
    focusLost: 3,
    noFace: 2,
    multipleFaces: 1,
    phoneDetected: 1,
    bookDetected: 1,
    deviceDetected: 0,
    eyesClosed: 4,
    drowsiness: 2,
    backgroundVoice: 1
  }

  const totalViolations = Object.values(violations).reduce((sum, count) => sum + count, 0)
  const integrityScore = Math.max(0, 100 - (totalViolations * 5))

  return {
    candidateName,
    duration: 2700, // 45 minutes in seconds
    events,
    violations,
    integrityScore,
    timestamp: startTime.toISOString(),
    recordedVideo: [] // Empty for demo
  }
}

export const generateExcellentInterviewData = (candidateName = "Jane Smith") => {
  const startTime = new Date()
  startTime.setMinutes(startTime.getMinutes() - 30) // 30 minutes ago

  const events = [
    {
      id: 1,
      timestamp: new Date(startTime.getTime() + 2 * 60000).toLocaleTimeString(),
      message: "Interview started successfully",
      severity: "info",
      time: 0
    }
  ]

  const violations = {
    focusLost: 0,
    noFace: 0,
    multipleFaces: 0,
    phoneDetected: 0,
    bookDetected: 0,
    deviceDetected: 0,
    eyesClosed: 0,
    drowsiness: 0,
    backgroundVoice: 0
  }

  const integrityScore = 100

  return {
    candidateName,
    duration: 1800, // 30 minutes in seconds
    events,
    violations,
    integrityScore,
    timestamp: startTime.toISOString(),
    recordedVideo: [] // Empty for demo
  }
}

export const generatePoorInterviewData = (candidateName = "Bob Johnson") => {
  const startTime = new Date()
  startTime.setMinutes(startTime.getMinutes() - 25) // 25 minutes ago

  const events = [
    {
      id: 1,
      timestamp: new Date(startTime.getTime() + 2 * 60000).toLocaleTimeString(),
      message: "Interview started successfully",
      severity: "info",
      time: 0
    },
    {
      id: 2,
      timestamp: new Date(startTime.getTime() + 3 * 60000).toLocaleTimeString(),
      message: "Mobile phone detected",
      severity: "critical",
      time: 60
    },
    {
      id: 3,
      timestamp: new Date(startTime.getTime() + 5 * 60000).toLocaleTimeString(),
      message: "Candidate looking away for >5 seconds",
      severity: "warning",
      time: 180
    },
    {
      id: 4,
      timestamp: new Date(startTime.getTime() + 7 * 60000).toLocaleTimeString(),
      message: "No face detected for >10 seconds",
      severity: "critical",
      time: 300
    },
    {
      id: 5,
      timestamp: new Date(startTime.getTime() + 9 * 60000).toLocaleTimeString(),
      message: "Multiple faces detected",
      severity: "warning",
      time: 420
    },
    {
      id: 6,
      timestamp: new Date(startTime.getTime() + 11 * 60000).toLocaleTimeString(),
      message: "Book/notes detected",
      severity: "warning",
      time: 540
    },
    {
      id: 7,
      timestamp: new Date(startTime.getTime() + 13 * 60000).toLocaleTimeString(),
      message: "Background voice detected",
      severity: "warning",
      time: 660
    },
    {
      id: 8,
      timestamp: new Date(startTime.getTime() + 15 * 60000).toLocaleTimeString(),
      message: "Electronic device detected",
      severity: "warning",
      time: 780
    },
    {
      id: 9,
      timestamp: new Date(startTime.getTime() + 17 * 60000).toLocaleTimeString(),
      message: "Drowsiness detected",
      severity: "warning",
      time: 900
    },
    {
      id: 10,
      timestamp: new Date(startTime.getTime() + 19 * 60000).toLocaleTimeString(),
      message: "Eyes closed detected",
      severity: "warning",
      time: 1020
    },
    {
      id: 11,
      timestamp: new Date(startTime.getTime() + 21 * 60000).toLocaleTimeString(),
      message: "Candidate looking away for >5 seconds",
      severity: "warning",
      time: 1140
    },
    {
      id: 12,
      timestamp: new Date(startTime.getTime() + 23 * 60000).toLocaleTimeString(),
      message: "Mobile phone detected",
      severity: "critical",
      time: 1260
    }
  ]

  const violations = {
    focusLost: 6,
    noFace: 3,
    multipleFaces: 2,
    phoneDetected: 3,
    bookDetected: 2,
    deviceDetected: 1,
    eyesClosed: 8,
    drowsiness: 4,
    backgroundVoice: 3
  }

  const totalViolations = Object.values(violations).reduce((sum, count) => sum + count, 0)
  const integrityScore = Math.max(0, 100 - (totalViolations * 3)) // Less penalty for demo

  return {
    candidateName,
    duration: 1500, // 25 minutes in seconds
    events,
    violations,
    integrityScore,
    timestamp: startTime.toISOString(),
    recordedVideo: [] // Empty for demo
  }
}
