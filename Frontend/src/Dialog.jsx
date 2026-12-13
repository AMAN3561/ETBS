import {useEffect, useRef} from "react";
import {X} from "lucide-react";

export function Dialog({title,children,close,busy}){
    const ref = useRef(null);
    useEffect(()=>{
        const modal = ref.current;
        modal.showModal();
        return ()=>modal.close();
    },[]);
    return <dialog ref={ref} aria-labelledby="title" onCancel={e=>{e.preventDefault();if(!busy)close();}}>
        <div className="flex items-center justify-between mb-5">
            <h2 id="title">{title}</h2>
            <button aria-label="Close" className="icon" disabled={busy} onClick={close}><X size={20}/></button>
        </div>
        {children}
    </dialog>;
}
