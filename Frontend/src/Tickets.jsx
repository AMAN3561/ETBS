import {useState} from "react";
import {Plus, Minus, Pencil, Trash2, CalendarDays, MapPin, Ticket, Armchair} from "lucide-react";
import {api, categories, date, time, price, picture, localTime} from "./api";
import {Dialog} from "./Dialog";

const fullDate = value=>date(value,{day:"numeric",month:"short",year:"numeric"})+" · "+time(value)+" IST";

export function Bookings({bookings,open,now,navigate}){
    return <>
        <div className="section-head"><h2>My bookings</h2>
            <button className="outline-btn" onClick={()=>navigate("Discover")}>Explore events</button>
        </div>
        {!bookings.length && <div className="empty"><Ticket/><h3>No bookings yet</h3>
            <button className="link" onClick={()=>navigate("Discover")}>Find your first event</button></div>}
        <div className="tickets">{bookings.map(booking=>{
            const event = booking.eventId || booking.eventSnapshot;
            const cancelled = booking.status === "cancelled";
            const past = Date.parse(event.dateTime)<=now;
            return <article key={booking._id} className="ticket">
                <img src={picture(event)} alt=""/>
                <div className="ticket-info">
                    <span className={"status "+(cancelled || past ? "inactive" : "")}>{cancelled ? "Cancelled" : past ? "Past event" : "Confirmed"}</span>
                    <h3>{event.name}</h3>
                    <div className="meta"><CalendarDays/>{fullDate(event.dateTime)}</div>
                    <div className="meta"><MapPin/>{event.venue}</div>
                    <p className="ref">Booking #{booking._id.slice(-8).toUpperCase()} · Booked {date(booking.createdAt)}</p>
                </div>
                <div className="stub">
                    <b>{booking.tickets} {booking.tickets===1 ? "ticket" : "tickets"}</b>
                    <strong>{price(booking.totalPrice)}</strong>
                    {!cancelled && !past && <button className="outline-btn" onClick={()=>open("cancel",booking)}>Cancel booking</button>}
                </div>
            </article>;
        })}</div>
    </>;
}

export function Admin({events,open}){
    return <>
        <div className="section-head"><h2>Manage events</h2>
            <button className="primary" onClick={()=>open("create")}><Plus size={18}/>Add event</button>
        </div>
        <div className="admin-table">
            <div className="admin-row titles"><span>Event</span><span>Date and time</span><span>Price</span><span>Seats left / total</span><span>Actions</span></div>
            {events.map(item=><div className="admin-row" key={item._id}>
                <div className="flex gap-3 items-center">
                    <img src={picture(item)} alt=""/><div><b>{item.name}</b><small>{item.eventCode} · {item.venue}</small></div>
                </div>
                <span>{fullDate(item.dateTime)}</span>
                <span>{price(item.ticketPrice)}</span>
                <span>{item.seatsAvailable} / {item.capacity}</span>
                <div className="flex gap-1">
                    <button className="icon" title="Edit" aria-label={"Edit "+item.name} onClick={()=>open("edit",item)}><Pencil/></button>
                    <button className="icon" title="Add seats" aria-label={"Add seats to "+item.name} onClick={()=>open("seats",item)}><Armchair/></button>
                    <button className="icon remove" title="Delete" aria-label={"Delete "+item.name} onClick={()=>open("delete",item)}><Trash2/></button>
                </div>
            </div>)}
            {!events.length && <p className="p-8">No upcoming events found.</p>}
        </div>
    </>;
}

function EventFields({event}){
    return <>
        <label>Event name<input name="name" required maxLength="90" defaultValue={event?.name}/></label>
        <div className="grid grid-cols-2 gap-3">
            <label>Event code<input name="eventCode" required maxLength="24" defaultValue={event?.eventCode}/></label>
            <label>Category<select name="category" defaultValue={event?.category}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
        </div>
        <label>Venue<input name="venue" required maxLength="120" defaultValue={event?.venue}/></label>
        <label>Date and time (IST)<input type="datetime-local" name="dateTime" required
            defaultValue={event && localTime(event.dateTime)}/></label>
        <div className="grid grid-cols-2 gap-3">
            <label>Ticket price (₹)<input name="ticketPrice" required type="number" min="0" max="1000000" step="0.01" defaultValue={event?.ticketPrice}/></label>
            {!event && <label>Seats available<input name="seatsAvailable" required type="number" min="0" max="1000000"/></label>}
        </div>
    </>;
}

