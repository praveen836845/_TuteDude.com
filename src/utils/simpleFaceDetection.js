/**
 * Simple and Reliable Face Detection
 * Uses basic computer vision techniques for consistent face detection
 */

export class SimpleFaceDetector {
  constructor() {
    this.faceHistory = []
    this.maxHistoryLength = 5
    this.skinToneThreshold = 0.03 // 3% of pixels should be skin-toned
    this.motionThreshold = 10 // Minimum motion to consider as face movement
    this.lastFrame = null
  }

  /**
   * Main face detection method
   */
  async detectFaces(video) {
    try {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      
      // Set canvas size
      canvas.width = Math.min(video.videoWidth || 640, 320) // Reduce size for performance
      canvas.height = Math.min(video.videoHeight || 480, 240)
      
      // Draw video frame
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      
      // Get image data
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      
      // Detect faces using multiple methods
      const skinDetection = this.detectBySkinTone(imageData, canvas.width, canvas.height)
      const motionDetection = this.detectByMotion(imageData, canvas.width, canvas.height)
      const edgeDetection = this.detectByEdges(imageData, canvas.width, canvas.height)
      
      // Combine detection results
      const faces = this.combineFaceDetections(skinDetection, motionDetection, edgeDetection, canvas.width, canvas.height)
      
      // Update history and smooth results
      this.updateHistory(faces)
      
      // Store current frame for motion detection
      this.lastFrame = imageData
      
      return this.getSmoothedFaces()
      
    } catch (error) {
      console.error('Simple face detection error:', error)
      return []
    }
  }

  /**
   * Detect faces based on skin tone
   */
  detectBySkinTone(imageData, width, height) {
    const data = imageData.data
    let skinPixels = 0
    let totalPixels = 0
    let skinRegions = []
    
    // Create a grid to track skin regions
    const gridSize = 20
    const gridWidth = Math.ceil(width / gridSize)
    const gridHeight = Math.ceil(height / gridSize)
    const skinGrid = new Array(gridWidth * gridHeight).fill(0)
    
    // Sample pixels and detect skin tone
    for (let y = 0; y < height; y += 2) {
      for (let x = 0; x < width; x += 2) {
        const i = (y * width + x) * 4
        const r = data[i]
        const g = data[i + 1]
        const b = data[i + 2]
        
        if (this.isSkinTone(r, g, b)) {
          skinPixels++
          
          // Mark grid cell as having skin
          const gridX = Math.floor(x / gridSize)
          const gridY = Math.floor(y / gridSize)
          const gridIndex = gridY * gridWidth + gridX
          if (gridIndex < skinGrid.length) {
            skinGrid[gridIndex]++
          }
        }
        totalPixels++
      }
    }
    
    const skinRatio = skinPixels / totalPixels
    
    // Find concentrated skin regions
    if (skinRatio > this.skinToneThreshold) {
      const faceRegions = this.findFaceRegions(skinGrid, gridWidth, gridHeight, gridSize)
      return faceRegions.map(region => ({
        method: 'skin',
        confidence: Math.min(0.9, skinRatio * 20),
        box: region
      }))
    }
    
    return []
  }

  /**
   * Detect faces based on motion
   */
  detectByMotion(imageData, width, height) {
    if (!this.lastFrame) return []
    
    const data = imageData.data
    const lastData = this.lastFrame.data
    let motionPixels = 0
    let totalPixels = 0
    
    // Detect motion in face region (upper 2/3 of frame)
    const faceHeight = Math.floor(height * 0.67)
    
    for (let y = 0; y < faceHeight; y += 3) {
      for (let x = 0; x < width; x += 3) {
        const i = (y * width + x) * 4
        
        const rDiff = Math.abs(data[i] - lastData[i])
        const gDiff = Math.abs(data[i + 1] - lastData[i + 1])
        const bDiff = Math.abs(data[i + 2] - lastData[i + 2])
        
        const totalDiff = rDiff + gDiff + bDiff
        
        if (totalDiff > this.motionThreshold) {
          motionPixels++
        }
        totalPixels++
      }
    }
    
    const motionRatio = motionPixels / totalPixels
    
    if (motionRatio > 0.01 && motionRatio < 0.3) { // Some motion but not too much
      return [{
        method: 'motion',
        confidence: Math.min(0.8, motionRatio * 40),
        box: {
          x: width * 0.25,
          y: height * 0.15,
          width: width * 0.5,
          height: height * 0.5
        }
      }]
    }
    
    return []
  }

