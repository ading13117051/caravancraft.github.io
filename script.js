// Global variables
let originalImage = null;
let processedImageData = null;
let useCustomColors = false;
let customColorPalette = [];
let isDragging = false;
let dragStart = { x: 0, y: 0 };
let panOffset = { x: 0, y: 0 };
let minZoom = 100;
let maxZoom = 300;
let currentSettings = {
    size: '120x120',
    colorCount: 2,
    brightness: 0,
    contrast: 100,
    showGrid: true,
    imageZoom: 100
};

// DOM Elements
let fileInput, uploadArea, sizeSelect, brightnessSlider, contrastSlider;
let downloadBtn, originalCanvas, pixelCanvas;
let originalPlaceholder, pixelPlaceholder, pixelInfo, colorPalette;
let customColorsSection, colorPickersContainer, useCustomColorsBtn;
let showGridCheckbox, imageZoomSlider;
let imageZoomInBtn, imageZoomOutBtn, resetOriginalViewBtn;
let originalWrapper, frameOverlay;

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    // Get DOM elements
    fileInput = document.getElementById('fileInput');
    uploadArea = document.getElementById('uploadArea');
    sizeSelect = document.getElementById('sizeSelect');
    const colorCountSelect = document.getElementById('colorCount');
    brightnessSlider = document.getElementById('brightness');
    contrastSlider = document.getElementById('contrast');
    downloadBtn = document.getElementById('downloadBtn');
    originalCanvas = document.getElementById('originalCanvas');
    pixelCanvas = document.getElementById('pixelCanvas');
    originalPlaceholder = document.getElementById('originalPlaceholder');
    pixelPlaceholder = document.getElementById('pixelPlaceholder');
    pixelInfo = document.getElementById('pixelInfo');
    colorPalette = document.getElementById('colorPalette');
    customColorsSection = document.getElementById('customColorsSection');
    colorPickersContainer = document.getElementById('colorPickers');
    useCustomColorsBtn = document.getElementById('useCustomColors');
    showGridCheckbox = document.getElementById('showGrid');
    imageZoomSlider = document.getElementById('imageZoom');
    imageZoomInBtn = document.getElementById('imageZoomIn');
    imageZoomOutBtn = document.getElementById('imageZoomOut');
    resetOriginalViewBtn = document.getElementById('resetOriginalView');
    originalWrapper = document.getElementById('originalWrapper');
    frameOverlay = document.getElementById('frameOverlay');
    
    // Initialize
    init();
});

function init() {
    setupEventListeners();
    updateSliderValues();
}

