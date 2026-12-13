const Event = require("../models/Event");

const validPrice = price => typeof price === "number" && /^\d+(\.\d{1,2})?$/.test(String(price)) && price <= 1000000;

const validDate = value =>{
    if(typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}(T.*(Z|[+-]\d\d:\d\d))?$/.test(value)) return false;
    const calendarDay = new Date(value.slice(0,10));
    return Number.isFinite(Date.parse(value)) && Number.isFinite(calendarDay.getTime()) &&
        calendarDay.toISOString().slice(0,10) === value.slice(0,10);
};

exports.validateEvent = (data, isUpdate = false)=>{
    const fields = ["name","venue","eventCode","category","ticketPrice","dateTime"];
    if(!isUpdate) fields.push("seatsAvailable");
    if(!Object.keys(data).length || Object.keys(data).some(key => !fields.includes(key))){
        return "Provide event details. Use add-seats to change availability.";
    }
    for(const key of ["name","venue","eventCode","category"]){
        if(isUpdate && data[key] === undefined) continue;
        if(typeof data[key] !== "string" || !data[key].trim()) return key + " is required";
    }
    if(data.eventCode && !/^[a-zA-Z0-9_-]{1,24}$/.test(data.eventCode.trim())){
        return "Use letters, numbers, dashes or underscores in the event code (up to 24)";
    }
    if(data.category && !Event.schema.path("category").enumValues.includes(data.category)){
        return "Invalid category";
    }
    if((!isUpdate || data.dateTime !== undefined) &&
        (!validDate(data.dateTime) || !data.dateTime.includes("T") || Date.parse(data.dateTime) <= Date.now())){
        return "Choose a future date and time with a timezone";
    }
    if((!isUpdate || data.ticketPrice !== undefined) && !validPrice(data.ticketPrice)){
        return "Price must be between 0 and 1000000 with up to two decimal places";
    }
    if(!isUpdate && (!Number.isInteger(data.seatsAvailable) || data.seatsAvailable < 0 || data.seatsAvailable > 1000000)){
        return "Seats must be a whole number from 0 to 1000000";
    }
};

exports.validateSearch = query=>{
    const {minPrice, maxPrice, startDate, endDate} = query;
    for(const value of Object.values(query)){
        if(typeof value !== "string" || !value.trim() || value.length > 120) return "Invalid search value";
    }
    for(const price of [minPrice, maxPrice]){
        if(price !== undefined && (!/^\d+(\.\d{1,2})?$/.test(price) || !validPrice(Number(price)))) return "Invalid price";
    }
    if(Number(minPrice) > Number(maxPrice)) return "Minimum price exceeds maximum price";
    if((startDate && !validDate(startDate)) || (endDate && !validDate(endDate))) return "Invalid date";
    if(new Date(startDate) > exports.endOfRange(endDate)) return "Start date must come before end date";
};

exports.endOfRange = value=>new Date(value?.length === 10 ? value+"T23:59:59.999Z" : value);
