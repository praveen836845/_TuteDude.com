/**
 * Eye Detection and Drowsiness Analysis Utilities
 * Uses face landmarks to detect eye closure and drowsiness patterns
 */

export class EyeDetectionAnalyzer {
  constructor() {
    this.eyeClosureHistory = []
    this.blinkCount = 0
    this.drowsinessScore = 0
    this.lastBlinkTime = Date.now()
    this.eyeClosureThreshold = 0.25 // Threshold for determining if eyes are closed
    this.drowsinessThreshold = 0.7 // Threshold for drowsiness detection
    this.maxHistoryLength = 30 // Keep last 30 measurements (30 seconds at 1Hz)
  }

  /**
   * Calculate Eye Aspect Ratio (EAR) for drowsiness detection
   * @param {Array} eyeLandmarks - Array of eye landmark points
   * @returns {number} Eye aspect ratio
   */
  calculateEAR(eyeLandmarks) {
    if (!eyeLandmarks || eyeLandmarks.length < 6) return 1.0

    // Calculate vertical distances
    const vertical1 = this.euclideanDistance(eyeLandmarks[1], eyeLandmarks[5])
    const vertical2 = this.euclideanDistance(eyeLandmarks[2], eyeLandmarks[4])
    
    // Calculate horizontal distance
    const horizontal = this.euclideanDistance(eyeLandmarks[0], eyeLandmarks[3])
    
    // Calculate EAR
    const ear = (vertical1 + vertical2) / (2.0 * horizontal)
    return ear
  }

  /**
   * Calculate Euclidean distance between two points
   * @param {Object} point1 - First point with x, y coordinates
   * @param {Object} point2 - Second point with x, y coordinates
   * @returns {number} Distance between points
   */
  euclideanDistance(point1, point2) {
    const dx = point1.x - point2.x
    const dy = point1.y - point2.y
    return Math.sqrt(dx * dx + dy * dy)
  }

  /**
   * Extract eye landmarks from face detection results
   * @param {Array} faces - Face detection results
   * @returns {Object} Left and right eye landmarks
   */
  extractEyeLandmarks(faces) {
    if (!faces || faces.length === 0) return null

    const face = faces[0]
    if (!face.keypoints) return null

    // MediaPipe face mesh eye landmark indices
    const leftEyeIndices = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246]
    const rightEyeIndices = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398]

    const leftEye = leftEyeIndices.map(index => face.keypoints[index]).filter(point => point)
    const rightEye = rightEyeIndices.map(index => face.keypoints[index]).filter(point => point)

    return { leftEye, rightEye }
  }

  /**
   * Analyze eye state and detect drowsiness
   * @param {Array} faces - Face detection results
   * @returns {Object} Analysis results
   */
  analyzeEyeState(faces) {
    const eyeLandmarks = this.extractEyeLandmarks(faces)
    
    if (!eyeLandmarks) {
      return {
        eyesOpen: true,
        isDrowsy: false,
        blinkDetected: false,
        drowsinessScore: 0,
        blinkCount: this.blinkCount
      }
    }

    const { leftEye, rightEye } = eyeLandmarks

    // Calculate EAR for both eyes
    const leftEAR = this.calculateEAR(leftEye.slice(0, 6)) // Use first 6 points for simplified EAR
    const rightEAR = this.calculateEAR(rightEye.slice(0, 6))
    const avgEAR = (leftEAR + rightEAR) / 2.0

    // Determine if eyes are closed
    const eyesClosed = avgEAR < this.eyeClosureThreshold

    // Track eye closure history
    this.eyeClosureHistory.push({
      timestamp: Date.now(),
      ear: avgEAR,
      closed: eyesClosed
    })

    // Keep only recent history
    if (this.eyeClosureHistory.length > this.maxHistoryLength) {
      this.eyeClosureHistory.shift()
    }

    // Detect blinks
    let blinkDetected = false
    if (this.eyeClosureHistory.length >= 3) {
      const recent = this.eyeClosureHistory.slice(-3)
      // Blink pattern: open -> closed -> open
      if (!recent[0].closed && recent[1].closed && !recent[2].closed) {
        blinkDetected = true
        this.blinkCount++
        this.lastBlinkTime = Date.now()
      }
    }

    // Calculate drowsiness score based on recent eye closure patterns
    const recentClosures = this.eyeClosureHistory.filter(entry => entry.closed).length
    this.drowsinessScore = recentClosures / this.eyeClosureHistory.length

    const isDrowsy = this.drowsinessScore > this.drowsinessThreshold

    return {
      eyesOpen: !eyesClosed,
      isDrowsy,
      blinkDetected,
      drowsinessScore: this.drowsinessScore,
      blinkCount: this.blinkCount,
      avgEAR,
      timeSinceLastBlink: Date.now() - this.lastBlinkTime
    }
  }

  /**
   * Reset the analyzer state
   */
  reset() {
    this.eyeClosureHistory = []
    this.blinkCount = 0
    this.drowsinessScore = 0
    this.lastBlinkTime = Date.now()
  }

  /**
   * Get drowsiness level description
   * @returns {string} Drowsiness level
   */
  getDrowsinessLevel() {
    if (this.drowsinessScore < 0.3) return 'Alert'
    if (this.drowsinessScore < 0.5) return 'Slightly Drowsy'
    if (this.drowsinessScore < 0.7) return 'Moderately Drowsy'
    return 'Very Drowsy'
  }
}
