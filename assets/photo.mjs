export const LAYOUTS = Object.freeze({ 1: [1, 1], 2: [2, 1], 4: [2, 2], 6: [1, 6] });
export const MAX_EDGE = 1600;
const STRIP = Object.freeze({ frameWidth: 672, frameHeight: 420, border: 24, gap: 12 });

export function captureFrame(video, mirrored) {
    const { videoWidth, videoHeight } = video;
    if (!videoWidth || !videoHeight || video.readyState < 2) throw new Error('Frame unavailable');
    const scale = Math.min(1, MAX_EDGE / Math.max(videoWidth, videoHeight));
    const photo = document.createElement('canvas');
    photo.width = Math.max(1, Math.round(videoWidth * scale));
    photo.height = Math.max(1, Math.round(videoHeight * scale));
    const context = photo.getContext('2d');
    if (mirrored) {
        context.translate(photo.width, 0);
        context.scale(-1, 1);
    }
    context.drawImage(video, 0, 0, photo.width, photo.height);
    return photo;
}

export function drawTray(canvas, photos, layout) {
    if (!photos.length) {
        canvas.width = canvas.height = 1;
        return;
    }
    const [columns, rows] = LAYOUTS[layout];
    if (layout === 6) {
        drawStrip(canvas, photos, rows);
        return;
    }
    canvas.width = photos[0].width;
    canvas.height = photos[0].height;
    const context = canvas.getContext('2d');
    const cellWidth = canvas.width / columns;
    const cellHeight = canvas.height / rows;
    photos.forEach((photo, index) => {
        drawPhoto(context, photo, (index % columns) * cellWidth, Math.floor(index / columns) * cellHeight, cellWidth, cellHeight);
    });
}

function drawStrip(canvas, photos, rows) {
    const { frameWidth, frameHeight, border, gap } = STRIP;
    canvas.width = frameWidth + 2 * border;
    canvas.height = rows * frameHeight + (rows - 1) * gap + 2 * border;
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff9f0';
    context.fillRect(0, 0, canvas.width, canvas.height);
    for (let row = 0; row < rows; row++) {
        const top = border + row * (frameHeight + gap);
        const photo = photos[row];
        context.fillStyle = photo ? '#28203b' : '#ede5f1';
        context.fillRect(border, top, frameWidth, frameHeight);
        if (photo) drawPhoto(context, photo, border, top, frameWidth, frameHeight);
    }
}

function drawPhoto(context, photo, left, top, frameWidth, frameHeight) {
    const scale = Math.min(frameWidth / photo.width, frameHeight / photo.height);
    const width = photo.width * scale;
    const height = photo.height * scale;
    context.drawImage(photo, left + (frameWidth - width) / 2, top + (frameHeight - height) / 2, width, height);
}

export function makePng(canvas) {
    return new Promise((resolve, reject) => {
        canvas.toBlob(blob => {
            if (blob) resolve(blob);
            else reject(new Error('PNG encoding failed'));
        }, 'image/png');
    });
}

export function startDownload(blob, layout) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kyles-photobooth-${layout}-shot.png`;
    document.body.append(link);
    try {
        link.click();
    } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30_000);
    }
}