function setupEventListeners() {
    // Upload handling
    uploadArea.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', handleFileSelect);
    
    // Drag and drop
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });
    
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });
    
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            loadImage(file);
        }
    });
    
    // Size selection
    // Size selection
    sizeSelect.addEventListener('change', (e) => {
        currentSettings.size = e.target.value;
        if (originalImage) {
            calculateZoomLimits();
            drawOriginalImage();
            convertToPixelArt();
        }
    });
    
    // Color count select
    const colorCountSelect = document.getElementById('colorCount');
    colorCountSelect.addEventListener('change', (e) => {
        currentSettings.colorCount = parseInt(e.target.value);
        
        // Show custom color section
        customColorsSection.style.display = 'block';
        generateColorPickers(currentSettings.colorCount);
        
        if (originalImage) {
            useCustomColors = false;
            convertToPixelArt();
        }
    });
    
    // Custom colors button
    useCustomColorsBtn.addEventListener('click', () => {
        useCustomColors = true;
        customColorPalette = [];
        const colorInputs = colorPickersContainer.querySelectorAll('input[type=\"color\"]');
        colorInputs.forEach(input => {
            const hex = input.value;
            const rgb = hexToRgb(hex);
            customColorPalette.push(rgb);
        });
        if (originalImage) {
            convertToPixelArt();
        }
    });
    
    // Sliders with realtime update
    brightnessSlider.addEventListener('input', (e) => {
        currentSettings.brightness = parseInt(e.target.value);
        document.getElementById('brightnessValue').textContent = e.target.value;
        if (originalImage) {
            convertToPixelArt();
        }
    });
    
    contrastSlider.addEventListener('input', (e) => {
        currentSettings.contrast = parseInt(e.target.value);
        document.getElementById('contrastValue').textContent = e.target.value;
        if (originalImage) {
            convertToPixelArt();
        }
    });
    
    // Grid toggle
    showGridCheckbox.addEventListener('change', (e) => {
        currentSettings.showGrid = e.target.checked;
        if (originalImage) {
            convertToPixelArt();
        }
    });
    
    // Image zoom slider (zoom foto original)
    imageZoomSlider.addEventListener('input', (e) => {
        currentSettings.imageZoom = parseInt(e.target.value);
        document.getElementById('imageZoomValue').textContent = e.target.value;
        if (originalImage) {
            drawOriginalImage();
            convertToPixelArt();
        }
    });
    
    // Image zoom buttons
    imageZoomInBtn.addEventListener('click', () => {
        const newValue = Math.min(maxZoom, currentSettings.imageZoom + 10);
        imageZoomSlider.value = newValue;
        currentSettings.imageZoom = newValue;
        document.getElementById('imageZoomValue').textContent = newValue;
        if (originalImage) {
            drawOriginalImage();
            convertToPixelArt();
        }
    });
    
    imageZoomOutBtn.addEventListener('click', () => {
        const newValue = Math.max(minZoom, currentSettings.imageZoom - 10);
        imageZoomSlider.value = newValue;
        currentSettings.imageZoom = newValue;
        document.getElementById('imageZoomValue').textContent = newValue;
        if (originalImage) {
            drawOriginalImage();
            convertToPixelArt();
        }
    });
    
    // Reset original view button
    resetOriginalViewBtn.addEventListener('click', () => {
        panOffset = { x: 0, y: 0 };
        currentSettings.imageZoom = 100;
        imageZoomSlider.value = 100;
        document.getElementById('imageZoomValue').textContent = '100';
        if (originalImage) {
            drawOriginalImage();
            convertToPixelArt();
        }
    });
    
    // Original canvas drag events
    originalWrapper.addEventListener('mousedown', startDrag);
    originalWrapper.addEventListener('mousemove', drag);
    originalWrapper.addEventListener('mouseup', endDrag);
    originalWrapper.addEventListener('mouseleave', endDrag);
    
    // Original canvas touch events
    originalWrapper.addEventListener('touchstart', handleTouchStart);
    originalWrapper.addEventListener('touchmove', handleTouchMove);
    originalWrapper.addEventListener('touchend', endDrag);
    
    // Download button
    downloadBtn.addEventListener('click', downloadPixelArt);
}

function updateSliderValues() {
    document.getElementById('brightnessValue').textContent = brightnessSlider.value;
    document.getElementById('contrastValue').textContent = contrastSlider.value;
    document.getElementById('imageZoomValue').textContent = imageZoomSlider.value;
}

function generateColorPickers(count) {
    colorPickersContainer.innerHTML = '';
    
    // Default colors from dark to light
    const defaultColors = [
        '#000000', // Black
        '#404040', // Dark Grey
        '#808080', // Grey
        '#B0B0B0', // Light Grey
        '#E0E0E0', // Very Light Grey
        '#FFFFFF'  // White
    ];
    
    for (let i = 0; i < count; i++) {
        const colorInput = document.createElement('input');
        colorInput.type = 'color';
        colorInput.value = defaultColors[i] || '#000000';
        colorPickersContainer.appendChild(colorInput);
    }
}

function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? [
        parseInt(result[1], 16),
        parseInt(result[2], 16),
        parseInt(result[3], 16)
    ] : [0, 0, 0];
}

function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        loadImage(file);
    }
}

function loadImage(file) {
    const reader = new FileReader();
    
    reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
            originalImage = img;
            panOffset = { x: 0, y: 0 };
            
            // Calculate zoom limits based on image and frame size
            calculateZoomLimits();
            
            displayOriginalImage(img);
            resetOriginalViewBtn.disabled = false;
            
            // Auto convert on first load
            convertToPixelArt();
        };
        img.src = e.target.result;
    };
    
    reader.readAsDataURL(file);
}

function calculateZoomLimits() {
    const [canvasWidth, canvasHeight] = currentSettings.size.split('x').map(Number);
    
    // Frame size
    const frameSize = 500;
    const aspectRatio = canvasWidth / canvasHeight;
    let frameWidth, frameHeight;
    
    if (aspectRatio > 1) {
        frameWidth = frameSize;
        frameHeight = frameSize / aspectRatio;
    } else {
        frameHeight = frameSize;
        frameWidth = frameSize * aspectRatio;
    }
    
    // Calculate minimum zoom so image covers the frame
    const imgAspect = originalImage.width / originalImage.height;
    const frameAspect = frameWidth / frameHeight;
    
    let minZoomPercent;
    if (imgAspect > frameAspect) {
        // Image is wider - height determines min zoom
        minZoomPercent = (frameHeight / originalImage.height) * 100;
    } else {
        // Image is taller - width determines min zoom
        minZoomPercent = (frameWidth / originalImage.width) * 100;
    }
    
    minZoom = Math.max(10, Math.ceil(minZoomPercent));
    maxZoom = 300;
    
    // Update slider limits
    imageZoomSlider.min = minZoom;
    imageZoomSlider.max = maxZoom;
    
    // Reset zoom if current is below minimum
    if (currentSettings.imageZoom < minZoom) {
        currentSettings.imageZoom = minZoom;
        imageZoomSlider.value = minZoom;
        document.getElementById('imageZoomValue').textContent = minZoom;
    }
}

