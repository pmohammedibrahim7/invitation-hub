import React, { useState, useEffect, useRef } from 'react';
import { Music, Volume2, VolumeX, Pause, Play } from 'lucide-react';

/**
 * Floating music toggle component with wedding nasheed.
 * Includes animated sound wave bars, gold styling, and responsive controls.
 */
export function FloatingMusic({ src, isPlayingRequested }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const audioRef = useRef(null);

  const audioSrc = src;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.65;

    // Media session metadata for mobile locks / notifications
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: 'Arusatun Noori (عروسة النور)',
        artist: 'Muhammad Al Muqit',
        album: 'Royal Wedding Celebration',
      });
    }
  }, []);

  // When parent signals to start playing (e.g. envelope opened)
  useEffect(() => {
    if (isPlayingRequested && !isPlaying && audioRef.current) {
      playAudio();
    }
  }, [isPlayingRequested]);

  const playAudio = async () => {
    if (!audioRef.current) return;
    try {
      await audioRef.current.play();
      setIsPlaying(true);
      setErrorMsg('');
    } catch (err) {
      console.log('Autoplay deferred until user click:', err);
      // Wait for any user click/tap on the document to start
      const startOnInteraction = async () => {
        try {
          if (audioRef.current) {
            await audioRef.current.play();
            setIsPlaying(true);
            setErrorMsg('');
          }
        } catch (e) {
          // ignore
        }
        window.removeEventListener('click', startOnInteraction);
        window.removeEventListener('touchstart', startOnInteraction);
      };
      window.addEventListener('click', startOnInteraction, { once: true });
      window.addEventListener('touchstart', startOnInteraction, { once: true });
    }
  };

  const toggleMusic = async () => {
    setHasInteracted(true);
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      try {
        await audioRef.current.play();
        setIsPlaying(true);
        setErrorMsg('');
      } catch (err) {
        setErrorMsg('Tap again to play');
      }
    }
  };

  return (
    <div className="av-floating-music-wrapper">
      <audio
        ref={audioRef}
        src={audioSrc}
        loop
        preload="auto"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      <button
        type="button"
        className={`av-floating-music-btn ${isPlaying ? 'is-playing' : 'is-paused'}`}
        onClick={toggleMusic}
        aria-label={isPlaying ? 'Pause background wedding nasheed' : 'Play background wedding nasheed'}
        title={isPlaying ? 'Pause wedding nasheed' : 'Play wedding nasheed'}
      >
        <span className="av-music-disk-glow" aria-hidden="true" />
        
        {/* Animated Sound Wave Bars */}
        <span className="av-sound-bars" aria-hidden="true">
          <span className="bar bar-1" />
          <span className="bar bar-2" />
          <span className="bar bar-3" />
          <span className="bar bar-4" />
        </span>

        {/* Center icon */}
        <span className="av-music-icon-wrap">
          {isPlaying ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </span>

        {/* Small floating badge */}
        <span className="av-music-label">
          {isPlaying ? 'Nasheed' : 'Muted'}
        </span>
      </button>

      {errorMsg && <span className="av-music-error">{errorMsg}</span>}
    </div>
  );
}

export default FloatingMusic;
