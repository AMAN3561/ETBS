import {useState} from "react";
import {CalendarDays, Clock3, MapPin, ArrowUpRight, ArrowLeft, ArrowRight, Sparkles, SlidersHorizontal,
    LayoutGrid, Music2, MicVocal, Trophy, Drama, Monitor, Palette, Bookmark, SearchX, X} from "lucide-react";
import {date, time, picture, price, categories} from "./api";
import {Dialog} from "./Dialog";

const icons = [Music2, MicVocal, Trophy, Drama, Monitor, Palette, Music2, Monitor];

function BookButton({event,now,open,featured}){
    const reason = Date.parse(event.dateTime)<=now ? "Started" : !event.seatsAvailable ? "Sold out" : "";
    return <button className={featured ? "hero-book" : "book"} disabled={!!reason}
        onClick={()=>open("book",event)}>{reason || "Book tickets"}{!reason && (featured ? <ArrowRight size={18}/> : <ArrowUpRight size={15}/>)}</button>;
}

function Featured({events,open,now}){
    const [index,setIndex] = useState(0);
    const event = events[index % events.length];
    return <section className="hero" style={{backgroundImage:"url("+picture(event)+")"}}>
        <div className="hero-copy">
            <p className="eyebrow"><Sparkles size={16} fill="currentColor"/>Featured event</p>
            <h1>{event.name}</h1>
            <div className="hero-info">
                <span><CalendarDays/>{date(event.dateTime)} · {time(event.dateTime)}</span>
                <span><MapPin/>{event.venue}</span>
            </div>
            <div className="flex items-center gap-5 flex-wrap">
                <BookButton {...{event,now,open}} featured/>
                <span className="hero-price">{price(event.ticketPrice)} {!!event.ticketPrice && <small>/ ticket</small>}</span>
            </div>
        </div>
        {events.length>1 && <>
            <div className="dots">{events.map((item,i)=><button key={item._id} aria-label={"Feature "+(i+1)}
                onClick={()=>setIndex(i)} className={event===item ? "chosen" : ""}/>)}</div>
            <div className="arrows">
                <button aria-label="Previous event" onClick={()=>setIndex((index+events.length-1)%events.length)}><ArrowLeft/></button>
                <button aria-label="Next event" onClick={()=>setIndex((index+1)%events.length)}><ArrowRight/></button>
            </div>
        </>}
    </section>;
}

function FilterDialog({filters,setFilters,close}){
    const [error,setError] = useState("");
    const apply = e=>{
        e.preventDefault();
        const values = Object.fromEntries(new FormData(e.currentTarget));
        if(values.minPrice && values.maxPrice && +values.minPrice > +values.maxPrice){
            return setError("Minimum price exceeds maximum.");
        }
        if(values.start && values.end && values.end<values.start) return setError("Select a later end date.");
        const {start,end,...other} = values;
        setFilters({...other,category:filters.category,saved:filters.saved,
            startDate:start && start+"T00:00:00+05:30",endDate:end && end+"T23:59:59.999+05:30"});
        close();
    };
    return <Dialog title="Filters" close={close}>
        <form onSubmit={apply}>
            <label>Venue<input name="venue" defaultValue={filters.venue} placeholder="Search by venue"/></label>
            <div className="grid grid-cols-2 gap-x-3">
                <label>From date<input type="date" name="start" defaultValue={filters.startDate?.slice(0,10)}/></label>
                <label>To date<input type="date" name="end" defaultValue={filters.endDate?.slice(0,10)}/></label>
                <label>Minimum price (₹)<input type="number" name="minPrice" min="0" step="0.01" max="1000000" defaultValue={filters.minPrice}/></label>
                <label>Maximum price (₹)<input type="number" name="maxPrice" min="0" step="0.01" max="1000000" defaultValue={filters.maxPrice}/></label>
            </div>
            {error && <p role="alert">{error}</p>}
            <div className="actions"><button type="button" className="link" onClick={()=>{setFilters({});close();}}>Reset</button>
                <button className="primary">Apply filters</button></div>
        </form>
    </Dialog>;
}

export default function Discover({events,filters,setFilters,search,setSearch,open,now,saved,toggleSave}){
    const [showFilters,setShowFilters] = useState(false);
    const filtered = search || Object.values(filters).some(Boolean);
    const featured = events.filter(event=>event.cover && Date.parse(event.dateTime)>now);
    const visible = filters.saved ? events.filter(event=>saved.includes(event._id)) : events;
    const clear = ()=>{setFilters({});setSearch("");};
    const sections = ["All events",...categories];
    return <>
        {!filtered && featured.length>0 && <Featured events={featured} open={open} now={now}/>}
        <div className="section-head">
            <h2>{filters.saved ? "Saved events" : search ? "Search results" : "Upcoming events"}</h2>
            <div className="flex items-center gap-3">
                {filtered && <button className="link flex gap-1 items-center" onClick={clear}><X size={15}/>Clear</button>}
                <button className="outline-btn" onClick={()=>setShowFilters(true)}><SlidersHorizontal size={17}/>Filters</button>
            </div>
        </div>
        <div className="chips">{sections.map((name,i)=>{
            const Icon = i===0 ? LayoutGrid : icons[i-1];
            const category = i===0 ? "" : name;
            return <button key={name} aria-pressed={(filters.category || "")===category}
                onClick={()=>setFilters({...filters,category})}><Icon size={16}/>{name}</button>;
        })}</div>
        <div className="cards">{visible.map(event=><article className="card" key={event._id}>
            <div className="art">
                <img src={picture(event)} alt=""/>
                <div className="date-tag"><b>{date(event.dateTime,{day:"2-digit"})}</b>{date(event.dateTime,{month:"short"})}</div>
                <button aria-label={"Save "+event.name} aria-pressed={saved.includes(event._id)}
                    onClick={()=>toggleSave(event._id)}><Bookmark size={18} fill={saved.includes(event._id) ? "currentColor" : "none"}/></button>
            </div>
            <div className="details">
                <div className="flex items-center justify-between">
                    <span className={"tag "+event.category}>{event.category}</span>
                    <span className={event.seatsAvailable<10 ? "few" : "remaining"}>{event.seatsAvailable===0 ? "No seats left" :
                        (event.seatsAvailable<10 ? "Only " : "")+event.seatsAvailable+" seats left"}</span>
                </div>
                <h3>{event.name}</h3>
                <p className="meta"><MapPin/>{event.venue}</p>
                <p className="meta"><Clock3/>{date(event.dateTime,{weekday:"long"})} · {time(event.dateTime)}</p>
                <div className="cost"><strong>{price(event.ticketPrice)}</strong><BookButton {...{event,now,open}}/></div>
            </div>
        </article>)}</div>
        {!visible.length && <div className="empty"><SearchX/><h3>{filters.saved ? "No saved events here" : "No matching events"}</h3>
            <button className="link" onClick={clear}>Show all events</button></div>}
        {showFilters && <FilterDialog {...{filters,setFilters}} close={()=>setShowFilters(false)}/>}
    </>;
}
