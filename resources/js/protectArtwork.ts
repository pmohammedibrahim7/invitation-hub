import './protectArtwork.css';

function protectPreviewArtwork(event: Event) {
    if (event.target instanceof Element && event.target.closest('img, video, audio, picture, canvas')) {
        event.preventDefault();
    }
}

document.addEventListener('dragstart', protectPreviewArtwork);
document.addEventListener('contextmenu', protectPreviewArtwork);