function Quantity({event,tickets,setTickets}){
    return <>
        <img className="checkout-photo" src={picture(event)} alt=""/>
        <h3>{event.name}</h3>
        <p className="meta"><CalendarDays/>{fullDate(event.dateTime)}</p>
        <p className="meta"><MapPin/>{event.venue}</p>
        <div className="quantity">
            <div><b>Tickets</b><small>{price(event.ticketPrice)} each · {event.seatsAvailable} left</small></div>
            <div className="stepper">
                <button type="button" className="icon" aria-label="Decrease tickets" disabled={tickets<=1} onClick={()=>setTickets(+tickets-1)}><Minus/></button>
                <input required aria-label="Number of tickets" type="number" value={tickets} min="1" max={event.seatsAvailable} onChange={e=>setTickets(e.target.value)}/>
                <button type="button" className="icon" aria-label="Increase tickets" disabled={tickets>=event.seatsAvailable} onClick={()=>setTickets(+tickets+1)}><Plus/></button>
            </div>
        </div>
        <div className="flex justify-between font-bold text-lg"><span>Total</span>
            <span>{price(Math.round(event.ticketPrice*100)*tickets/100)}</span></div>
    </>;
}

const actions = {
    create:["Add event","Create event"], edit:["Edit event","Save changes"], seats:["Add seats","Add seats"],
    delete:["Delete event","Delete event"], book:["Book tickets","Confirm booking"], cancel:["Cancel booking","Yes, cancel"]
};

export function ActionDialog({type,item,close,done,now,refresh}){
    const [tickets,setTickets] = useState(1);
    const [busy,setBusy] = useState(false);
    const [error,setError] = useState("");
    const [title,submitLabel] = actions[type];
    const expired = type==="book" && Date.parse(item.dateTime)<=now;
    const submit = async e=>{
        e.preventDefault();
        if(busy || expired) return;
        const data = Object.fromEntries(new FormData(e.currentTarget));
        setBusy(true);
        setError("");
        try{
            const path = "/events/"+item?._id;
            let result;
            if(type==="book") result = await api(path+"/book","POST",{tickets:Number(tickets)});
            if(type==="cancel") result = await api("/bookings/"+item._id+"/cancel","POST");
            if(type==="seats") result = await api(path+"/add-seats","POST",{seats:Number(data.seats)});
            if(type==="delete") result = await api(path,"DELETE");
            if(type==="create" || type==="edit"){
                data.ticketPrice = Number(data.ticketPrice);
                data.dateTime = new Date(data.dateTime+"+05:30").toISOString();
                if(type==="create") data.seatsAvailable = Number(data.seatsAvailable);
                result = type==="create" ? await api("/events","POST",data) : await api(path,"PUT",data);
            }
            done(result.message);
        }
        catch(error){
            setError(error.message);
            setBusy(false);
            refresh();
        }
    };
    return <Dialog {...{title,close,busy}}>
        <form onSubmit={submit}>
            {type==="book" && <Quantity event={item} {...{tickets,setTickets}}/>}
            {type==="cancel" && <p>Cancel your booking for <b>{item.eventId.name}</b>? All {item.tickets} booked seats will become available again.</p>}
            {type==="delete" && <p>Delete <b>{item.name}</b> from the event list? This action cannot be undone.</p>}
            {type==="seats" && <><h3>{item.name}</h3><p className="muted mb-5">{item.seatsAvailable} seats available</p>
                <label>Seats to add<input name="seats" type="number" required min="1" max={1000000-item.capacity}/></label></>}
            {(type==="edit" || type==="create") && <EventFields event={item}/>}
            {(error || expired) && <p role="alert">{expired ? "Event has started" : error}</p>}
            <div className="actions">
                <button type="button" className="outline-btn" disabled={busy} onClick={close}>Back</button>
                <button className={"primary "+(["cancel","delete"].includes(type) ? "danger" : "")} disabled={busy || expired}>
                    {busy ? "Please wait…" : submitLabel}
                </button>
            </div>
        </form>
    </Dialog>;
}
