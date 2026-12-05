import { cameraError, stopStream, waitForFrame } from './camera.mjs';
import { LAYOUTS, captureFrame, drawTray, makePng, startDownload } from './photo.mjs';

const byId = id => document.getElementById(id);
const elements = Object.fromEntries([
    'video', 'viewfinder', 'camera-state', 'camera-empty', 'camera-message', 'camera-hint', 'camera-status',
    'start-camera', 'stop-camera', 'capture', 'cancel-countdown', 'countdown', 'layouts', 'layout-hint',
    'shot-form', 'timer', 'timer-error', 'mirror', 'collage', 'print-window', 'contact-sheet', 'shot-count', 'result-title', 'result-hint',
    'photo-status', 'download', 'retake', 'reset', 'clear-dialog',
].map(id => [id, byId(id)]));
const { video, timer, mirror, collage, countdown, capture, layouts, download, retake, reset } = elements;
const start = elements['start-camera'];
const stop = elements['stop-camera'];
const cancel = elements['cancel-countdown'];
const dialog = elements['clear-dialog'];
const canvasAvailable = Boolean(collage.getContext('2d'));
const cameraAvailable = Boolean(navigator.mediaDevices?.getUserMedia);
const canStart = canvasAvailable && cameraAvailable;
const cameraLabels = {
    off: ['Camera off', 'Ready when you are', 'Allow camera access to see yourself here.'],
    requesting: ['Connecting', 'Waiting for camera access', 'Choose Allow in your browser’s permission prompt.'],
    starting: ['Connecting', 'Starting your camera', 'Waiting for the first preview frame.'],
    ready: ['Camera live'],
    paused: ['Camera paused', 'Camera feed paused', 'Check whether another app is using the camera.'],
    error: ['Not ready', 'Camera unavailable'],
};

const state = {
    layout: 1, photos: [], camera: 'off', connection: null, stream: null,
    countdown: null, encoding: false, pageToken: 0, cameraIssue: '', nextShotAt: 0,
};

function announce(region, message, error = false) {
    const status = elements[`${region}-status`];
    status.dataset.error = String(error);
    status.textContent = message;
}

function report(event, error) {
    console.warn('[photobooth]', { event, name: error?.name ?? 'Error' });
}

function renderControls() {
    const ready = state.camera === 'ready';
    const connected = ready || state.camera === 'paused';
    const pending = state.camera === 'requesting' || state.camera === 'starting';
    const counting = state.countdown !== null;
    const filled = state.photos.length === state.layout;
    const editing = !counting && !state.encoding;
    const [label, message, hint] = cameraLabels[state.camera];
    const badge = elements['camera-state'];
    badge.textContent = label;
    badge.dataset.state = state.camera;
    video.hidden = !ready;
    elements['camera-empty'].hidden = ready;
    elements['camera-message'].textContent = message ?? '';
    elements['camera-hint'].textContent = state.cameraIssue || hint || '';
    start.hidden = connected;
    start.disabled = !canStart;
    start.querySelector('span').textContent = pending ? 'Cancel camera setup' : state.camera === 'error' && canStart ? 'Retry camera' : 'Enable camera';
    stop.hidden = !connected;
    capture.hidden = !connected;
    capture.disabled = !ready || !editing || filled;
    capture.textContent = counting ? 'Countdown running…' : filled ? 'Layout complete' : state.layout === 1 ? 'Take photo' : `Take shot ${state.photos.length + 1}`;
    cancel.hidden = !counting;
    layouts.disabled = !canvasAvailable || !editing || state.photos.length > 0;
    elements['layout-hint'].textContent = state.photos.length ? 'Retake or clear your shots to change layouts.'
        : state.layout === 6 ? 'Your six shots stack from top to bottom.' : 'Take one shot at a time to fill your layout.';
    timer.disabled = !editing || !canStart;
    mirror.disabled = !editing || !canStart;
    download.disabled = !editing || !state.photos.length;
    download.querySelector('span').textContent = state.encoding ? 'Preparing PNG…' : 'Download PNG';
    retake.disabled = reset.disabled = !editing || !state.photos.length;
}

