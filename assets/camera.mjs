export function stopStream(stream) {
    stream?.getTracks().forEach(track => track.stop());
}

export function waitForFrame(video, signal) {
    return new Promise((resolve, reject) => {
        if (signal.aborted) return reject(signal.reason);
        const frameEvents = ['playing', 'loadeddata', 'resize', 'timeupdate'];
        const timeout = setTimeout(() => finish(new DOMException('Camera preview timed out', 'TimeoutError')), 10_000);

        function finish(error) {
            clearTimeout(timeout);
            frameEvents.forEach(event => video.removeEventListener(event, check));
            signal.removeEventListener('abort', abort);
            if (error) reject(error);
            else resolve();
        }

        function check() {
            if (video.readyState >= 2 && video.videoWidth && video.videoHeight) finish();
        }

        function abort() { finish(signal.reason); }

        frameEvents.forEach(event => video.addEventListener(event, check));
        signal.addEventListener('abort', abort, { once: true });
        video.play().catch(finish);
        check();
    });
}

export function cameraError(error) {
    switch (error?.name) {
        case 'NotAllowedError':
        case 'SecurityError':
            return 'Allow camera access in your browser’s site settings, then try again. If this page is embedded, open it in its own tab.';
        case 'NotFoundError':
            return 'No camera was found. Connect one or check your device settings, then try again.';
        case 'NotReadableError':
        case 'AbortError':
            return 'The camera may be busy. Close other apps using it, then try again.';
        case 'TimeoutError':
            return 'The camera connected but didn’t show a picture. Try enabling it again.';
        default:
            return 'The camera couldn’t start. Check your device and try again.';
    }
}
