import { AppError } from "./AppError.js";

export default class NotFoundError extends AppError {
    constructor(message){
        super(404, message);
    }
}