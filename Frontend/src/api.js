export const api = async (path, method = "GET", body, signal)=>{
    const token = sessionStorage.getItem("token");
    const headers = {};
    if(token) headers.Authorization = "Bearer "+token;
    if(body) headers["Content-Type"] = "application/json";

    const response = await fetch("/api"+path, {
        method, headers, signal, body: body ? JSON.stringify(body) : undefined
    });
    const data = await response.json();
    if(response.status === 401 && token && token === sessionStorage.getItem("token")){
        window.dispatchEvent(new Event("expired"));
    }
    if(!response.ok) throw new Error(data.message || "Request failed");
    return data;
};

export const price = value=>value === 0 ? "Free" : "₹"+value.toLocaleString("en-IN",{maximumFractionDigits:2});
export const picture = event=>"/images/"+(event.cover || event.category.toLowerCase())+".jpg";
export const date = (value, options = {weekday:"short", day:"numeric", month:"short"})=>
    new Date(value).toLocaleDateString("en-IN", {...options,timeZone:"Asia/Kolkata"});
export const time = value=>new Date(value).toLocaleTimeString("en-US",{
    hour:"numeric",minute:"2-digit",timeZone:"Asia/Kolkata"
});
export const localTime = value=>new Date(Date.parse(value)+19800000).toISOString().slice(0,16);
export const categories = ["Music","Comedy","Sports","Theatre","Tech","Art","Concert","Conference"];