function displayOriginalImage(img) {
    drawOriginalImage();
    originalWrapper.classList.remove('hidden');
    originalPlaceholder.classList.add('hidden');
}

function drawOriginalImage() {
    if (!originalImage) return;
    
    const ctx = originalCanvas.getContext('2d');
    const [canvasWidth, canvasHeight] = currentSettings.size.split('x').map(Number);
    
    // Frame size (fixed at 500x500 wrapper)
    const wrapperSize = 500;
    const aspectRatio = canvasWidth / canvasHeight;
    let frameWidth, frameHeight;
    
    if (aspectRatio > 1) {
        frameWidth = wrapperSize;
        frameHeight = wrapperSize / aspectRatio;
    } else {
        frameHeight = wrapperSize;
        frameWidth = wrapperSize * aspectRatio;
    }
    
    // Set canvas to wrapper size
    originalCanvas.width = wrapperSize;
    originalCanvas.height = wrapperSize;
    
    // Clear with dark background
    ctx.fillStyle = '#2a2a2a';
    ctx.fillRect(0, 0, wrapperSize, wrapperSize);
    
    // Calculate scaled image size
    const scale = currentSettings.imageZoom / 100;
    const scaledWidth = originalImage.width * scale;
    const scaledHeight = originalImage.height * scale;
    
    // Center image with pan offset
    const imgX = (wrapperSize - scaledWidth) / 2 + panOffset.x;
    const imgY = (wrapperSize - scaledHeight) / 2 + panOffset.y;
    
    // Draw image
    ctx.drawImage(originalImage, imgX, imgY, scaledWidth, scaledHeight);
    
    // Update frame overlay
    frameOverlay.style.width = frameWidth + 'px';
    frameOverlay.style.height = frameHeight + 'px';
}

// Drag functions
function startDrag(e) {
    if (!originalImage) return;
    isDragging = true;
    dragStart = {
        x: e.clientX - panOffset.x,
        y: e.clientY - panOffset.y
    };
    e.preventDefault();
}

function drag(e) {
    if (!isDragging) return;
    e.preventDefault();
    
    panOffset.x = e.clientX - dragStart.x;
    panOffset.y = e.clientY - dragStart.y;
    
    drawOriginalImage();
    convertToPixelArt();
}

function endDrag() {
    isDragging = false;
}

function handleTouchStart(e) {
    if (!originalImage || e.touches.length !== 1) return;
    isDragging = true;
    const touch = e.touches[0];
    dragStart = {
        x: touch.clientX - panOffset.x,
        y: touch.clientY - panOffset.y
    };
    e.preventDefault();
}

function handleTouchMove(e) {
    if (!isDragging || e.touches.length !== 1) return;
    e.preventDefault();
    
    const touch = e.touches[0];
    panOffset.x = touch.clientX - dragStart.x;
    panOffset.y = touch.clientY - dragStart.y;
    
    drawOriginalImage();
    convertToPixelArt();
}

function displayOriginalImage(img) {
    const ctx = originalCanvas.getContext('2d');
    const maxWidth = 500;
    const maxHeight = 500;
    
    let width = img.width;
    let height = img.height;
    
    // Scale to fit
    if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width *= ratio;
        height *= ratio;
    }
    
    originalCanvas.width = width;
    originalCanvas.height = height;
    ctx.drawImage(img, 0, 0, width, height);
    
    originalCanvas.classList.add('active');
    originalPlaceholder.classList.add('hidden');
}

