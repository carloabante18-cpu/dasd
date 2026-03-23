// Attendance Dashboard JavaScript with Face Detection

class AttendanceDashboard {
    constructor() {
        this.stream = null;
        this.cameraActive = false;
        this.faceDetectionActive = false;
        this.logs = [];
        this.registeredPersons = [];
        this.lastDetectedPerson = null;
        this.lastSearchedPersonId = null;
        this.detectionHistory = [];
        this.initializeElements();
        this.setupEventListeners();
        this.updateCurrentTime();
        this.loadSampleLogs();
        this.updatePersonsGrid();
        this.updateAllPersonsList();
        setInterval(() => this.updateCurrentTime(), 1000);
    }

    initializeElements() {
        this.video = document.getElementById('webcam');
        this.overlay = document.getElementById('overlay');
        this.startCameraBtn = document.getElementById('startCamera');
        this.captureBtn = document.getElementById('captureBtn');
        this.cameraStatus = document.getElementById('cameraStatus');
        this.capturedImageContainer = document.getElementById('capturedImageContainer');
        this.capturedImage = document.getElementById('capturedImage');
        this.logsTableBody = document.getElementById('logsTableBody');
        this.refreshLogsBtn = document.getElementById('refreshLogs');
        this.currentTimeElement = document.getElementById('currentTime');
        this.detectionInfo = document.getElementById('detectionInfo');
        this.detectedName = document.getElementById('detectedName');
        this.detectionConfidence = document.getElementById('detectionConfidence');
        this.confidenceFill = document.getElementById('confidenceFill');
        this.recordingIndicator = document.getElementById('recordingIndicator');
        this.cctvTimestamp = document.getElementById('cctvTimestamp');
        this.cctvSystemTime = document.getElementById('cctvSystemTime');
        
        // Registration elements
        this.imageUpload = document.getElementById('imageUpload');
        this.uploadedImage = document.getElementById('uploadedImage');
        this.uploadedImagePreview = document.getElementById('uploadedImagePreview');
        this.personName = document.getElementById('personName');
        this.registerPersonBtn = document.getElementById('registerPersonBtn');
        this.registrationStatus = document.getElementById('registrationStatus');
        this.searchPerson = document.getElementById('searchPerson');
        this.personsGrid = document.getElementById('personsGrid');
        this.registeredCount = document.getElementById('registeredCount');
        this.noPersonsMessage = document.getElementById('noPersonsMessage');
        
        // All persons form elements
        this.totalRegisteredCount = document.getElementById('totalRegisteredCount');
        this.allPersonsList = document.getElementById('allPersonsList');
        this.noPersonsRegisteredMessage = document.getElementById('noPersonsRegisteredMessage');
        
        // Get canvas context for drawing detection overlay
        this.overlayCtx = this.overlay.getContext('2d');
        
        // Start CCTV timestamp update
        this.startCctvTimestamp();
        this.startCurrentTime();
    }

