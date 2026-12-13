import {useState} from "react";
import {ArrowRight, AudioLines, Eye, EyeOff, LockKeyhole, Mail, UserRound} from "lucide-react";
import {api} from "./api";

export function Brand(){
    return <span className="brand"><span><AudioLines size={26} strokeWidth={2.8}/></span>encore</span>;
}

export default function Auth({onLogin, expired}){
    const [signup, setSignup] = useState(false);
    const [show, setShow] = useState(false);
    const [error, setError] = useState(expired ? "Please log in again to continue." : "");
    const [busy, setBusy] = useState(false);

    const submit = async e=>{
        e.preventDefault();
        setBusy(true);
        setError("");
        try{
            const form = Object.fromEntries(new FormData(e.currentTarget));
            const data = await api(signup ? "/auth/register" : "/auth/login", "POST", form);
            sessionStorage.setItem("token",data.token);
            onLogin(data.user);
        }
        catch(error){
            setError(error.message);
        }
        finally{
            setBusy(false);
        }
    };

    return <main className="auth-page">
        <section className="poster">
            <Brand/>
            <div>
                <p className="eyebrow">DISCOVER LIVE EVENTS</p>
                <h1>Find your<br/>next <em>encore.</em></h1>
                <p>Live music, comedy, sports and more. All in one place.</p>
            </div>
        </section>
        <section className="auth-side">
            <form onSubmit={submit} className="auth-form">
                <div className="mb-10 lg:hidden"><Brand/></div>
                <h2>{signup ? "Create your account" : "Welcome back"}</h2>
                <p className="muted mt-2 mb-8">{signup ? "Sign up to discover events and book tickets." : "Log in to find events and manage your tickets."}</p>
                {signup && <label>Full name<div className="field"><UserRound/><input name="name" placeholder="Your name" autoComplete="name" required maxLength="60"/></div></label>}
                <label>Email address<div className="field"><Mail/><input name="email" type="email" placeholder="you@example.com" autoComplete="email" required/></div></label>
                <label htmlFor="password">Password</label>
                <div className="field"><LockKeyhole/>
                    <input id="password" type={show ? "text" : "password"} name="password" placeholder={signup ? "At least 8 characters" : "Enter your password"} required minLength={signup ? 8 : 1} autoComplete={signup ? "new-password" : "current-password"}/>
                    <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={()=>setShow(!show)}>{show ? <EyeOff/> : <Eye/>}</button>
                </div>
                {error && <p role="alert">{error}</p>}
                <button className="primary w-full mt-6" disabled={busy}>{busy ? "Please wait…" : signup ? "Create account" : "Log in"}<ArrowRight size={18}/></button>
                <p className="text-center muted mt-6">{signup ? "Already have an account? " : "New to Encore? "}
                    <button type="button" className="link" onClick={()=>{setSignup(!signup); setError("");}}>{signup ? "Log in" : "Sign up"}</button>
                </p>
            </form>
        </section>
    </main>;
}
