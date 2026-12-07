import {useEffect,useRef,useState} from 'react';
import {Music2,Pause} from 'lucide-react';
import './music-controls.css';

export function MusicButton({src}:{src:string}){
    const audio=useRef<HTMLAudioElement>(null);
    const [playing,setPlaying]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
    useEffect(()=>{const element=audio.current;return()=>element?.pause()},[]);
    async function toggle(){
        if(!audio.current||busy)return;
        setError('');
        if(!audio.current.paused){audio.current.pause();return}
        setBusy(true);
        try{await audio.current.play()}catch{setError('Music could not play. Tap the music button to try again.')}finally{setBusy(false)}
    }
    return <><audio ref={audio} src={src} preload="none" loop onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onError={()=>{setPlaying(false);setError('Music is unavailable. Please try again later.')}}/>
        <button className="invitation-music-button" type="button" aria-label={playing?'Pause music':'Play music'} aria-pressed={playing} title={playing?'Pause music':'Play music'} disabled={busy} onClick={toggle}>{playing?<Pause size={19}/>:<Music2 size={19}/>}</button>
        <span className="invitation-music-status" role="status">{error}</span>
    </>;
}
