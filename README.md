# Attendance Dashboard

A modern, responsive attendance dashboard with webcam streaming and capture functionality.

## Features

- **Webcam Integration**: Live video streaming with start/stop controls
- **Image Capture**: Capture photos from webcam for attendance verification
- **Recent Logs Table**: View recent attendance records with name, time-in, and status
- **Real-time Updates**: Live clock and dynamic status updates
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices
- **Modern UI**: Clean, professional interface using Tailwind CSS
- **Interactive Elements**: Hover effects, transitions, and micro-interactions
- **Keyboard Shortcuts**: Space to capture, Escape to stop camera

## Technologies Used

- **HTML5**: Semantic markup and video element
- **Tailwind CSS**: Utility-first CSS framework for styling
- **Vanilla JavaScript**: No dependencies, pure JS implementation
- **WebRTC API**: Camera access and media streaming

## File Structure

```
├── index.html          # Main HTML structure
├── styles.css          # Custom CSS styles and animations
├── script.js           # JavaScript functionality
└── README.md           # This file
```

## Getting Started

1. Open `index.html` in a modern web browser
2. Allow camera permissions when prompted
3. Click "Start Camera" to begin video streaming
4. Click "Capture" to take a photo and log attendance
5. View recent logs in the side panel

## Browser Compatibility

- Chrome 60+
- Firefox 55+
- Safari 11+
- Edge 79+

## Security Notes

- Camera access requires explicit user permission
- All processing is done client-side (no server uploads)
- Camera stream is automatically stopped when page is unloaded

## Keyboard Shortcuts

- **Space**: Capture image (when camera is active)
- **Escape**: Stop camera

## Features Breakdown

### Camera Controls
- Start/stop webcam streaming
- Visual status indicators
- Smooth transitions and animations

### Capture Functionality
- High-quality image capture
- Preview captured images
- Automatic attendance logging

### Logs Management
- Real-time log updates
- Color-coded status badges
- Refresh functionality with loading states

### Responsive Design
- Mobile-first approach
- Adaptive layouts
- Touch-friendly controls

## Customization

You can easily customize the dashboard by modifying:
- Color scheme in `styles.css`
- Layout structure in `index.html`
- Functionality in `script.js`

## License

This project is open source and available under the MIT License.