function convertToPixelArt() {
    if (!originalImage) return;
    
    const [canvasWidth, canvasHeight] = currentSettings.size.split('x').map(Number);
    
    // Create temporary canvas for processing
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d');
    tempCanvas.width = canvasWidth;
    tempCanvas.height = canvasHeight;
    
    // Get frame dimensions
    const wrapperSize = 500;
    const aspectRatio = canvasWidth / canvasHeight;
    let frameWidth, frameHeight;
    
    if (aspectRatio > 1) {
        frameWidth = wrapperSize;
        frameHeight = wrapperSize / aspectRatio;
    } else {
        frameHeight = wrapperSize;
        frameWidth = wrapperSize * aspectRatio;
    }
    
    // Calculate scaled image size
    const scale = currentSettings.imageZoom / 100;
    const scaledWidth = originalImage.width * scale;
    const scaledHeight = originalImage.height * scale;
    
    // Image position with pan offset
    const imgX = (wrapperSize - scaledWidth) / 2 + panOffset.x;
    const imgY = (wrapperSize - scaledHeight) / 2 + panOffset.y;
    
    // Frame center position
    const frameCenterX = wrapperSize / 2;
    const frameCenterY = wrapperSize / 2;
    
    // Frame boundaries in canvas coordinates
    const frameLeft = frameCenterX - frameWidth / 2;
    const frameTop = frameCenterY - frameHeight / 2;
    
    // Map frame to source image coordinates
    const sourceLeft = (frameLeft - imgX) / scale;
    const sourceTop = (frameTop - imgY) / scale;
    const sourceWidth = frameWidth / scale;
    const sourceHeight = frameHeight / scale;
    
    // Draw the cropped portion
    tempCtx.drawImage(
        originalImage,
        sourceLeft, sourceTop, sourceWidth, sourceHeight,
        0, 0, canvasWidth, canvasHeight
    );
    
    // Get image data
    let imageData = tempCtx.getImageData(0, 0, canvasWidth, canvasHeight);
    
    // Apply adjustments
    imageData = applyBrightnessContrast(imageData);
    
    // Quantize colors
    imageData = quantizeColors(imageData, currentSettings.colorCount);
    
    // Draw result
    tempCtx.putImageData(imageData, 0, 0);
    
    // Display on main canvas with larger pixels and grid
    displayPixelArt(tempCanvas, canvasWidth, canvasHeight);
    
    // Enable download button
    downloadBtn.disabled = false;
}

function applyBrightnessContrast(imageData) {
    const data = imageData.data;
    const brightness = currentSettings.brightness;
    const contrast = (currentSettings.contrast / 100);
    const factor = (259 * (contrast * 255 + 255)) / (255 * (259 - contrast * 255));
    
    for (let i = 0; i < data.length; i += 4) {
        // Apply brightness
        data[i] += brightness;
        data[i + 1] += brightness;
        data[i + 2] += brightness;
        
        // Apply contrast
        data[i] = factor * (data[i] - 128) + 128;
        data[i + 1] = factor * (data[i + 1] - 128) + 128;
        data[i + 2] = factor * (data[i + 2] - 128) + 128;
        
        // Clamp values
        data[i] = Math.max(0, Math.min(255, data[i]));
        data[i + 1] = Math.max(0, Math.min(255, data[i + 1]));
        data[i + 2] = Math.max(0, Math.min(255, data[i + 2]));
    }
    
    return imageData;
}

function applyLevelAdjustments(imageData) {
    // Function removed - no longer needed
    return imageData;
}

function quantizeColors(imageData, colorCount) {
    const data = imageData.data;
    
    let palette;
    
    if (useCustomColors && customColorPalette.length > 0) {
        // Use custom colors
        palette = customColorPalette;
    } else {
        // K-means clustering for color quantization
        const pixels = [];
        for (let i = 0; i < data.length; i += 4) {
            pixels.push([data[i], data[i + 1], data[i + 2]]);
        }
        
        // Get color palette using k-means
        palette = kMeans(pixels, colorCount);
    }
    
    // Map each pixel to nearest color in palette
    for (let i = 0; i < data.length; i += 4) {
        const pixel = [data[i], data[i + 1], data[i + 2]];
        const nearestColor = findNearestColor(pixel, palette);
        
        data[i] = nearestColor[0];
        data[i + 1] = nearestColor[1];
        data[i + 2] = nearestColor[2];
    }
    
    // Display color palette
    displayColorPalette(palette);
    
    return imageData;
}

