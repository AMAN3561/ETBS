import {useEffect, useState} from "react";
import {createRoot} from "react-dom/client";
import {Compass, Ticket, Search, LogOut, Settings2, ChevronDown, CircleCheck, Bookmark} from "lucide-react";
import Auth, {Brand} from "./Auth";
import Discover from "./Discover";
import {Bookings, Admin, ActionDialog} from "./Tickets";
import {api} from "./api";
import "./styles.css";

function Dashboard({user, logout}){
    const [page, setPage] = useState(location.hash.slice(1).replaceAll("-"," ") || "Discover");
    const [search, setSearch] = useState("");
    const [filters, setFilters] = useState({});
    const [events, setEvents] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [dialog, setDialog] = useState(null);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [version, setVersion] = useState(0);
    const [menu, setMenu] = useState(false);
    const [now, setNow] = useState(Date.now());
    const savedKey = "saved-"+user._id;
    const [saved, setSaved] = useState(()=>JSON.parse(localStorage.getItem(savedKey) || "[]"));

    const nav = [["Discover",Compass],["My bookings",Ticket]];
    if(user.role === "Admin") nav.push(["Manage events", Settings2]);
    const manage = page === "Manage events" && user.role === "Admin";
    const history = page === "My bookings";
    const refresh = ()=>setVersion(n=>n+1);
    const navigate = name=>{
        setPage(name);
        location.hash = name.replaceAll(" ","-");
        setMenu(false);
        setSearch("");
        setFilters({});
        setDialog(null);
        window.scrollTo(0,0);
    };

    useEffect(()=>{
        const change = ()=>setPage(location.hash.slice(1).replaceAll("-"," ") || "Discover");
        change();
        const timer = setInterval(()=>setNow(Date.now()),1000);
        window.addEventListener("hashchange",change);
        window.addEventListener("focus",refresh);
        return ()=>{
            clearInterval(timer);
            window.removeEventListener("hashchange",change);
            window.removeEventListener("focus",refresh);
        };
    },[]);

    useEffect(()=>{
        if(!message) return;
        const timeout = setTimeout(()=>setMessage(""),3000);
        return ()=>clearTimeout(timeout);
    },[message]);

    useEffect(()=>{
        const controller = new AbortController();
        const load = async ()=>{
            setError("");
            try{
                const query = new URLSearchParams();
                if(!manage){
                    for(const [key,value] of Object.entries(filters)){
                        if(value && key !== "saved") query.set(key,value);
                    }
                }
                if(search.trim()) query.set("q",search.trim());
                const path = query.size ? "/events/search?"+query : "/events";
                const result = await api(history ? "/bookings/me" : path,"GET",null,controller.signal);
                if(history) setBookings(result.bookings);
                else setEvents(result.events);
            }
            catch(error){
                if(!controller.signal.aborted) setError(error.message);
            }
            finally{
                if(!controller.signal.aborted) setLoading(false);
            }
        };
        const timer = setTimeout(load,search ? 160 : 0);
        return ()=>{clearTimeout(timer); controller.abort();};
    },[page,search,filters,version]);

    const toggleSave = id=>{
        const next = saved.includes(id) ? saved.filter(value=>value!==id) : [...saved,id];
        localStorage.setItem(savedKey,JSON.stringify(next));
        setSaved(next);
    };
    const open = (type,item)=>setDialog({type,item});
    const done = text=>{
        setDialog(null);
        setMessage(text);
        refresh();
    };

    return <>
        <header>
            <div className="wrap topbar">
                <button aria-label="Encore home" onClick={()=>navigate("Discover")}><Brand/></button>
                {!history && <div className="search"><Search size={19}/>
                    <input type="search" value={search} maxLength="120" onChange={e=>setSearch(e.target.value)}
                        placeholder="Search events, venues or categories" aria-label="Search events"/>
                </div>}
                <nav>{nav.map(([name,Icon])=><button key={name} className={page===name ? "active" : ""}
                    onClick={()=>navigate(name)}><Icon size={18}/>{name}</button>)}</nav>
                <div className="relative">
                    <button className="profile" aria-label="Account menu" aria-expanded={menu} onClick={()=>setMenu(!menu)}>
                        <span>{user.name.split(/\s+/).slice(0,2).map(word=>word[0]).join("").toUpperCase()}</span><ChevronDown size={15}/>
                    </button>
                    {menu && <div className="account">
                        <b>{user.name}</b><small>{user.email}</small>
                        <button onClick={()=>{navigate("Discover");setFilters({saved:true});}}><Bookmark/>Saved events</button>
                        <button onClick={logout}><LogOut/>Log out</button>
                    </div>}
                </div>
            </div>
        </header>
        <main className="wrap main" onClick={()=>setMenu(false)}>
            {error ? <p role="alert">{error} <button onClick={refresh} className="link">Retry</button></p>
                : loading ? <p className="muted">Loading…</p>
                : history ? <Bookings {...{bookings,open,now,navigate}}/>
                : manage ? <Admin {...{events,open}}/>
                : <Discover {...{events,search,setSearch,filters,setFilters,open,now,saved,toggleSave}}/>}
        </main>
        {dialog && <ActionDialog {...dialog} now={now} close={()=>setDialog(null)} done={done} refresh={refresh}/>}
        {message && <div className="toast" role="status"><CircleCheck size={20}/>{message}</div>}
    </>;
}

function App(){
    const [user,setUser] = useState(null);
    const [checking,setChecking] = useState(!!sessionStorage.getItem("token"));
    const [expired,setExpired] = useState(false);
    const logout = ()=>{
        sessionStorage.removeItem("token");
        location.hash = "";
        setUser(null);
    };
    useEffect(()=>{
        const expire = ()=>{setExpired(true);logout();};
        window.addEventListener("expired",expire);
        if(checking) api("/auth/me").then(data=>setUser(data.user)).catch(expire).finally(()=>setChecking(false));
        return ()=>window.removeEventListener("expired",expire);
    },[]);
    if(checking) return <div className="p-10"><Brand/></div>;
    return user ? <Dashboard user={user} logout={logout}/> :
        <Auth expired={expired} onLogin={user=>{setExpired(false);setUser(user);}}/>;
}

createRoot(document.getElementById("root")).render(<App/>);
