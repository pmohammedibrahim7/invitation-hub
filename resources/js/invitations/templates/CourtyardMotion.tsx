import {useEffect, useRef, type CSSProperties} from 'react';
import type {InvitationRenderData} from './renderer';
import {CourtyardScene} from './courtyard-study-v3';
import './courtyard-motion.css';

const flowerPositions = [6, 86, 29, 94, 17, 66, 44, 76, 10, 57, 37, 89];

function ReadingProgress() {
    const progress = useRef<HTMLProgressElement>(null);
    useEffect(() => {
        const bar = progress.current;
        if (!bar) return;
        function update() {
            const distance = document.documentElement.scrollHeight - window.innerHeight;
            if (bar) {
                bar.hidden = distance <= 0;
                bar.value = distance > 0 ? window.scrollY / distance : 0;
            }
        }
        const observer = new ResizeObserver(update);
        observer.observe(document.body);
        window.addEventListener('scroll', update, {passive:true});
        window.addEventListener('resize', update);
        update();
        return () => {
            observer.disconnect();
            window.removeEventListener('scroll', update);
            window.removeEventListener('resize', update);
        };
    }, []);
    return <progress className="courtyard-progress" aria-label="Invitation scroll progress" ref={progress} max={1} value={0}/>;
}

export function CourtyardMotion({data, faith}: {data:InvitationRenderData; faith:'muslim'|'hindu'}) {
    return <div className="courtyard-motion">
        <CourtyardScene data={data} faith={faith} revealNames/>
        {!data.embedded && <>
            <div className="courtyard-flowers" aria-hidden="true">
                {flowerPositions.map((left, i) => <i key={left} style={{
                    left: left+'%',
                    width: (12 + i%4*2)+'px',
                    animationDuration: (14 + i%5*2)+'s',
                    animationDelay: -(i*4.7)+'s',
                    '--drift': (i%2 ? -1 : 1)*(24+i*3)+'px',
                } as CSSProperties}/>)}
            </div>
            <ReadingProgress/>
        </>}
    </div>;
}