function kMeans(pixels, k, maxIterations = 10) {
    // Initialize centroids randomly
    let centroids = [];
    const usedIndices = new Set();
    
    while (centroids.length < k) {
        const idx = Math.floor(Math.random() * pixels.length);
        if (!usedIndices.has(idx)) {
            centroids.push([...pixels[idx]]);
            usedIndices.add(idx);
        }
    }
    
    for (let iter = 0; iter < maxIterations; iter++) {
        // Assign pixels to nearest centroid
        const clusters = Array.from({ length: k }, () => []);
        
        pixels.forEach(pixel => {
            const nearestIdx = findNearestColorIndex(pixel, centroids);
            clusters[nearestIdx].push(pixel);
        });
        
        // Update centroids
        let changed = false;
        centroids = clusters.map((cluster, i) => {
            if (cluster.length === 0) return centroids[i];
            
            const newCentroid = [
                Math.round(cluster.reduce((sum, p) => sum + p[0], 0) / cluster.length),
                Math.round(cluster.reduce((sum, p) => sum + p[1], 0) / cluster.length),
                Math.round(cluster.reduce((sum, p) => sum + p[2], 0) / cluster.length)
            ];
            
            if (newCentroid[0] !== centroids[i][0] || 
                newCentroid[1] !== centroids[i][1] || 
                newCentroid[2] !== centroids[i][2]) {
                changed = true;
            }
            
            return newCentroid;
        });
        
        if (!changed) break;
    }
    
    // Sort by brightness
    centroids.sort((a, b) => {
        const brightnessA = (a[0] + a[1] + a[2]) / 3;
        const brightnessB = (b[0] + b[1] + b[2]) / 3;
        return brightnessA - brightnessB;
    });
    
    return centroids;
}

function findNearestColor(pixel, palette) {
    let minDist = Infinity;
    let nearest = palette[0];
    
    palette.forEach(color => {
        const dist = colorDistance(pixel, color);
        if (dist < minDist) {
            minDist = dist;
            nearest = color;
        }
    });
    
    return nearest;
}

function findNearestColorIndex(pixel, palette) {
    let minDist = Infinity;
    let nearestIdx = 0;
    
    palette.forEach((color, idx) => {
        const dist = colorDistance(pixel, color);
        if (dist < minDist) {
            minDist = dist;
            nearestIdx = idx;
        }
    });
    
    return nearestIdx;
}

function colorDistance(c1, c2) {
    // Euclidean distance in RGB space
    const dr = c1[0] - c2[0];
    const dg = c1[1] - c2[1];
    const db = c1[2] - c2[2];
    return Math.sqrt(dr * dr + dg * dg + db * db);
}

function displayPixelArt(sourceCanvas, width, height) {
    const pixelSize = 10; // Fixed pixel display size
    
    pixelCanvas.width = width * pixelSize;
    pixelCanvas.height = height * pixelSize;
    
    const ctx = pixelCanvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    
    // Draw scaled up version
    ctx.drawImage(sourceCanvas, 0, 0, width, height, 0, 0, width * pixelSize, height * pixelSize);
    
    // Draw grid if enabled
    if (currentSettings.showGrid) {
        drawGrid(ctx, width, height, pixelSize);
    }
    
    pixelCanvas.classList.add('active');
    pixelPlaceholder.classList.add('hidden');
    
    // Update info
    const physicalWidth = (width * 2.5) / 10; // Convert mm to cm
    const physicalHeight = (height * 2.5) / 10; // Convert mm to cm
    pixelInfo.innerHTML = `
        <strong>Dimensi Pixel:</strong> ${width} × ${height} pixels<br>
        <strong>Ukuran Fisik:</strong> ${physicalWidth}cm × ${physicalHeight}cm<br>
        <strong>Jumlah Warna:</strong> ${currentSettings.colorCount}
    `;
    pixelInfo.classList.add('active');
}

function drawGrid(ctx, width, height, pixelSize) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.lineWidth = 1;
    
    // Draw vertical lines
    for (let x = 0; x <= width; x++) {
        ctx.beginPath();
        ctx.moveTo(x * pixelSize, 0);
        ctx.lineTo(x * pixelSize, height * pixelSize);
        ctx.stroke();
    }
    
    // Draw horizontal lines
    for (let y = 0; y <= height; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * pixelSize);
        ctx.lineTo(width * pixelSize, y * pixelSize);
        ctx.stroke();
    }
}

function displayColorPalette(palette) {
    colorPalette.innerHTML = '<span class="color-palette-title">Palette Warna:</span>';
    
    palette.forEach((color, index) => {
        const swatch = document.createElement('div');
        swatch.className = 'color-swatch';
        swatch.style.backgroundColor = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
        
        const hex = rgbToHex(color[0], color[1], color[2]);
        swatch.innerHTML = `<div>${hex}</div>`;
        
        colorPalette.appendChild(swatch);
    });
    
    colorPalette.classList.add('active');
}

function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(x => {
        const hex = x.toString(16);
        return hex.length === 1 ? '0' + hex : hex;
    }).join('');
}

function downloadPixelArt() {
    const link = document.createElement('a');
    const [width, height] = currentSettings.size.split('x');
    link.download = `pixel-art-${width}x${height}-${currentSettings.colorCount}colors.png`;
    link.href = pixelCanvas.toDataURL();
    link.click();
}