function renderTray() {
    const total = state.photos.length;
    const sheet = elements['contact-sheet'];
    const preview = elements['print-window'];
    drawTray(collage, state.photos, state.layout);
    collage.hidden = total === 0;
    collage.setAttribute('aria-label', `Photo tray: ${total} of ${state.layout} shots captured`);
    sheet.hidden = total > 0;
    if (preview.dataset.layout !== String(state.layout) || !sheet.childElementCount) {
        preview.dataset.layout = state.layout;
        sheet.replaceChildren(...Array.from({ length: state.layout }, (_, index) => {
            const slot = document.createElement('span');
            slot.textContent = String(index + 1).padStart(2, '0');
            return slot;
        }));
    }
    elements['shot-count'].textContent = `${total} / ${state.layout}`;
    elements['result-title'].textContent = total === 0 ? 'No photos yet' : total === state.layout ? 'Your layout is ready' : 'Your layout is taking shape';
    elements['result-hint'].textContent = total === 0 ? 'Your shots show up here as you take them.'
        : total === state.layout ? 'Download a copy or retake the last shot.' : 'Keep shooting, or download what you have so far.';
}

function changeCamera(mode, issue = '') {
    state.camera = mode;
    state.cameraIssue = issue;
    renderControls();
    announce('camera', issue || (mode === 'ready' ? 'Camera ready.' : cameraLabels[mode][1]), mode === 'error');
}

function releaseCamera() {
    state.connection?.abort();
    state.connection = null;
    stopStream(state.stream);
    state.stream = null;
    video.srcObject = null;
    clearCountdown();
}

function endCamera(mode, message) {
    const moveFocus = [capture, cancel, stop].includes(document.activeElement);
    releaseCamera();
    changeCamera(mode, mode === 'error' ? message : '');
    if (mode === 'off' && message) announce('camera', message);
    if (moveFocus) start.focus();
}

async function connectCamera() {
    if (state.connection) {
        endCamera('off', 'Camera setup canceled.');
        return;
    }
    if (!canStart || state.stream) return;
    const connection = new AbortController();
    const { signal } = connection;
    state.connection = connection;
    changeCamera('requesting');

    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            audio: false, video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        if (signal.aborted) return stopStream(stream);
        state.stream = stream;
        const track = stream.getVideoTracks()[0];
        if (!track || track.readyState !== 'live') throw new DOMException('No live camera track', 'NotReadableError');
        track.addEventListener('ended', () => endCamera('error', 'The camera disconnected. Reconnect it, then try again.'), { signal });
        track.addEventListener('mute', () => {
            if (state.camera !== 'ready') return;
            if (clearCountdown()) announce('photo', 'Countdown canceled because the camera paused.');
            changeCamera('paused');
        }, { signal });
        track.addEventListener('unmute', async () => {
            if (state.camera !== 'paused') return;
            try {
                await waitForFrame(video, signal);
                if (!signal.aborted && !track.muted) changeCamera('ready');
            } catch (error) {
                if (!signal.aborted) endCamera('error', cameraError(error));
            }
        }, { signal });

        changeCamera('starting');
        video.srcObject = stream;
        await waitForFrame(video, signal);
        if (signal.aborted) return;
        const moveFocus = document.activeElement === start;
        changeCamera(track.muted ? 'paused' : 'ready');
        if (moveFocus) (capture.disabled ? stop : capture).focus();
    } catch (error) {
        if (signal.aborted) return;
        report('camera-start', error);
        endCamera('error', cameraError(error));
    }
}

function clearCountdown() {
    if (!state.countdown) return false;
    clearTimeout(state.countdown.timeout);
    state.countdown = null;
    countdown.hidden = true;
    return true;
}

function takePhoto() {
    if (state.camera !== 'ready' || state.photos.length >= state.layout || state.encoding) return;
    const moveFocus = [capture, cancel].includes(document.activeElement);
    if (document.hidden) {
        renderControls();
        announce('photo', 'Return to the booth to take a photo.');
        return;
    }
    try {
        const track = state.stream?.getVideoTracks()[0];
        if (track?.readyState !== 'live' || track.muted) {
            throw new Error('Camera is not live');
        }
        const photo = captureFrame(video, mirror.checked);
        state.photos.push(photo);
        try {
            renderTray();
        } catch (error) {
            state.photos.pop();
            renderTray();
            throw error;
        }
        state.nextShotAt = performance.now() + 350;
        elements.viewfinder.classList.add('flash');
        announce('photo', `Shot ${state.photos.length} of ${state.layout} captured.${state.photos.length === state.layout ? ' Ready to download.' : ''}`);
    } catch (error) {
        report('photo-capture', error);
        announce('photo', 'Couldn’t take the photo. Wait for the live preview and try again.', true);
    }
    renderControls();
    if (moveFocus) (capture.disabled ? download : capture).focus();
}