  /**
   * Detect faces based on edge detection
   */
  detectByEdges(imageData, width, height) {
    const data = imageData.data
    let edgePixels = 0
    let totalPixels = 0
    
    // Simple edge detection in face region
    for (let y = 1; y < height - 1; y += 2) {
      for (let x = 1; x < width - 1; x += 2) {
        const i = (y * width + x) * 4
        
        // Get surrounding pixels
        const center = this.getGrayValue(data[i], data[i + 1], data[i + 2])
        const right = this.getGrayValue(data[i + 4], data[i + 5], data[i + 6])
        const bottom = this.getGrayValue(data[i + width * 4], data[i + width * 4 + 1], data[i + width * 4 + 2])
        
        // Calculate gradient
        const gradientX = Math.abs(right - center)
        const gradientY = Math.abs(bottom - center)
        const gradient = gradientX + gradientY
        
        if (gradient > 30) {
          edgePixels++
        }
        totalPixels++
      }
    }
    
    const edgeRatio = edgePixels / totalPixels
    
    if (edgeRatio > 0.05 && edgeRatio < 0.25) { // Moderate edge density
      return [{
        method: 'edges',
        confidence: Math.min(0.7, edgeRatio * 10),
        box: {
          x: width * 0.3,
          y: height * 0.2,
          width: width * 0.4,
          height: height * 0.4
        }
      }]
    }
    
    return []
  }

  /**
   * Check if RGB values represent skin tone
   */
  isSkinTone(r, g, b) {
    // Multiple skin tone detection algorithms
    const method1 = (
      r > 95 && g > 40 && b > 20 &&
      Math.max(r, g, b) - Math.min(r, g, b) > 15 &&
      Math.abs(r - g) > 15 && r > g && r > b
    )
    
    const method2 = (
      r > 220 && g > 210 && b > 170 &&
      Math.abs(r - g) <= 15 && r > b && g > b
    )
    
    const method3 = (
      r > 60 && r < 255 && g > 40 && g < 255 && b > 20 && b < 255 &&
      r > g && r > b && (r - g) > 10
    )
    
    return method1 || method2 || method3
  }

  /**
   * Convert RGB to grayscale
   */
  getGrayValue(r, g, b) {
    return 0.299 * r + 0.587 * g + 0.114 * b
  }

  /**
   * Find face regions from skin grid
   */
  findFaceRegions(skinGrid, gridWidth, gridHeight, gridSize) {
    const regions = []
    const visited = new Array(skinGrid.length).fill(false)
    
    for (let i = 0; i < skinGrid.length; i++) {
      if (skinGrid[i] > 5 && !visited[i]) { // Threshold for skin density
        const region = this.floodFill(skinGrid, visited, i, gridWidth, gridHeight)
        
        if (region.length > 3) { // Minimum region size
          const bounds = this.getRegionBounds(region, gridWidth, gridSize)
          regions.push(bounds)
        }
      }
    }
    
    return regions
  }

  /**
   * Flood fill algorithm to find connected skin regions
   */
  floodFill(grid, visited, start, gridWidth, gridHeight) {
    const region = []
    const stack = [start]
    
    while (stack.length > 0) {
      const current = stack.pop()
      
      if (visited[current] || grid[current] < 5) continue
      
      visited[current] = true
      region.push(current)
      
      // Add neighbors
      const x = current % gridWidth
      const y = Math.floor(current / gridWidth)
      
      const neighbors = [
        { x: x - 1, y: y }, { x: x + 1, y: y },
        { x: x, y: y - 1 }, { x: x, y: y + 1 }
      ]
      
      neighbors.forEach(neighbor => {
        if (neighbor.x >= 0 && neighbor.x < gridWidth && 
            neighbor.y >= 0 && neighbor.y < gridHeight) {
          const neighborIndex = neighbor.y * gridWidth + neighbor.x
          if (!visited[neighborIndex]) {
            stack.push(neighborIndex)
          }
        }
      })
    }
    
    return region
  }