    setupEventListeners() {
        this.startCameraBtn.addEventListener('click', () => this.toggleCamera());
        this.captureBtn.addEventListener('click', () => this.captureImage());
        this.refreshLogsBtn.addEventListener('click', () => this.refreshLogs());
        
        // Registration event listeners
        this.imageUpload.addEventListener('change', (e) => this.handleImageUpload(e));
        this.personName.addEventListener('input', () => this.validateRegistrationForm());
        this.registerPersonBtn.addEventListener('click', () => this.registerPerson());
        this.searchPerson.addEventListener('input', () => {
            this.updateSearchedPerson();
            this.updatePersonsGrid();
        });
        
        // Filter buttons event listeners
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn').forEach(b => {
                    b.classList.remove('active', 'bg-blue-100', 'text-blue-800');
                    b.classList.add('bg-gray-100', 'text-gray-600');
                });
                e.target.classList.add('active', 'bg-blue-100', 'text-blue-800');
                e.target.classList.remove('bg-gray-100', 'text-gray-600');
                this.updateAllPersonsList(e.target.dataset.filter);
            });
        });
    }

    async toggleCamera() {
        if (this.cameraActive) {
            this.stopCamera();
        } else {
            await this.startCamera();
        }
    }

    async startCamera() {
        try {
            this.stream = await navigator.mediaDevices.getUserMedia({ 
                video: { 
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                    facingMode: 'user'
                } 
            });
            
            this.video.srcObject = this.stream;
            this.cameraActive = true;
            this.updateCameraUI();
            
            // Start face detection
            await this.startFaceDetection();
            
            // Add success animation
            this.showNotification('Camera started successfully', 'success');
        } catch (error) {
            console.error('Error accessing camera:', error);
            this.showNotification('Failed to access camera. Please check permissions.', 'error');
        }
    }

    stopCamera() {
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.video.srcObject = null;
            this.stream = null;
        }
        
        this.cameraActive = false;
        this.faceDetectionActive = false;
        this.updateCameraUI();
        this.clearOverlay();
        this.hideDetectionInfo();
        this.showNotification('Camera stopped', 'info');
    }

    updateCameraUI() {
        if (this.cameraActive) {
            this.startCameraBtn.innerHTML = `
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
                <span>Stop Camera</span>
            `;
            this.startCameraBtn.classList.remove('bg-blue-600', 'hover:bg-blue-700');
            this.startCameraBtn.classList.add('bg-red-600', 'hover:bg-red-700');
            this.captureBtn.disabled = false;
            this.cameraStatus.textContent = 'Camera Active';
            this.cameraStatus.classList.remove('bg-red-500');
            this.cameraStatus.classList.add('bg-green-500', 'status-active');
            
            // Show CCTV elements
            this.recordingIndicator.classList.remove('hidden');
            this.cctvTimestamp.classList.remove('hidden');
        } else {
            this.startCameraBtn.innerHTML = `
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
                </svg>
                <span>Start Camera</span>
            `;
            this.startCameraBtn.classList.remove('bg-red-600', 'hover:bg-red-700');
            this.startCameraBtn.classList.add('bg-blue-600', 'hover:bg-blue-700');
            this.captureBtn.disabled = true;
            this.cameraStatus.textContent = 'Camera Off';
            this.cameraStatus.classList.remove('bg-green-500', 'status-active');
            this.cameraStatus.classList.add('bg-red-500');
            
            // Hide CCTV elements
            this.recordingIndicator.classList.add('hidden');
            this.cctvTimestamp.classList.add('hidden');
        }
    }

    // Face Detection Methods
    async startFaceDetection() {
        try {
            // Load face-api models
            await faceapi.nets.tinyFaceDetector.loadFromUri('https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/weights');
            await faceapi.nets.faceLandmark68Net.loadFromUri('https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/weights');
            await faceapi.nets.faceRecognitionNet.loadFromUri('https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/weights');
            
            this.faceDetectionActive = true;
            this.detectFaces();
            
        } catch (error) {
            console.error('Error loading face detection models:', error);
            this.showNotification('Face detection models loading failed. Using basic detection.', 'warning');
            // Fallback to basic face detection simulation
            this.faceDetectionActive = true;
            this.simulateFaceDetection();
        }
    }

    async detectFaces() {
        if (!this.faceDetectionActive || !this.cameraActive) return;

        try {
            const detections = await faceapi.detectAllFaces(
                this.video, 
                new faceapi.TinyFaceDetectorOptions()
            ).withFaceLandmarks().withFaceDescriptors();

            this.clearOverlay();
            
            if (detections.length > 0) {
                let foundMatchForSearchedPerson = false;
                let anyFaceDetected = false;

                for (const detection of detections) {
                    this.drawDetectionBox(detection);
                    anyFaceDetected = true;

                    if (this.lastSearchedPersonId) {
                        const matchedPerson = this.getMatchedPerson(detection);
                        if (matchedPerson && matchedPerson.id === this.lastSearchedPersonId) {
                            const distance = this.calculateDistance(detection.descriptor, matchedPerson.faceDescriptor);
                            this.showSearchedPersonRecognized(matchedPerson, distance);
                            foundMatchForSearchedPerson = true;
                            break; // Found the searched person, no need to check other detections
                        }
                    } else {
                        // No search active, do general recognition
                        const matchedPerson = this.getMatchedPerson(detection);
                        if (matchedPerson) {
                            this.showDetectedPerson(matchedPerson, this.calculateDistance(detection.descriptor, matchedPerson.faceDescriptor));
                        } else {
                            this.showUnknownPerson();
                        }
                    }
                }

                if (this.lastSearchedPersonId && !foundMatchForSearchedPerson) {
                    // A face was detected, but it wasn't the searched person
                    this.showSearchedPersonUnrecognized();
                } else if (!this.lastSearchedPersonId && !anyFaceDetected) {
                    // No search active and no face detected
                    this.hideDetectionInfo();
                }

            } else {
                // No faces detected at all
                if (this.lastSearchedPersonId) {
                    this.showSearchedPersonNotPresent();
                } else {
                    this.hideDetectionInfo();
                }
            }
        } catch (error) {
            console.error('Face detection error:', error);
        }

        // Continue detection loop
        requestAnimationFrame(() => this.detectFaces());
    }

    simulateFaceDetection() {
        if (!this.faceDetectionActive || !this.cameraActive) return;

        // Simulate random face detections for demo
        const shouldDetect = Math.random() > 0.7;
        
        this.clearOverlay();
        
        if (shouldDetect) {
            const mockDetection = {
                detection: {
                    box: {
                        x: Math.random() * 200 + 100,
                        y: Math.random() * 100 + 50,
                        width: 150,
                        height: 150
                    }
                },
                descriptor: this.generateMockFaceDescriptor()
            };
            
            this.drawDetectionBox(mockDetection);
            
            let foundMatchForSearchedPerson = false;
            let anyFaceDetected = true;

            if (this.lastSearchedPersonId) {
                const matchedPerson = this.getMatchedPerson(mockDetection);
                if (matchedPerson && matchedPerson.id === this.lastSearchedPersonId) {
                    const distance = this.calculateDistance(mockDetection.descriptor, matchedPerson.faceDescriptor);
                    this.showSearchedPersonRecognized(matchedPerson, distance);
                    foundMatchForSearchedPerson = true;
                }
            } else {
                // No search active, do general recognition
                const matchedPerson = this.getMatchedPerson(mockDetection);
                if (matchedPerson) {
                    this.showDetectedPerson(matchedPerson, this.calculateDistance(mockDetection.descriptor, matchedPerson.faceDescriptor));
                } else {
                    this.showUnknownPerson();
                }
            }

            if (this.lastSearchedPersonId && !foundMatchForSearchedPerson) {
                // A face was detected, but it wasn't the searched person
                this.showSearchedPersonUnrecognized();
            } else if (!this.lastSearchedPersonId && !anyFaceDetected) {
                // No search active and no face detected
                this.hideDetectionInfo();
            }
        } else {
            // No faces detected at all
            if (this.lastSearchedPersonId) {
                this.showSearchedPersonNotPresent();
            } else {
                this.hideDetectionInfo();
            }
        }

        setTimeout(() => this.simulateFaceDetection(), 1000);
    }

    drawDetectionBox(detection) {
        const box = detection.detection.box;
        const canvas = this.overlay;
        const ctx = this.overlayCtx;
        
        // Set canvas size to match video
        canvas.width = this.video.videoWidth;
        canvas.height = this.video.videoHeight;
        
        // Scale coordinates to match canvas
        const scaleX = canvas.width / this.video.offsetWidth;
        const scaleY = canvas.height / this.video.offsetHeight;
        
        const x = box.x * scaleX;
        const y = box.y * scaleY;
        const width = box.width * scaleX;
        const height = box.height * scaleY;
        
        // Check if this is a known person
        const isKnown = this.isKnownPerson(detection);
        const matchedPerson = this.getMatchedPerson(detection);
        
        // Draw detection box with appropriate color
        ctx.strokeStyle = isKnown ? '#00ff00' : '#ff0000';
        ctx.lineWidth = 3;
        ctx.shadowColor = isKnown ? 'rgba(0, 255, 0, 0.5)' : 'rgba(255, 0, 0, 0.5)';
        ctx.shadowBlur = 10;
        ctx.strokeRect(x, y, width, height);
        
        // Reset shadow
        ctx.shadowBlur = 0;
        
        // Draw corner markers (CCTV style)
        const cornerLength = 20;
        ctx.strokeStyle = isKnown ? '#00ff00' : '#ff0000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        
        // Top-left corner
        ctx.moveTo(x, y + cornerLength);
        ctx.lineTo(x, y);
        ctx.lineTo(x + cornerLength, y);
        
        // Top-right corner
        ctx.moveTo(x + width - cornerLength, y);
        ctx.lineTo(x + width, y);
        ctx.lineTo(x + width, y + cornerLength);
        
        // Bottom-left corner
        ctx.moveTo(x, y + height - cornerLength);
        ctx.lineTo(x, y + height);
        ctx.lineTo(x + cornerLength, y + height);
        
        // Bottom-right corner
        ctx.moveTo(x + width - cornerLength, y + height);
        ctx.lineTo(x + width, y + height);
        ctx.lineTo(x + width, y + height - cornerLength);
        
        ctx.stroke();
        
        // Add scanning line effect
        ctx.strokeStyle = isKnown ? '#00ff00' : '#ff0000';
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.3;
        const scanY = y + (Math.sin(Date.now() * 0.002) + 1) * height / 2;
        ctx.beginPath();
        ctx.moveTo(x, scanY);
        ctx.lineTo(x + width, scanY);
        ctx.stroke();
        ctx.globalAlpha = 1;
        
        // Draw name and confidence label if person is known
        if (matchedPerson) {
            const confidence = (1 - this.calculateDistance(detection.descriptor, matchedPerson.faceDescriptor)).toFixed(2);
            this.drawNameLabel(ctx, x, y - 10, matchedPerson.name, confidence, isKnown);
        }
    }

    drawNameLabel(ctx, x, y, name, confidence, isKnown) {
        const padding = 8;
        const text = `${name}: ${confidence}`;
        
        // Set font for CCTV style
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'left';
        
        // Measure text
        const textMetrics = ctx.measureText(text);
        const textWidth = textMetrics.width;
        const textHeight = 24;
        
        // Draw background with CCTV style
        ctx.fillStyle = isKnown ? 'rgba(0, 0, 0, 0.9)' : 'rgba(255, 0, 0, 0.9)';
        ctx.fillRect(x - padding, y - textHeight - padding, textWidth + padding * 2, textHeight + padding * 2);
        
        // Draw border
        ctx.strokeStyle = isKnown ? '#00ff00' : '#ff0000';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - padding, y - textHeight - padding, textWidth + padding * 2, textHeight + padding * 2);
        
        // Draw text
        ctx.fillStyle = '#ffffff';
        ctx.fillText(text, x - padding + 5, y - padding / 2);
        
        // Add ID number for CCTV style
        ctx.font = '12px monospace';
        ctx.fillStyle = '#00ff00';
        ctx.fillText(`ID: ${Math.abs(name.split('').reduce((a, b) => a + b.charCodeAt(0), 0) % 10000)}`, x - padding + 5, y + 10);
    }

    getMatchedPerson(detection) {
        const descriptor = detection.descriptor;
        let bestMatch = null;
        let bestDistance = Infinity;
        
        for (const person of this.registeredPersons) {
            if (person.faceDescriptor) {
                const distance = this.calculateDistance(descriptor, person.faceDescriptor);
                if (distance < bestDistance && distance < 0.3) {
                    bestDistance = distance;
                    bestMatch = person;
                }
            }
        }
        
        return bestMatch;
    }

    isKnownPerson(detection) {
        const descriptor = detection.descriptor;
        
        for (const person of this.registeredPersons) {
            if (person.faceDescriptor) {
                const distance = this.calculateDistance(descriptor, person.faceDescriptor);
                if (distance < 0.3) { // Stricter threshold for recognition
                    return true;
                }
            }
        }
        return false;
    }

    identifyPerson(detection) {
        const descriptor = detection.descriptor;
        let bestMatch = null;
        let bestDistance = Infinity;
        
        // Find best match among registered persons
        for (const person of this.registeredPersons) {
            if (person.faceDescriptor) {
                const distance = this.calculateDistance(descriptor, person.faceDescriptor);
                if (distance < bestDistance && distance < 0.3) { // Stricter threshold for recognition
                    bestDistance = distance;
                    bestMatch = person;
                }
            }
        }
        
        if (bestMatch) {
            this.showDetectedPerson(bestMatch, bestDistance);
            return true;
        } else {
            return false;
        }
    }

    calculateDistance(desc1, desc2) {
        // Simple Euclidean distance for demo
        // In real app, use proper face recognition algorithms
        let distance = 0;
        for (let i = 0; i < Math.min(desc1.length, desc2.length); i++) {
            distance += Math.pow(desc1[i] - desc2[i], 2);
        }
        return Math.sqrt(distance);
    }

    showDetectedPerson(person, confidence) {
        this.detectedName.textContent = person.name;
        this.detectionConfidence.textContent = `Face Recognized - Confidence: ${Math.round((1 - confidence) * 100)}%`;
        this.confidenceFill.style.width = `${Math.round((1 - confidence) * 100)}%`;
        this.detectionInfo.classList.remove('hidden');
        this.detectionInfo.classList.add('known-person');
        this.detectionInfo.classList.remove('unknown-person');
        
        // Log attendance if this is a new detection
        if (this.lastDetectedPerson !== person.id) {
            this.lastDetectedPerson = person.id;
            this.logAttendanceForPerson(person);
        }
    }

    showUnknownPerson() {
        this.detectedName.textContent = 'Unknown Person';
        this.detectionConfidence.textContent = 'No match found in database';
        this.confidenceFill.style.width = '0%';
        this.detectionInfo.classList.remove('hidden');
        this.detectionInfo.classList.add('unknown-person');
        this.detectionInfo.classList.remove('known-person');
        this.lastDetectedPerson = null;
    }

    showSearchedPersonRecognized(person, confidence) {
        this.detectedName.textContent = person.name;
        this.detectionConfidence.textContent = 'Face Recognized - Perfect match!';
        this.confidenceFill.style.width = `${Math.round((1 - confidence) * 100)}%`;
        this.detectionInfo.classList.remove('hidden');
        this.detectionInfo.classList.add('known-person');
        this.detectionInfo.classList.remove('unknown-person');
        this.lastDetectedPerson = person.id;
        
        // Log attendance if this is a new detection
        if (this.lastDetectedPerson !== person.id) {
            this.lastDetectedPerson = person.id;
            this.logAttendanceForPerson(person);
        }
    }

    showSearchedPersonUnrecognized() {
        const searchedPerson = this.registeredPersons.find(p => p.id === this.lastSearchedPersonId);
        if (searchedPerson) {
            this.detectedName.textContent = searchedPerson.name;
            this.detectionConfidence.textContent = 'Face Unrecognized';
            this.confidenceFill.style.width = '10%';
            this.detectionInfo.classList.remove('hidden');
            this.detectionInfo.classList.add('unknown-person');
            this.detectionInfo.classList.remove('known-person');
            this.lastDetectedPerson = null;
        }
    }

    showSearchedPersonNotPresent() {
        const searchedPerson = this.registeredPersons.find(p => p.id === this.lastSearchedPersonId);
        if (searchedPerson) {
            this.detectedName.textContent = searchedPerson.name;
            this.detectionConfidence.textContent = 'Person not detected in camera';
            this.confidenceFill.style.width = '0%';
            this.detectionInfo.classList.remove('hidden');
            this.detectionInfo.classList.add('unknown-person');
            this.detectionInfo.classList.remove('known-person');
            this.lastDetectedPerson = null;
        }
    }

    updateSearchedPerson() {
        const searchTerm = this.searchPerson.value.toLowerCase().trim();
        const matchedPerson = this.registeredPersons.find(p => 
            p.faceDescriptor && p.name.toLowerCase().includes(searchTerm)
        );
        this.lastSearchedPersonId = matchedPerson ? matchedPerson.id : null;
    }

    hideDetectionInfo() {
        this.detectionInfo.classList.add('hidden');
        this.lastDetectedPerson = null;
    }

    clearOverlay() {
        const canvas = this.overlay;
        const ctx = this.overlayCtx;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    logAttendanceForPerson(person) {
        const now = new Date();
        const timeString = now.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        const newLog = {
            name: person.name,
            timeIn: timeString,
            status: this.getStatusByTime(now),
            timestamp: now.getTime()
        };
        
        this.logs.unshift(newLog);
        this.updateLogsTable();
        this.showNotification(`${person.name} logged in successfully!`, 'success');
    }

    captureImage() {
        if (!this.cameraActive) return;

        // Create canvas to capture current frame
        const canvas = document.createElement('canvas');
        canvas.width = this.video.videoWidth;
        canvas.height = this.video.videoHeight;
        const ctx = canvas.getContext('2d');
        
        // Draw video frame to canvas
        ctx.drawImage(this.video, 0, 0, canvas.width, canvas.height);
        
        // Convert to data URL and display
        const imageData = canvas.toDataURL('image/jpeg', 0.9);
        this.capturedImage.src = imageData;
        this.capturedImageContainer.classList.remove('hidden');
        
        // Add capture animation
        this.video.style.opacity = '0.5';
        setTimeout(() => {
            this.video.style.opacity = '1';
        }, 200);
        
        // Simulate attendance logging
        this.logAttendance();
        this.showNotification('Image captured successfully!', 'success');
    }

    logAttendance() {
        const now = new Date();
        const timeString = now.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        const names = ['John Doe', 'Jane Smith', 'Mike Johnson', 'Sarah Williams', 'David Brown'];
        const randomName = names[Math.floor(Math.random() * names.length)];
        
        const newLog = {
            name: randomName,
            timeIn: timeString,
            status: this.getStatusByTime(now),
            timestamp: now.getTime()
        };
        
        this.logs.unshift(newLog);
        this.updateLogsTable();
    }

    getStatusByTime(date) {
        const hours = date.getHours();
        if (hours < 9) return 'present';
        if (hours < 10) return 'late';
        return 'absent';
    }

    loadSampleLogs() {
        const sampleLogs = [
            { name: 'Alice Cooper', timeIn: '8:45 AM', status: 'present', timestamp: Date.now() - 3600000 },
            { name: 'Bob Wilson', timeIn: '9:15 AM', status: 'late', timestamp: Date.now() - 7200000 },
            { name: 'Charlie Davis', timeIn: '8:30 AM', status: 'present', timestamp: Date.now() - 10800000 },
            { name: 'Diana Miller', timeIn: '8:55 AM', status: 'present', timestamp: Date.now() - 14400000 },
            { name: 'Edward Brown', timeIn: '10:30 AM', status: 'absent', timestamp: Date.now() - 18000000 },
            { name: 'Fiona Garcia', timeIn: '8:20 AM', status: 'present', timestamp: Date.now() - 21600000 },
            { name: 'George Martinez', timeIn: '9:05 AM', status: 'late', timestamp: Date.now() - 25200000 },
            { name: 'Helen Rodriguez', timeIn: '8:35 AM', status: 'present', timestamp: Date.now() - 28800000 }
        ];
        
        this.logs = sampleLogs;
        this.updateLogsTable();
    }

    updateLogsTable() {
        this.logsTableBody.innerHTML = '';
        
        // Show only the most recent 10 logs
        const recentLogs = this.logs.slice(0, 10);
        
        recentLogs.forEach(log => {
            const row = document.createElement('tr');
            row.className = 'table-row-hover';
            row.innerHTML = `
                <td class="py-3 text-sm font-medium text-gray-900">${log.name}</td>
                <td class="py-3 text-sm text-gray-500">${log.timeIn}</td>
                <td class="py-3">
                    <span class="status-badge status-${log.status}">
                        ${log.status}
                    </span>
                </td>
            `;
            this.logsTableBody.appendChild(row);
        });
        
        // Add empty state if no logs
        if (this.logs.length === 0) {
            this.logsTableBody.innerHTML = `
                <tr>
                    <td colspan="3" class="py-8 text-center text-sm text-gray-500">
                        No attendance logs available
                    </td>
                </tr>
            `;
        }
    }

    refreshLogs() {
        // Add loading animation
        this.refreshLogsBtn.disabled = true;
        this.refreshLogsBtn.innerHTML = `
            <svg class="w-4 h-4 loading-spinner" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
            </svg>
            <span>Refreshing...</span>
        `;
        
        // Simulate API call delay
        setTimeout(() => {
            this.updateLogsTable();
            this.refreshLogsBtn.disabled = false;
            this.refreshLogsBtn.innerHTML = `
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
                </svg>
                <span>Refresh Logs</span>
            `;
            this.showNotification('Logs refreshed successfully', 'success');
        }, 1000);
    }

    updateCurrentTime() {
        const now = new Date();
        const options = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        };
        this.currentTimeElement.textContent = now.toLocaleDateString('en-US', options);
    }

    // Person Registration Methods
    handleImageUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        // Validate file type
        if (!file.type.startsWith('image/')) {
            this.showRegistrationStatus('Please upload an image file', 'error');
            return;
        }

        // Validate file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
            this.showRegistrationStatus('Image size must be less than 10MB', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            this.uploadedImage.src = e.target.result;
            this.uploadedImagePreview.classList.remove('hidden');
            this.validateRegistrationForm();
        };
        reader.readAsDataURL(file);
    }

    validateRegistrationForm() {
        const hasImage = this.uploadedImage.src && this.uploadedImage.src.startsWith('data:');
        const hasName = this.personName.value.trim().length > 0;
        
        this.registerPersonBtn.disabled = !(hasImage && hasName);
    }

    async registerPerson() {
        const name = this.personName.value.trim();
        if (!name || !this.uploadedImage.src) return;

        try {
            this.showRegistrationStatus('Processing image...', 'info');
            
            // Add timeout to prevent infinite loading
            const timeoutPromise = new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Processing timeout')), 10000)
            );
            
            // Extract face descriptor from uploaded image with timeout
            const faceDescriptor = await Promise.race([
                this.extractFaceDescriptor(this.uploadedImage),
                timeoutPromise
            ]);
            
            if (faceDescriptor) {
                // Add to registered persons
                const newPerson = {
                    id: Date.now(),
                    name: name,
                    faceDescriptor: faceDescriptor,
                    imageUrl: this.uploadedImage.src,
                    registeredAt: new Date().toISOString()
                };
                
                this.registeredPersons.push(newPerson);
                
                // Update UI
                this.updatePersonsGrid();
                this.updateAllPersonsList();
                this.clearRegistrationForm();
                this.showRegistrationStatus(`${name} registered successfully!`, 'success');
                this.showNotification(`${name} has been registered for face recognition`, 'success');
                
            } else {
                // Fallback: register without face detection for demo purposes
                const newPerson = {
                    id: Date.now(),
                    name: name,
                    faceDescriptor: this.simulateFaceDescriptor(),
                    imageUrl: this.uploadedImage.src,
                    registeredAt: new Date().toISOString()
                };
                
                this.registeredPersons.push(newPerson);
                
                // Update UI
                this.updatePersonsGrid();
                this.updateAllPersonsList();
                this.clearRegistrationForm();
                this.showRegistrationStatus(`${name} registered successfully! (Demo mode)`, 'success');
                this.showNotification(`${name} has been registered for face recognition`, 'success');
            }
            
        } catch (error) {
            console.error('Registration error:', error);
            
            // Fallback: register even if face detection fails
            const newPerson = {
                id: Date.now(),
                name: name,
                faceDescriptor: this.simulateFaceDescriptor(),
                imageUrl: this.uploadedImage.src,
                registeredAt: new Date().toISOString()
            };
            
            this.registeredPersons.push(newPerson);
            
            // Update UI
            this.updatePersonsGrid();
            this.updateAllPersonsList();
            this.clearRegistrationForm();
            this.showRegistrationStatus(`${name} registered successfully! (Fallback mode)`, 'success');
            this.showNotification(`${name} has been registered for face recognition`, 'success');
        }
    }

    async extractFaceDescriptor(imageElement) {
        try {
            // Wait for face-api models to be loaded
            if (typeof faceapi === 'undefined') {
                console.log('Face-api not loaded, using simulation');
                return this.simulateFaceDescriptor();
            }

            // Add a small delay to ensure image is fully loaded
            await new Promise(resolve => setTimeout(resolve, 500));

            // Detect face in the image
            const detections = await faceapi.detectSingleFace(
                imageElement, 
                new faceapi.TinyFaceDetectorOptions()
            ).withFaceLandmarks().withFaceDescriptor();

            if (detections && detections.descriptor) {
                console.log('Face detected successfully');
                return Array.from(detections.descriptor);
            }
            
            console.log('No face detected in image, using simulation');
            return this.simulateFaceDescriptor();
            
        } catch (error) {
            console.error('Face extraction error:', error);
            // Fallback to simulation
            return this.simulateFaceDescriptor();
        }
    }

    generateMockFaceDescriptor() {
        // Generate a mock face descriptor that might match registered persons occasionally
        if (this.registeredPersons.length > 0 && Math.random() > 0.7) {
            // Sometimes return a descriptor similar to a registered person
            const randomPerson = this.registeredPersons[Math.floor(Math.random() * this.registeredPersons.length)];
            if (randomPerson.faceDescriptor) {
                // Add some noise to make it not exactly the same
                return randomPerson.faceDescriptor.map(val => val + (Math.random() - 0.5) * 0.2);
            }
        }
        
        // Otherwise generate a random descriptor
        const descriptor = [];
        for (let i = 0; i < 128; i++) {
            descriptor.push(Math.random());
        }
        return descriptor;
    }

    simulateFaceDescriptor() {
        // Generate a more consistent simulated face descriptor based on person name
        const descriptor = [];
        const seed = this.personName ? this.personName.value : Math.random().toString();
        
        // Use name-based seed for consistency
        let hash = 0;
        for (let i = 0; i < seed.length; i++) {
            const char = seed.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        
        // Generate descriptor based on seed
        for (let i = 0; i < 128; i++) {
            // Use hash to generate pseudo-random but consistent values
            const value = ((hash * (i + 1)) % 1000) / 1000;
            descriptor.push(value);
        }
        
        return descriptor;
    }

    clearRegistrationForm() {
        this.imageUpload.value = '';
        this.uploadedImage.src = '';
        this.uploadedImagePreview.classList.add('hidden');
        this.personName.value = '';
        this.registerPersonBtn.disabled = true;
        this.registrationStatus.classList.add('hidden');
    }

    showRegistrationStatus(message, type) {
        this.registrationStatus.textContent = message;
        this.registrationStatus.classList.remove('hidden', 'text-green-600', 'text-red-600', 'text-blue-600');
        
        switch(type) {
            case 'success':
                this.registrationStatus.classList.add('text-green-600');
                break;
            case 'error':
                this.registrationStatus.classList.add('text-red-600');
                break;
            case 'info':
                this.registrationStatus.classList.add('text-blue-600');
                break;
        }
    }

    updatePersonsGrid() {
        const persons = this.getFilteredPersons();
        this.registeredCount.textContent = this.registeredPersons.filter(p => p.faceDescriptor).length;
        const searchTerm = this.searchPerson.value.toLowerCase().trim();
        
        if (persons.length === 0) {
            this.personsGrid.innerHTML = '';
            this.noPersonsMessage.classList.remove('hidden');
            return;
        }
        
        this.noPersonsMessage.classList.add('hidden');
        
        this.personsGrid.innerHTML = persons.map(person => {
            const isHighlighted = searchTerm && person.name.toLowerCase().includes(searchTerm);
            const highlightClass = isHighlighted ? 'ring-2 ring-blue-500 bg-blue-50' : 'bg-gray-50';
            
            // Only show "✓ Matched" if this person is searched AND their face matches the current webcam face
            const isActuallyMatched = this.lastSearchedPersonId === person.id && 
                                     this.lastDetectedPerson === person.id;
            
            return `
                <div class="${highlightClass} rounded-lg p-3 hover:bg-gray-100 transition-colors cursor-pointer">
                    <img src="${person.imageUrl || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIGQ9Ik0yMCAyMVYyMEEyIDIgMCAwIDAgMTggMjFIMkEyIDIgMCAwIDAgMCAyMFYyMEEyIDIgMCAwIDAgMiAyMUgyMCI+PC9wYXRoPjxwYXRoIGQ9Ik04IDIxVjIwQTIgMiAwIDAgMSA2IDIwSDRBNiA2IDAgMCAxIDQgMTJWNkE2IDYgMCAwIDEgMTAgNkgxNGE2IDYgMCAwIDEgNiA2VjEyQTYgNiAwIDAgMSAxOCAyMEgxNiAyIDIgMCAwIDEgMTQgMjFWMjEiPjwvcGF0aD48cGF0aCBkPSJNOCA3QTEgMSAwIDAgMCA4IDlBMSAxIDAgMCAwIDggN0gxNkExIDEgMCAwIDAgMTYgOUExIDEgMCAwIDAgMTYgN0g4WiI+PC9wYXRoPjwvc3ZnPg=='}" 
                         alt="${person.name}" 
                         class="w-full h-20 object-cover rounded mb-2">
                    <div class="text-xs font-medium text-gray-900 truncate">${person.name}</div>
                    <div class="text-xs text-gray-500">${person.faceDescriptor ? 'Registered' : 'Pending'}</div>
                    ${isActuallyMatched ? '<div class="text-xs text-green-600 font-medium mt-1">✓ Matched</div>' : ''}
                </div>
            `;
        }).join('');
    }

    updateAllPersonsList(filter = 'all') {
        const persons = this.getFilteredPersonsForAll(filter);
        this.totalRegisteredCount.textContent = this.registeredPersons.filter(p => p.faceDescriptor).length;
        
        if (persons.length === 0) {
            this.allPersonsList.innerHTML = '';
            this.noPersonsRegisteredMessage.classList.remove('hidden');
            return;
        }
        
        this.noPersonsRegisteredMessage.classList.add('hidden');
        
        this.allPersonsList.innerHTML = persons.map(person => {
            const registrationDate = new Date(person.registeredAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });
            
            const registrationTime = new Date(person.registeredAt).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit'
            });
            
            return `
                <div class="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors border border-gray-200">
                    <div class="flex items-center space-x-4">
                        <img src="${person.imageUrl || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIGQ9Ik0yMCAyMVYyMEEyIDIgMCAwIDAgMTggMjFIMkEyIDIgMCAwIDAgMCAyMFYyMEEyIDIgMCAwIDAgMiAyMUgyMCI+PC9wYXRoPjxwYXRoIGQ9Ik04IDIxVjIwQTIgMiAwIDAgMSA2IDIwSDRBNiA2IDAgMCAxIDQgMTJWNkE2IDYgMCAwIDEgMTAgNkgxNGE2IDYgMCAwIDEgNiA2VjEyQTYgNiAwIDAgMSAxOCAyMEgxNiAyIDIgMCAwIDEgMTQgMjFWMjEiPjwvcGF0aD48cGF0aCBkPSJNOCA3QTEgMSAwIDAgMCA4IDlBMSAxIDAgMCAwIDggN0gxNkExIDEgMCAwIDAgMTYgOUExIDEgMCAwIDAgMTYgN0g4WiI+PC9wYXRoPjwvc3ZnPg=='}" 
                             alt="${person.name}" 
                             class="w-16 h-16 object-cover rounded-lg border-2 border-gray-300">
                        
                        <div class="flex-1">
                            <h3 class="font-semibold text-gray-900 text-lg">${person.name}</h3>
                            <div class="flex items-center space-x-4 mt-1">
                                <span class="text-sm text-gray-500">
                                    <svg class="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                                    </svg>
                                    ${registrationDate}
                                </span>
                                <span class="text-sm text-gray-500">
                                    <svg class="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                                    </svg>
                                    ${registrationTime}
                                </span>
                            </div>
                            <div class="mt-2">
                                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${person.faceDescriptor ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}">
                                    ${person.faceDescriptor ? '✓ Face Registered' : '⏳ Pending'}
                                </span>
                            </div>
                        </div>
                        
                        <div class="flex flex-col space-y-2">
                            <button onclick="dashboard.searchForPerson('${person.name}')" class="px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors">
                                Search
                            </button>
                            <button onclick="dashboard.removePerson(${person.id})" class="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600 transition-colors">
                                Remove
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    getFilteredPersonsForAll(filter) {
        const personsWithDescriptor = this.registeredPersons.filter(p => p.faceDescriptor);
        
        switch(filter) {
            case 'recent':
                const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);
                return personsWithDescriptor.filter(p => 
                    new Date(p.registeredAt).getTime() > oneDayAgo
                );
            case 'matched':
                // For demo, return some random persons as "recently matched"
                return personsWithDescriptor.slice(0, Math.ceil(personsWithDescriptor.length / 2));
            default:
                return personsWithDescriptor;
        }
    }

    searchForPerson(name) {
        this.searchPerson.value = name;
        this.updateSearchedPerson();
        this.updatePersonsGrid();
        this.showNotification(`Searching for ${name}`, 'info');
    }

    removePerson(personId) {
        if (confirm('Are you sure you want to remove this person?')) {
            this.registeredPersons = this.registeredPersons.filter(p => p.id !== personId);
            this.updatePersonsGrid();
            this.updateAllPersonsList();
            this.showNotification('Person removed successfully', 'success');
        }
    }

    getFilteredPersons() {
        const searchTerm = this.searchPerson.value.toLowerCase().trim();
        if (!searchTerm) {
            return this.registeredPersons.filter(p => p.faceDescriptor);
        }
        
        return this.registeredPersons.filter(p => 
            p.faceDescriptor && 
            p.name.toLowerCase().includes(searchTerm)
        );
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `fixed top-20 right-4 px-6 py-3 rounded-lg shadow-lg z-50 transition-all transform translate-x-0`;
        
        // Set color based on type
        switch(type) {
            case 'success':
                notification.classList.add('bg-green-500', 'text-white');
                break;
            case 'error':
                notification.classList.add('bg-red-500', 'text-white');
                break;
            case 'info':
            default:
                notification.classList.add('bg-blue-500', 'text-white');
                break;
        }
        
        notification.textContent = message;
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.classList.add('translate-x-0');
        }, 10);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.classList.add('translate-x-full', 'opacity-0');
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }

    // Cleanup method to stop camera when page is unloaded
    cleanup() {
        if (this.cameraActive) {
            this.stopCamera();
        }
    }

    // CCTV timestamp methods
    startCctvTimestamp() {
        this.updateCctvTimestamp();
        setInterval(() => this.updateCctvTimestamp(), 1000);
    }

    updateCctvTimestamp() {
        if (this.cctvSystemTime) {
            const now = new Date();
            const timeString = now.toLocaleTimeString('en-US', {
                hour12: false,
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            });
            this.cctvSystemTime.textContent = timeString;
        }
    }

    startCurrentTime() {
        this.updateCurrentTime();
        setInterval(() => this.updateCurrentTime(), 1000);
    }
}

// Initialize dashboard when DOM is loaded
let dashboard;
document.addEventListener('DOMContentLoaded', () => {
    dashboard = new AttendanceDashboard();
    
    // Cleanup on page unload
    window.addEventListener('beforeunload', () => {
        dashboard.cleanup();
    });
    
    // Handle visibility change (pause/resume camera when tab changes)
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && dashboard.cameraActive) {
            // Optional: Pause camera when tab is not visible to save resources
            console.log('Tab hidden, camera remains active');
        }
    });
});

// Add keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Spacebar to capture image when camera is active
    if (e.code === 'Space' && dashboard.cameraActive) {
        e.preventDefault();
        dashboard.captureImage();
    }
    
    // Escape to stop camera
    if (e.code === 'Escape' && dashboard.cameraActive) {
        dashboard.stopCamera();
    }
});
