/**
 * Audio Analysis Utilities
 * Detects background voices, noise levels, and audio anomalies
 */

export class AudioAnalyzer {
  constructor() {
    this.audioContext = null
    this.analyser = null
    this.microphone = null
    this.dataArray = null
    this.bufferLength = 0
    this.isAnalyzing = false
    this.baselineNoise = 0
    this.voiceDetectionThreshold = 0.1
    this.backgroundVoiceCount = 0
    this.lastVoiceDetection = 0
    this.audioHistory = []
    this.maxHistoryLength = 100 // Keep 100 samples
  }

  /**
   * Initialize audio analysis
   * @param {MediaStream} stream - Audio stream from getUserMedia
   * @returns {Promise<boolean>} Success status
   */
  async initialize(stream) {
    try {
      // Create audio context
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)()
      
      // Create analyser node
      this.analyser = this.audioContext.createAnalyser()
      this.analyser.fftSize = 2048
      this.bufferLength = this.analyser.frequencyBinCount
      this.dataArray = new Uint8Array(this.bufferLength)

      // Connect microphone to analyser
      this.microphone = this.audioContext.createMediaStreamSource(stream)
      this.microphone.connect(this.analyser)

      // Calibrate baseline noise level
      await this.calibrateBaseline()

      this.isAnalyzing = true
      return true
    } catch (error) {
      console.error('Error initializing audio analysis:', error)
      return false
    }
  }

  /**
   * Calibrate baseline noise level
   * @returns {Promise<void>}
   */
  async calibrateBaseline() {
    return new Promise((resolve) => {
      let samples = []
      const sampleCount = 30
      
      const collectSample = () => {
        if (samples.length < sampleCount) {
          const volume = this.getAudioLevel()
          samples.push(volume)
          setTimeout(collectSample, 100)
        } else {
          // Calculate average baseline
          this.baselineNoise = samples.reduce((sum, sample) => sum + sample, 0) / samples.length
          console.log('Baseline noise level calibrated:', this.baselineNoise)
          resolve()
        }
      }
      
      collectSample()
    })
  }

  /**
   * Get current audio level
   * @returns {number} Audio level (0-1)
   */
  getAudioLevel() {
    if (!this.analyser || !this.dataArray) return 0

    this.analyser.getByteFrequencyData(this.dataArray)
    
    let sum = 0
    for (let i = 0; i < this.bufferLength; i++) {
      sum += this.dataArray[i]
    }
    
    return sum / (this.bufferLength * 255) // Normalize to 0-1
  }

  /**
   * Analyze audio for voice patterns
   * @returns {Object} Analysis results
   */
  analyzeAudio() {
    if (!this.isAnalyzing) {
      return {
        currentLevel: 0,
        backgroundVoiceDetected: false,
        noiseLevel: 'normal',
        backgroundVoiceCount: this.backgroundVoiceCount
      }
    }

    const currentLevel = this.getAudioLevel()
    const timestamp = Date.now()

    // Add to history
    this.audioHistory.push({
      timestamp,
      level: currentLevel,
      aboveBaseline: currentLevel > this.baselineNoise + this.voiceDetectionThreshold
    })

    // Keep only recent history
    if (this.audioHistory.length > this.maxHistoryLength) {
      this.audioHistory.shift()
    }

    // Detect background voices
    let backgroundVoiceDetected = false
    
    // Check for sustained audio above baseline
    const recentSamples = this.audioHistory.slice(-10) // Last 10 samples
    const sustainedAudio = recentSamples.filter(sample => sample.aboveBaseline).length >= 7

    if (sustainedAudio && (timestamp - this.lastVoiceDetection > 5000)) {
      // Detect if this might be background voice vs candidate speaking
      const isLikelyBackgroundVoice = this.detectBackgroundVoice(recentSamples)
      
      if (isLikelyBackgroundVoice) {
        backgroundVoiceDetected = true
        this.backgroundVoiceCount++
        this.lastVoiceDetection = timestamp
      }
    }

    // Determine noise level
    let noiseLevel = 'normal'
    if (currentLevel > this.baselineNoise * 3) {
      noiseLevel = 'high'
    } else if (currentLevel > this.baselineNoise * 2) {
      noiseLevel = 'elevated'
    } else if (currentLevel < this.baselineNoise * 0.5) {
      noiseLevel = 'low'
    }

    return {
      currentLevel,
      backgroundVoiceDetected,
      noiseLevel,
      backgroundVoiceCount: this.backgroundVoiceCount,
      baselineNoise: this.baselineNoise,
      sustainedAudio
    }
  }

  /**
   * Detect if audio pattern suggests background voice
   * @param {Array} samples - Recent audio samples
   * @returns {boolean} Whether background voice is likely
   */
  detectBackgroundVoice(samples) {
    if (samples.length < 5) return false

    // Simple heuristic: background voices often have different patterns
    // than direct speech into microphone
    const levels = samples.map(s => s.level)
    const avgLevel = levels.reduce((sum, level) => sum + level, 0) / levels.length
    
    // Check for irregular patterns that might indicate distant/background audio
    const variance = levels.reduce((sum, level) => sum + Math.pow(level - avgLevel, 2), 0) / levels.length
    
    // Background voices typically have higher variance and lower average levels
    // compared to direct speech
    return variance > 0.01 && avgLevel < this.baselineNoise * 2.5
  }

  /**
   * Get frequency analysis for more detailed audio detection
   * @returns {Object} Frequency analysis
   */
  getFrequencyAnalysis() {
    if (!this.analyser || !this.dataArray) return null

    this.analyser.getByteFrequencyData(this.dataArray)
    
    // Analyze different frequency ranges
    const lowFreq = this.dataArray.slice(0, 85).reduce((sum, val) => sum + val, 0) / 85 // 0-4kHz
    const midFreq = this.dataArray.slice(85, 255).reduce((sum, val) => sum + val, 0) / 170 // 4-12kHz
    const highFreq = this.dataArray.slice(255, 512).reduce((sum, val) => sum + val, 0) / 257 // 12-24kHz

    return {
      low: lowFreq / 255,
      mid: midFreq / 255,
      high: highFreq / 255,
      dominant: lowFreq > midFreq && lowFreq > highFreq ? 'low' : 
                midFreq > highFreq ? 'mid' : 'high'
    }
  }

  /**
   * Stop audio analysis
   */
  stop() {
    this.isAnalyzing = false
    
    if (this.microphone) {
      this.microphone.disconnect()
      this.microphone = null
    }
    
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close()
      this.audioContext = null
    }
    
    this.analyser = null
    this.dataArray = null
  }

  /**
   * Reset analysis state
   */
  reset() {
    this.backgroundVoiceCount = 0
    this.lastVoiceDetection = 0
    this.audioHistory = []
    this.baselineNoise = 0
  }

  /**
   * Get audio quality assessment
   * @returns {string} Quality level
   */
  getAudioQuality() {
    const currentLevel = this.getAudioLevel()
    
    if (currentLevel < 0.01) return 'Very Low'
    if (currentLevel < 0.05) return 'Low'
    if (currentLevel < 0.3) return 'Good'
    if (currentLevel < 0.7) return 'High'
    return 'Very High'
  }
}