  /**
   * Get bounding box for a region
   */
  getRegionBounds(region, gridWidth, gridSize) {
    let minX = Infinity, minY = Infinity
    let maxX = -Infinity, maxY = -Infinity
    
    region.forEach(index => {
      const x = index % gridWidth
      const y = Math.floor(index / gridWidth)
      
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x)
      minY = Math.min(minY, y)
      maxY = Math.max(maxY, y)
    })
    
    return {
      x: minX * gridSize,
      y: minY * gridSize,
      width: (maxX - minX + 1) * gridSize,
      height: (maxY - minY + 1) * gridSize
    }
  }

  /**
   * Combine different detection methods
   */
  combineFaceDetections(skinDetection, motionDetection, edgeDetection, width, height) {
    const allDetections = [...skinDetection, ...motionDetection, ...edgeDetection]
    
    if (allDetections.length === 0) return []
    
    // Calculate combined confidence
    const totalConfidence = allDetections.reduce((sum, det) => sum + det.confidence, 0)
    const avgConfidence = totalConfidence / allDetections.length
    
    // If we have multiple detections, we're more confident there's a face
    const finalConfidence = Math.min(0.95, avgConfidence * (1 + allDetections.length * 0.1))
    
    // Return a single face detection result
    return [{
      box: this.getAverageBox(allDetections, width, height),
      keypoints: this.generateKeypoints(width, height),
      score: finalConfidence
    }]
  }

  /**
   * Get average bounding box from multiple detections
   */
  getAverageBox(detections, width, height) {
    if (detections.length === 0) {
      return {
        x: width * 0.3,
        y: height * 0.2,
        width: width * 0.4,
        height: height * 0.5
      }
    }
    
    const avgX = detections.reduce((sum, det) => sum + det.box.x, 0) / detections.length
    const avgY = detections.reduce((sum, det) => sum + det.box.y, 0) / detections.length
    const avgWidth = detections.reduce((sum, det) => sum + det.box.width, 0) / detections.length
    const avgHeight = detections.reduce((sum, det) => sum + det.box.height, 0) / detections.length
    
    return {
      x: avgX,
      y: avgY,
      width: avgWidth,
      height: avgHeight
    }
  }

  /**
   * Generate mock keypoints for compatibility
   */
  generateKeypoints(width, height) {
    const centerX = width * 0.5
    const centerY = height * 0.4
    
    return [
      { x: centerX - 30, y: centerY - 20 }, // Left eye
      { x: centerX + 30, y: centerY - 20 }, // Right eye
      { x: centerX, y: centerY }, // Nose
      { x: centerX, y: centerY + 30 }, // Mouth
    ]
  }

  /**
   * Update detection history
   */
  updateHistory(faces) {
    this.faceHistory.push({
      timestamp: Date.now(),
      faces: faces,
      count: faces.length
    })
    
    if (this.faceHistory.length > this.maxHistoryLength) {
      this.faceHistory.shift()
    }
  }

  /**
   * Get smoothed face detection results
   */
  getSmoothedFaces() {
    if (this.faceHistory.length === 0) return []
    
    // Use majority voting for the last few detections
    const recentHistory = this.faceHistory.slice(-3)
    const faceCounts = recentHistory.map(h => h.count)
    const avgCount = Math.round(faceCounts.reduce((sum, count) => sum + count, 0) / faceCounts.length)
    
    if (avgCount === 0) return []
    
    // Return the most recent detection
    const latest = this.faceHistory[this.faceHistory.length - 1]
    return latest.faces.slice(0, avgCount)
  }

  /**
   * Reset detector state
   */
  reset() {
    this.faceHistory = []
    this.lastFrame = null
  }
}