function startCountdown(seconds) {
    const active = { deadline: performance.now() + seconds * 1000, timeout: null };
    const moveFocus = document.activeElement === capture;
    state.countdown = active;
    renderControls();
    if (moveFocus) cancel.focus();
    countdown.hidden = false;

    function tick() {
        if (state.countdown !== active) return;
        if (document.hidden) return cancelCountdown();
        const remaining = active.deadline - performance.now();
        if (remaining <= 0) {
            clearCountdown();
            announce('camera', 'Camera ready.');
            takePhoto();
            return;
        }
        const number = Math.ceil(remaining / 1000);
        countdown.textContent = number;
        announce('camera', `${number} ${number === 1 ? 'second' : 'seconds'} until the shot.`);
        active.timeout = setTimeout(tick, Math.max(1, remaining - (number - 1) * 1000));
    }
    tick();
}

function cancelCountdown() {
    const moveFocus = document.activeElement === cancel;
    if (!clearCountdown()) return;
    renderControls();
    announce('camera', 'Countdown canceled.');
    if (moveFocus && !capture.disabled) capture.focus();
}

start.addEventListener('click', connectCamera);
stop.addEventListener('click', () => endCamera('off', 'Camera stopped. Your tray is unchanged.'));
cancel.addEventListener('click', cancelCountdown);
elements.viewfinder.addEventListener('animationend', () => elements.viewfinder.classList.remove('flash'));

layouts.addEventListener('change', event => {
    const layout = Number(event.target.value);
    if (!Object.hasOwn(LAYOUTS, layout) || layouts.disabled) return;
    state.layout = layout;
    renderTray();
    renderControls();
    announce('photo', `${layout}-shot layout selected.`);
});

mirror.addEventListener('change', () => video.classList.toggle('mirrored', mirror.checked));
timer.addEventListener('invalid', () => {
    const message = 'Enter a whole number from 0 to 60 seconds.';
    timer.setAttribute('aria-invalid', 'true');
    elements['timer-error'].textContent = message;
});
timer.addEventListener('input', () => {
    timer.removeAttribute('aria-invalid');
    elements['timer-error'].textContent = '';
});

elements['shot-form'].addEventListener('submit', event => {
    event.preventDefault();
    if (capture.disabled || document.hidden || performance.now() < state.nextShotAt) return;
    const seconds = timer.valueAsNumber;
    if (!Number.isInteger(seconds) || seconds < 0 || seconds > 60) {
        timer.reportValidity();
        return;
    }
    if (seconds > 0) startCountdown(seconds);
    else takePhoto();
});

retake.addEventListener('click', () => {
    if (retake.disabled) return;
    state.photos.pop();
    state.nextShotAt = 0;
    renderTray();
    renderControls();
    (state.camera === 'ready' ? capture : start.hidden ? stop : start).focus();
    announce('photo', 'Last shot removed. Take a new photo when you’re ready.');
});

reset.addEventListener('click', () => {
    dialog.returnValue = 'cancel';
    dialog.showModal();
});

dialog.addEventListener('close', () => {
    if (dialog.returnValue !== 'clear') return;
    state.photos.length = 0;
    state.nextShotAt = 0;
    renderTray();
    renderControls();
    layouts.querySelector(':checked').focus();
    announce('photo', 'Tray cleared.');
});

download.addEventListener('click', async () => {
    if (download.disabled) return;
    const pageToken = state.pageToken;
    const moveFocus = document.activeElement === download;
    state.encoding = true;
    renderControls();
    announce('photo', 'Preparing your PNG…');
    try {
        const png = await makePng(collage);
        if (pageToken !== state.pageToken) return;
        startDownload(png, state.layout);
        announce('photo', 'Download requested. Check your browser’s downloads for the PNG.');
    } catch (error) {
        if (pageToken !== state.pageToken) return;
        report('photo-export', error);
        announce('photo', 'Couldn’t prepare the PNG. Your photos are still in the tray; try again.', true);
    } finally {
        if (pageToken === state.pageToken) {
            state.encoding = false;
            renderControls();
            if (moveFocus && document.activeElement === document.body) download.focus();
        }
    }
});

document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelCountdown();
});

window.addEventListener('pagehide', () => {
    state.pageToken++;
    state.encoding = false;
    releaseCamera();
    if (canStart) changeCamera('off');
    announce('photo', '');
});

window.addEventListener('pageshow', () => {
    layouts.querySelector(`input[value="${state.layout}"]`).checked = true;
    video.classList.toggle('mirrored', mirror.checked);
});

renderTray();
if (canStart) renderControls();
else changeCamera('error', !canvasAvailable ? 'This browser can’t draw photos. Try opening the booth in another browser.'
    : !window.isSecureContext ? 'Open the booth over HTTPS or localhost to use the camera.'
        : 'This browser doesn’t provide camera access. Try opening the booth in another browser.');
