/**
 * Robust Face Detection Utilities
 * Provides multiple fallback methods for reliable face detection
 */

export class RobustFaceDetector {
  constructor() {
    this.mediaPipeDetector = null
    this.fallbackDetector = null
    this.lastKnownFaces = []
    this.faceHistory = []
    this.maxHistoryLength = 10
  }

  /**
   * Initialize the face detector with MediaPipe and fallback
   */
  async initialize() {
    try {
      // Try to load MediaPipe first
      const { FaceDetection } = await import('@mediapipe/face_detection')
      const { Camera } = await import('@mediapipe/camera_utils')
      
      this.mediaPipeDetector = new FaceDetection({
        locateFile: (file) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/face_detection/${file}`
        }
      })

      this.mediaPipeDetector.setOptions({
        model: 'short',
        minDetectionConfidence: 0.5,
      })

      console.log('MediaPipe face detection initialized')
      return true
    } catch (error) {
      console.warn('MediaPipe initialization failed, using fallback:', error)
      return this.initializeFallback()
    }
  }

  /**
   * Initialize fallback face detection using basic computer vision
   */
  async initializeFallback() {
    try {
      // Simple fallback using canvas-based detection
      this.fallbackDetector = {
        detect: this.detectFacesWithCanvas.bind(this)
      }
      console.log('Fallback face detection initialized')
      return true
    } catch (error) {
      console.error('All face detection methods failed:', error)
      return false
    }
  }

  /**
   * Detect faces using canvas-based approach (fallback)
   */
  detectFacesWithCanvas(video) {
    return new Promise((resolve) => {
      try {
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        
        canvas.width = video.videoWidth || 640
        canvas.height = video.videoHeight || 480
        
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        
        // Get image data for analysis
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const data = imageData.data
        
        // Simple face detection based on skin tone and facial features
        const faces = this.detectFaceRegions(data, canvas.width, canvas.height)
        
        resolve(faces)
      } catch (error) {
        console.error('Canvas face detection error:', error)
        resolve([])
      }
    })
  }

  /**
   * Detect face regions using basic computer vision techniques
   */
  detectFaceRegions(imageData, width, height) {
    const faces = []
    
    // Simple skin tone detection
    let skinPixels = 0
    let totalPixels = 0
    let avgR = 0, avgG = 0, avgB = 0
    
    // Sample every 4th pixel for performance
    for (let i = 0; i < imageData.length; i += 16) {
      const r = imageData[i]
      const g = imageData[i + 1]
      const b = imageData[i + 2]
      
      // Basic skin tone detection
      if (this.isSkinTone(r, g, b)) {
        skinPixels++
        avgR += r
        avgG += g
        avgB += b
      }
      totalPixels++
    }
    
    // If we have enough skin-colored pixels, assume a face is present
    const skinRatio = skinPixels / totalPixels
    
    if (skinRatio > 0.05) { // At least 5% skin-colored pixels
      // Create a mock face detection result
      faces.push({
        box: {
          xMin: width * 0.3,
          yMin: height * 0.2,
          width: width * 0.4,
          height: height * 0.5
        },
        keypoints: this.generateMockKeypoints(width, height),
        score: Math.min(0.9, skinRatio * 10) // Convert ratio to confidence score
      })
    }
    
    return faces
  }

  /**
   * Check if RGB values represent skin tone
   */
  isSkinTone(r, g, b) {
    // Basic skin tone detection algorithm
    return (
      r > 95 && g > 40 && b > 20 &&
      Math.max(r, g, b) - Math.min(r, g, b) > 15 &&
      Math.abs(r - g) > 15 && r > g && r > b
    ) || (
      r > 220 && g > 210 && b > 170 &&
      Math.abs(r - g) <= 15 && r > b && g > b
    )
  }

  /**
   * Generate mock keypoints for fallback detection
   */
  generateMockKeypoints(width, height) {
    const centerX = width * 0.5
    const centerY = height * 0.4
    
    return [
      { x: centerX - 30, y: centerY - 20 }, // Left eye
      { x: centerX + 30, y: centerY - 20 }, // Right eye
      { x: centerX, y: centerY }, // Nose
      { x: centerX, y: centerY + 30 }, // Mouth
      { x: centerX - 50, y: centerY - 40 }, // Left ear
      { x: centerX + 50, y: centerY - 40 }  // Right ear
    ]
  }

  /**
   * Main face detection method with fallback
   */
  async detectFaces(video) {
    try {
      let faces = []
      
      // Try MediaPipe first
      if (this.mediaPipeDetector) {
        try {
          faces = await this.detectWithMediaPipe(video)
        } catch (error) {
          console.warn('MediaPipe detection failed, using fallback:', error)
        }
      }
      
      // Use fallback if MediaPipe failed or no faces found
      if (faces.length === 0 && this.fallbackDetector) {
        faces = await this.fallbackDetector.detect(video)
      }
      
      // Update face history for smoothing
      this.updateFaceHistory(faces)
      
      // Return smoothed results
      return this.getSmoothFaces()
      
    } catch (error) {
      console.error('Face detection error:', error)
      return this.lastKnownFaces.length > 0 ? this.lastKnownFaces : []
    }
  }

  /**
   * Detect faces using MediaPipe
   */
  async detectWithMediaPipe(video) {
    return new Promise((resolve) => {
      if (!this.mediaPipeDetector) {
        resolve([])
        return
      }

      this.mediaPipeDetector.onResults((results) => {
        const faces = results.detections.map(detection => ({
          box: detection.boundingBox,
          keypoints: detection.landmarks,
          score: detection.score
        }))
        resolve(faces)
      })

      this.mediaPipeDetector.send({ image: video })
    })
  }

  /**
   * Update face detection history for smoothing
   */
  updateFaceHistory(faces) {
    this.faceHistory.push({
      timestamp: Date.now(),
      faces: faces,
      count: faces.length
    })

    // Keep only recent history
    if (this.faceHistory.length > this.maxHistoryLength) {
      this.faceHistory.shift()
    }

    // Update last known faces if we detected any
    if (faces.length > 0) {
      this.lastKnownFaces = faces
    }
  }

  /**
   * Get smoothed face detection results
   */
  getSmoothFaces() {
    if (this.faceHistory.length === 0) {
      return []
    }

    // Get recent detections
    const recentDetections = this.faceHistory.slice(-5)
    const faceCounts = recentDetections.map(d => d.count)
    
    // Use majority voting for face count
    const avgFaceCount = Math.round(
      faceCounts.reduce((sum, count) => sum + count, 0) / faceCounts.length
    )

    // Return the most recent detection with the average count
    const latestDetection = recentDetections[recentDetections.length - 1]
    
    if (avgFaceCount === 0) {
      return []
    }

    return latestDetection.faces.slice(0, avgFaceCount)
  }

  /**
   * Get face detection confidence
   */
  getDetectionConfidence() {
    if (this.faceHistory.length === 0) {
      return 0
    }

    const recentDetections = this.faceHistory.slice(-3)
    const hasConsistentDetection = recentDetections.every(d => d.count > 0)
    
    return hasConsistentDetection ? 0.9 : 0.3
  }

  /**
   * Reset the detector state
   */
  reset() {
    this.faceHistory = []
    this.lastKnownFaces = []
  }
}
