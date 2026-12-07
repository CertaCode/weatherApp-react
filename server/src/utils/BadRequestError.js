import { AppError } from "./AppError.js";

export default class BadRequestError extends AppError {
    constructor(message){
        super(400, message);
    }
}