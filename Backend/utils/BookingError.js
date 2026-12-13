module.exports = class BookingError extends Error{
    constructor(status, message){
        super(message);
        this.status = status;
    }
};
