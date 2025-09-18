# TuteDude Video Proctoring System

A comprehensive AI-powered video proctoring system for online interviews built with React + Vite. This system uses computer vision and machine learning to monitor candidate behavior during interviews and generate detailed integrity reports.

## 🎯 Features

### Core Functionality
- **Real-time Video Monitoring**: Live video capture and analysis during interviews
- **Focus Detection**: Monitors if candidate is looking at the screen using face landmark detection
- **Face Presence Tracking**: Detects when no face is present or multiple faces appear
- **Object Detection**: Identifies prohibited items (phones, books, electronic devices)
- **Event Logging**: Real-time logging of all suspicious activities with timestamps
- **Integrity Scoring**: Automated scoring system based on violations detected

### Advanced Features
- **Beautiful Modern UI**: Professional, responsive interface with glassmorphism design
- **Real-time Status Overlay**: Live status indicators on video feed
- **Comprehensive Reports**: Detailed PDF and CSV reports with visualizations
- **Interactive Dashboard**: Multi-tab interface for analyzing interview data
- **Video Recording**: Complete interview recording with synchronized event data

## 🛠️ Technology Stack

- **Frontend**: React 18 + Vite
- **AI/ML**: TensorFlow.js, MediaPipe Face Detection, COCO-SSD Object Detection
- **UI Components**: Lucide React Icons
- **Styling**: Modern CSS with CSS Grid and Flexbox
- **Reports**: jsPDF for PDF generation, HTML2Canvas for visualizations

## 📦 Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Modern web browser with camera access
- Stable internet connection

### Installation Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd video-proctoring-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Open in browser**
   - Navigate to `http://localhost:5173`
   - Allow camera and microphone permissions when prompted

## 🚀 Usage Instructions

### Starting an Interview

1. **Setup Phase**
   - Enter the candidate's full name
   - Click "Start Interview" to proceed

2. **Interview Phase**
   - The system will request camera/microphone permissions
   - AI models will load (may take 30-60 seconds on first run)
   - Click "Start Interview" to begin monitoring
   - The system will automatically:
     - Record the video session
     - Monitor face presence and orientation
     - Detect prohibited objects
     - Log all events with timestamps

3. **Monitoring Dashboard**
   - Real-time status indicators show current detection status
   - Live event log displays all flagged activities
   - Violation counters track different types of infractions

4. **Ending the Interview**
   - Click "End Interview" to stop monitoring
   - System generates comprehensive report automatically

### Viewing Reports

The dashboard provides three main views:

1. **Overview**: Visual integrity score with breakdown
2. **Violations**: Detailed violation statistics by category
3. **Event Log**: Chronological timeline of all detected events

### Exporting Data

- **PDF Report**: Complete formatted report with all details
- **CSV Export**: Raw data for further analysis
- Both exports include candidate info, scores, and violation details

## 🔍 Detection Capabilities

### Focus & Attention Monitoring
- **Looking Away**: Flags when candidate looks away from screen for >5 seconds
- **No Face Detected**: Alerts when no face is visible for >10 seconds
- **Multiple Faces**: Detects presence of additional people in frame

### Object Detection
- **Mobile Phones**: Identifies smartphones in the video feed
- **Books/Notes**: Detects paper materials and notebooks
- **Electronic Devices**: Flags laptops, tablets, and other devices

### Integrity Scoring
- Base score: 100 points
- Deductions: 5 points per violation
- Final score determines integrity rating:
  - 90-100: Excellent
  - 80-89: Good
  - 70-79: Fair
  - 60-69: Poor
  - <60: Critical

## 🎨 UI/UX Features

- **Modern Design**: Glassmorphism effects with gradient backgrounds
- **Responsive Layout**: Works on desktop, tablet, and mobile devices
- **Real-time Feedback**: Live status indicators and event notifications
- **Professional Reports**: Clean, formatted PDF reports
- **Intuitive Navigation**: Simple three-step workflow

## 🔧 Configuration

### Model Settings
The system uses pre-trained models that load automatically:
- **Face Detection**: MediaPipe Face Mesh for accurate face tracking
- **Object Detection**: COCO-SSD for identifying prohibited items

### Detection Thresholds
Current thresholds (configurable in code):
- Focus lost threshold: 5 seconds
- No face threshold: 10 seconds
- Object detection confidence: 50%
- Detection frequency: Every 1 second

## 📊 Performance Considerations

- **Initial Load**: First-time model loading may take 30-60 seconds
- **Browser Requirements**: Modern browser with WebRTC support
- **Camera Quality**: Higher resolution cameras provide better detection accuracy
- **Processing Power**: Real-time analysis requires decent CPU performance

## 🔒 Privacy & Security

- **Local Processing**: All AI processing happens in the browser
- **No Cloud Upload**: Video data stays on the user's device
- **Temporary Storage**: Recorded videos are stored temporarily in browser memory
- **User Consent**: Explicit camera/microphone permission required

## 🐛 Troubleshooting

### Common Issues

1. **Camera Not Working**
   - Check browser permissions
   - Ensure camera is not used by other applications
   - Try refreshing the page

2. **Models Not Loading**
   - Check internet connection
   - Clear browser cache
   - Try a different browser

3. **Poor Detection Accuracy**
   - Ensure good lighting conditions
   - Position camera at eye level
   - Minimize background distractions

## 🚀 Deployment

### Build for Production
```bash
npm run build
```

### Deploy to Netlify/Vercel
The built files in the `dist` folder can be deployed to any static hosting service.

## 📈 Future Enhancements

- Eye closure/drowsiness detection
- Audio analysis for background voices
- Advanced gaze tracking
- Real-time alerts for interviewers
- Backend integration for data persistence
- Multi-language support

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- TensorFlow.js team for the ML models
- MediaPipe for face detection capabilities
- React and Vite communities for the excellent development tools

---

**Note**: This system is designed for educational and demonstration purposes. For production use in actual interviews, ensure compliance with privacy laws and obtain proper consent from all participants.
